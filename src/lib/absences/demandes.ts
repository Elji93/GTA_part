// Circuit d'une demande d'absence (cahier des charges, §5.3) :
// le collaborateur envoie → le manager valide ou refuse (motif obligatoire) → le solde est mis à jour.
// Le solde CP ou RTT est déduit à la VALIDATION, jamais à l'envoi.
// Exception : le TÉLÉTRAVAIL n'a pas besoin de validation (décision D17). Il est validé
// automatiquement à l'envoi ; le manager le voit dans le planning et peut l'annuler avec un motif.
//
// Ces fonctions ne vérifient pas QUI agit : l'appelant contrôle d'abord les droits
// (voir src/lib/droits.ts), côté serveur.
import type { Collaborateur } from "../collaborateurs/types";
import { peutTraiterDemande, type Utilisateur } from "../droits";
import type { Imputation } from "./compteurs";
import { ajouterJours, estJourOuvre } from "./calendrier";
import { dureeAbsence, erreurPeriode, seChevauchent, type Periode } from "./periode";
import { CATALOGUE_ABSENCES, estAbsence, infoAbsence, type CodeAbsence } from "./types-absence";

/** Valeur de `decidePar` pour un télétravail validé sans intervention d'un manager. */
export const VALIDATION_AUTOMATIQUE = "AUTOMATIQUE";

/** Le télétravail (et tout type qui n'est pas une absence) est validé dès l'envoi. */
export function estValideAutomatiquement(type: TypeAbsence) {
  return !estAbsence(type);
}

/** Tous les types du catalogue (droit français), dont les 5 exigés par le cahier des charges. */
export const TYPES_ABSENCE = CATALOGUE_ABSENCES.map((t) => t.code) as readonly CodeAbsence[];
export type TypeAbsence = CodeAbsence;

export const LIBELLES_TYPE_ABSENCE = Object.fromEntries(
  CATALOGUE_ABSENCES.map((t) => [t.code, t.libelle]),
) as Record<TypeAbsence, string>;

export const STATUTS_ABSENCE = [
  "BROUILLON",
  "EN_ATTENTE",
  "VALIDEE",
  "REFUSEE",
  "ANNULEE",
] as const;
export type StatutAbsence = (typeof STATUTS_ABSENCE)[number];

export const LIBELLES_STATUT: Record<StatutAbsence, string> = {
  BROUILLON: "Brouillon",
  EN_ATTENTE: "En attente",
  VALIDEE: "Validée",
  REFUSEE: "Refusée",
  ANNULEE: "Annulée",
};

export interface Absence extends Periode {
  id: string;
  idCollaborateur: string;
  type: TypeAbsence;
  commentaire: string;
  statut: StatutAbsence;
  duree: number; // en jours ouvrés, toujours recalculée par l'application
  motif: string | null; // motif de refus ou d'annulation
  decidePar: string | null; // id_collaborateur de la personne qui a validé, refusé ou annulé
  decideLe: string | null; // date et heure ISO
  imputation?: Imputation; // jours pris sur chaque période du compteur, à la validation
}

/** Totaux des compteurs (le détail N-2, N-1, N est dans compteurs.ts). */
export interface Soldes {
  soldeCp: number;
  soldeRtt: number;
  soldeCet?: number;
}

export type Resultat<T> = { ok: true; valeur: T } | { ok: false; erreur: string };
const echec = (erreur: string): { ok: false; erreur: string } => ({ ok: false, erreur });

/** Les soldes ont au plus deux décimales : on calcule en centièmes pour éviter les erreurs d'arrondi. */
const arrondir = (n: number) => Math.round(n * 100) / 100;
const fmt = (n: number) => String(n).replace(".", ",");

/** Seuls les CP et les RTT utilisent un solde. */
export function soldeConcerne(type: TypeAbsence): keyof Soldes | null {
  if (type === "CP") return "soldeCp";
  if (type === "RTT") return "soldeRtt";
  if (type === "CONGE_CET") return "soldeCet";
  return null;
}

/** Solde disponible = solde actuel − demandes du même type déjà en attente (sauf `idExclu`). */
export function soldeDisponible(
  soldes: Soldes,
  absences: Absence[],
  type: TypeAbsence,
  idExclu?: string,
) {
  const cle = soldeConcerne(type);
  if (!cle) return null;
  const enAttente = absences
    .filter((a) => a.type === type && a.statut === "EN_ATTENTE" && a.id !== idExclu)
    .reduce((total, a) => total + Math.round(a.duree * 100), 0);
  return (Math.round((soldes[cle] ?? 0) * 100) - enAttente) / 100;
}

/** Chevauchement avec une autre demande en attente ou validée de la même personne. */
function chevauchement(demande: Absence, autres: Absence[]) {
  return autres.find(
    (a) =>
      a.id !== demande.id &&
      a.idCollaborateur === demande.idCollaborateur &&
      (a.statut === "EN_ATTENTE" || a.statut === "VALIDEE") &&
      seChevauchent(a, demande),
  );
}

export type NouvelleDemande = Pick<
  Absence,
  | "id"
  | "idCollaborateur"
  | "type"
  | "dateDebut"
  | "momentDebut"
  | "dateFin"
  | "momentFin"
  | "commentaire"
>;

/** Crée un brouillon. Les dates doivent être correctes ; le solde et les chevauchements ne bloquent pas. */
export function creerBrouillon(nouvelle: NouvelleDemande): Resultat<Absence> {
  if (!TYPES_ABSENCE.includes(nouvelle.type)) return echec("Type d'absence inconnu");
  const erreur = erreurPeriode(nouvelle);
  if (erreur) return echec(erreur);
  return {
    ok: true,
    valeur: {
      ...nouvelle,
      commentaire: nouvelle.commentaire.trim(),
      statut: "BROUILLON",
      duree: dureeAbsence(nouvelle),
      motif: null,
      decidePar: null,
      decideLe: null,
    },
  };
}

interface ContexteDemandeur {
  soldes: Soldes; // soldes actuels du demandeur
  autresAbsences: Absence[]; // ses autres absences
  le?: string; // date et heure ISO de l'envoi (gardée pour une validation automatique)
}

/**
 * Envoi au manager : BROUILLON → EN_ATTENTE. Le solde n'est pas modifié.
 * Télétravail : BROUILLON → VALIDEE directement (validation automatique, décision D17).
 */
export function envoyer(
  demande: Absence,
  { soldes, autresAbsences, le }: ContexteDemandeur,
): Resultat<Absence> {
  if (demande.statut !== "BROUILLON") return echec("Seul un brouillon peut être envoyé");
  const erreur = erreurPeriode(demande);
  if (erreur) return echec(erreur);
  const duree = dureeAbsence(demande);
  if (duree === 0) return echec("Cette période ne contient aucun jour ouvré");

  const conflit = chevauchement(demande, autresAbsences);
  if (conflit) {
    return echec(
      `Chevauchement avec une absence du ${conflit.dateDebut} au ${conflit.dateFin} (${LIBELLES_STATUT[conflit.statut]})`,
    );
  }
  const disponible = soldeDisponible(soldes, autresAbsences, demande.type, demande.id);
  if (disponible !== null && duree > disponible) {
    return echec(
      `Solde insuffisant : ${fmt(duree)} jour(s) demandé(s), ${fmt(disponible)} jour(s) disponible(s)`,
    );
  }
  if (estValideAutomatiquement(demande.type)) {
    return {
      ok: true,
      valeur: {
        ...demande,
        duree,
        statut: "VALIDEE",
        motif: null,
        decidePar: VALIDATION_AUTOMATIQUE,
        decideLe: le ?? null,
      },
    };
  }
  return { ok: true, valeur: { ...demande, duree, statut: "EN_ATTENTE" } };
}

/**
 * Le demandeur annule son brouillon ou sa demande en attente. Rien n'est effacé.
 * Il annule aussi lui-même un télétravail validé automatiquement, tant qu'il n'est pas passé
 * (`aujourdhui` au plus tard le premier jour) : il n'a pas eu besoin d'accord pour le poser.
 */
export function annulerParDemandeur(demande: Absence, aujourdhui?: string): Resultat<Absence> {
  if (
    demande.statut === "VALIDEE" &&
    estValideAutomatiquement(demande.type) &&
    aujourdhui !== undefined
  ) {
    if (demande.dateDebut < aujourdhui)
      return echec("Un télétravail déjà commencé ne peut plus être annulé");
    return { ok: true, valeur: { ...demande, statut: "ANNULEE" } };
  }
  if (demande.statut !== "BROUILLON" && demande.statut !== "EN_ATTENTE") {
    return echec("Seul un brouillon ou une demande en attente peut être annulé par son auteur");
  }
  return { ok: true, valeur: { ...demande, statut: "ANNULEE" } };
}

interface Decision {
  par: string; // id_collaborateur de la personne qui décide
  le: string; // date et heure ISO
}

/** Validation : EN_ATTENTE → VALIDEE, et déduction du solde CP ou RTT réel. */
export function valider(
  demande: Absence,
  { soldes, autresAbsences, par, le }: ContexteDemandeur & Decision,
): Resultat<{ absence: Absence; soldes: Soldes }> {
  if (demande.statut !== "EN_ATTENTE")
    return echec("Seule une demande en attente peut être validée");
  const duree = dureeAbsence(demande);
  if (duree === 0) return echec("Cette période ne contient aucun jour ouvré");
  const conflit = autresAbsences.find(
    (a) =>
      a.id !== demande.id &&
      a.idCollaborateur === demande.idCollaborateur &&
      a.statut === "VALIDEE" &&
      seChevauchent(a, demande),
  );
  if (conflit)
    return echec(
      `Chevauchement avec une absence validée du ${conflit.dateDebut} au ${conflit.dateFin}`,
    );

  const cle = soldeConcerne(demande.type);
  let nouveauxSoldes = soldes;
  if (cle) {
    const actuel = soldes[cle] ?? 0;
    if (duree > actuel) {
      return echec(
        `Solde insuffisant : ${fmt(duree)} jour(s) demandé(s), ${fmt(actuel)} jour(s) au solde`,
      );
    }
    nouveauxSoldes = { ...soldes, [cle]: arrondir(actuel - duree) };
  }
  return {
    ok: true,
    valeur: {
      absence: { ...demande, duree, statut: "VALIDEE", motif: null, decidePar: par, decideLe: le },
      soldes: nouveauxSoldes,
    },
  };
}

/** Refus : EN_ATTENTE → REFUSEE, avec un motif obligatoire. Le solde ne change pas. */
export function refuser(
  demande: Absence,
  { motif, par, le }: Decision & { motif: string },
): Resultat<Absence> {
  if (demande.statut !== "EN_ATTENTE")
    return echec("Seule une demande en attente peut être refusée");
  const nonRefusable = infoAbsence(demande.type).nonRefusable;
  if (nonRefusable) return echec(`Refus impossible : ${nonRefusable}`);
  if (!motif.trim()) return echec("Le motif du refus est obligatoire");
  return {
    ok: true,
    valeur: { ...demande, statut: "REFUSEE", motif: motif.trim(), decidePar: par, decideLe: le },
  };
}

/**
 * Saisie par un RH_ADMIN pour un collaborateur (l'appelant vérifie
 * peutSaisirPour ; un manager ne saisit pas pour son équipe, décision D15). Celui qui saisit est celui qui valide : l'absence est envoyée puis validée
 * aussitôt, avec les mêmes contrôles (période, chevauchement, solde), et le solde est déduit.
 */
export function saisirPourUnCollaborateur(
  brouillon: Absence,
  contexte: ContexteDemandeur & Decision,
): Resultat<{ absence: Absence; soldes: Soldes }> {
  const envoi = envoyer(brouillon, contexte);
  if (!envoi.ok) return envoi;
  if (envoi.valeur.statut === "VALIDEE") {
    // Télétravail : déjà validé à l'envoi ; on garde la trace de la personne qui l'a saisi.
    return {
      ok: true,
      valeur: {
        absence: { ...envoi.valeur, decidePar: contexte.par, decideLe: contexte.le },
        soldes: contexte.soldes,
      },
    };
  }
  return valider(envoi.valeur, contexte);
}

/**
 * Annulation d'une absence validée qui n'a pas encore commencé (décision D6), avec un motif.
 * La durée déduite est recréditée une seule fois.
 */
export function annulerValidee(
  demande: Absence,
  {
    motif,
    soldes,
    aujourdhui,
    par,
    le,
  }: Decision & { motif: string; soldes: Soldes; aujourdhui: string },
): Resultat<{ absence: Absence; soldes: Soldes }> {
  if (demande.statut !== "VALIDEE")
    return echec("Seule une absence validée peut être annulée ainsi");
  if (demande.dateDebut <= aujourdhui)
    return echec("Une absence déjà commencée ne peut plus être annulée");
  if (!motif.trim()) return echec("Le motif de l'annulation est obligatoire");
  const cle = soldeConcerne(demande.type);
  const nouveauxSoldes = cle
    ? { ...soldes, [cle]: arrondir((soldes[cle] ?? 0) + demande.duree) }
    : soldes;
  return {
    ok: true,
    valeur: {
      absence: { ...demande, statut: "ANNULEE", motif: motif.trim(), decidePar: par, decideLe: le },
      soldes: nouveauxSoldes,
    },
  };
}

/** Demandes en attente que cette personne a le droit de traiter (tableau de bord manager). */
export function demandesATraiter(
  utilisateur: Utilisateur,
  absences: Absence[],
  collaborateurs: Map<string, Collaborateur>,
  // Règle de droit utilisée ; avec les délégations : peutTraiterAvecDelegation (delegations.ts).
  peutTraiter: (u: Utilisateur, demandeur: Collaborateur) => boolean = peutTraiterDemande,
) {
  return absences.filter((a) => {
    const demandeur = collaborateurs.get(a.idCollaborateur);
    return (
      a.statut === "EN_ATTENTE" && demandeur !== undefined && peutTraiter(utilisateur, demandeur)
    );
  });
}

/* ---------- Complément RTT ↔ CP quand un solde ne suffit pas ---------- */

/** Pour une demande de RTT, le complément proposé est en CP, et inversement. */
export const COMPLEMENTS: Partial<Record<TypeAbsence, TypeAbsence>> = { RTT: "CP", CP: "RTT" };

export interface PropositionComplement {
  typeInitial: TypeAbsence;
  typeComplement: TypeAbsence;
  joursInitial: number; // jours gardés sur le type demandé (peut être 0)
  joursComplement: number; // jours manquants, pris sur l'autre compteur
  disponibleInitial: number;
  disponibleComplement: number;
}

/**
 * Si le solde du type demandé (RTT ou CP) ne suffit pas, mais que l'autre compteur peut couvrir
 * les jours manquants, propose un complément. Sinon (solde suffisant, ou les deux réunis ne suffisent
 * pas, ou type sans compteur) : null. Le type demandé est utilisé en premier, par demi-journées entières.
 */
export function proposerComplement(
  demande: Absence,
  soldes: Soldes,
  autresAbsences: Absence[],
): PropositionComplement | null {
  const typeComplement = COMPLEMENTS[demande.type];
  if (!typeComplement || erreurPeriode(demande)) return null;
  const duree = dureeAbsence(demande);
  const disponibleInitial = soldeDisponible(soldes, autresAbsences, demande.type, demande.id) ?? 0;
  if (duree === 0 || duree <= disponibleInitial) return null;
  const joursInitial = Math.max(0, Math.floor(disponibleInitial * 2) / 2);
  const joursComplement = (Math.round(duree * 2) - Math.round(joursInitial * 2)) / 2;
  const disponibleComplement = soldeDisponible(soldes, autresAbsences, typeComplement) ?? 0;
  if (joursComplement > disponibleComplement) return null;
  return {
    typeInitial: demande.type,
    typeComplement,
    joursInitial,
    joursComplement,
    disponibleInitial,
    disponibleComplement,
  };
}

/** Demi-journées ouvrées d'une période, dans l'ordre : [jour, 0 = matin | 1 = après-midi]. */
function demiJourneesOuvrees(p: Periode): [string, 0 | 1][] {
  const liste: [string, 0 | 1][] = [];
  for (let jour = p.dateDebut; jour <= p.dateFin; jour = ajouterJours(jour, 1)) {
    if (!estJourOuvre(jour)) continue;
    if (!(jour === p.dateDebut && p.momentDebut === "APRES_MIDI")) liste.push([jour, 0]);
    if (!(jour === p.dateFin && p.momentFin === "MIDI")) liste.push([jour, 1]);
  }
  return liste;
}

/**
 * Coupe une période après un certain nombre de jours ouvrés (par demi-journées) :
 * la première partie couvre ces jours, la seconde le reste. Renvoie une seule période si la coupe
 * tombe au début ou à la fin.
 */
export function decouperPeriode(p: Periode, joursPremierePartie: number): Periode[] {
  const demi = demiJourneesOuvrees(p);
  const k = Math.round(joursPremierePartie * 2);
  if (k <= 0 || k >= demi.length) return [p];
  const [finJour, finDemi] = demi[k - 1]!;
  const [debutJour, debutDemi] = demi[k]!;
  return [
    {
      dateDebut: p.dateDebut,
      momentDebut: p.momentDebut,
      dateFin: finJour,
      momentFin: finDemi === 0 ? "MIDI" : "SOIR",
    },
    {
      dateDebut: debutJour,
      momentDebut: debutDemi === 0 ? "MATIN" : "APRES_MIDI",
      dateFin: p.dateFin,
      momentFin: p.momentFin,
    },
  ];
}

/** Transforme la demande en une ou deux demandes (type demandé, puis complément), encore en brouillon. */
export function appliquerComplement(
  demande: Absence,
  proposition: PropositionComplement,
): Absence[] {
  const morceaux = decouperPeriode(demande, proposition.joursInitial);
  const types =
    proposition.joursInitial === 0
      ? [proposition.typeComplement]
      : morceaux.length === 1
        ? [proposition.typeInitial]
        : [proposition.typeInitial, proposition.typeComplement];
  const note = `Complément ${LIBELLES_TYPE_ABSENCE[proposition.typeComplement]} (solde ${proposition.typeInitial} insuffisant)`;
  return morceaux.map((periode, i) => {
    const type = types[i]!;
    return {
      ...demande,
      ...periode,
      id: morceaux.length > 1 ? `${demande.id}-${i + 1}` : demande.id,
      type,
      duree: dureeAbsence(periode),
      commentaire: [demande.commentaire, type === proposition.typeComplement ? note : ""]
        .filter(Boolean)
        .join(" · "),
    };
  });
}

/** Envoie la demande découpée : chaque partie passe « En attente » avec les contrôles habituels. */
export function envoyerAvecComplement(
  demande: Absence,
  proposition: PropositionComplement,
  { soldes, autresAbsences }: ContexteDemandeur,
): Resultat<Absence[]> {
  const envoyees: Absence[] = [];
  for (const partie of appliquerComplement(demande, proposition)) {
    const r = envoyer(partie, { soldes, autresAbsences: [...autresAbsences, ...envoyees] });
    if (!r.ok) return r;
    envoyees.push(r.valeur);
  }
  return { ok: true, valeur: envoyees };
}
