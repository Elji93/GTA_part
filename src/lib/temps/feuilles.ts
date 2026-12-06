// Feuilles de temps hebdomadaires : circulation et historique (décision D34).
// - Le collaborateur saisit ses heures par jour et envoie sa feuille : BROUILLON → EN_ATTENTE.
// - Son manager direct (ou son délégataire, ou un RH_ADMIN) valide, refuse avec un motif, ou
//   modifie les heures avec un motif puis valide. Une feuille refusée redevient modifiable.
// - Chaque action est inscrite dans un historique consultable UNIQUEMENT par les RH_ADMIN, en cas de
//   contentieux. Conservation : 3 ans, délai pour réclamer un salaire (C. trav., art. L3245-1) ;
//   le minimum légal pour les documents de décompte des heures est d'un an (art. D3171-16).
// Ces fonctions ne vérifient pas QUI agit : l'appelant contrôle d'abord les droits.
import { ajouterJours, lundiDeLaSemaine } from "../absences/calendrier";
import { erreurHeures, joursDeLaSemaine } from "./heures";

export type StatutFeuille = "BROUILLON" | "EN_ATTENTE" | "VALIDEE" | "REFUSEE";

export const LIBELLES_STATUT_FEUILLE: Record<StatutFeuille, string> = {
  BROUILLON: "Brouillon",
  EN_ATTENTE: "En attente",
  VALIDEE: "Validée",
  REFUSEE: "Refusée",
};

export interface FeuilleTemps {
  id: string;
  idCollaborateur: string;
  lundi: string; // AAAA-MM-JJ : semaine civile du lundi au dimanche
  heures: Record<string, number>; // heures travaillées par date
  commentaire: string;
  statut: StatutFeuille;
  motif: string | null; // motif du refus ou de la modification
  modifieeParManager: boolean;
  decidePar: string | null;
  decideLe: string | null;
}

export type ActionHistorique = "ENVOI" | "VALIDATION" | "REFUS" | "MODIFICATION";

export const LIBELLES_ACTION: Record<ActionHistorique, string> = {
  ENVOI: "Envoi au manager",
  VALIDATION: "Validation",
  REFUS: "Refus",
  MODIFICATION: "Modification puis validation",
};

export interface EntreeHistoriqueHeures {
  id: string;
  le: string; // date et heure ISO
  par: string;
  idCollaborateur: string;
  idFeuille: string;
  lundi: string;
  action: ActionHistorique;
  avant: Record<string, number> | null;
  apres: Record<string, number>;
  motif: string | null;
}

export const DUREE_CONSERVATION_ANS = 3;

export type Resultat<T> = { ok: true; valeur: T } | { ok: false; erreur: string };
const echec = (erreur: string): { ok: false; erreur: string } => ({ ok: false, erreur });

export const idFeuille = (idCollaborateur: string, lundi: string) =>
  `F-${idCollaborateur}-${lundi}`;

export function nouvelleFeuille(
  idCollaborateur: string,
  jour: string,
  heures: Record<string, number>,
): FeuilleTemps {
  const lundi = lundiDeLaSemaine(jour);
  return {
    id: idFeuille(idCollaborateur, lundi),
    idCollaborateur,
    lundi,
    heures: Object.fromEntries(joursDeLaSemaine(lundi).map((d) => [d, heures[d] ?? 0])),
    commentaire: "",
    statut: "BROUILLON",
    motif: null,
    modifieeParManager: false,
    decidePar: null,
    decideLe: null,
  };
}

function erreurSaisie(heures: Record<string, number>) {
  for (const [date, h] of Object.entries(heures)) {
    const e = erreurHeures(h);
    if (e) return `${date} : ${e}`;
  }
  return null;
}

/** Le collaborateur modifie sa feuille : possible tant qu'elle n'est ni envoyée ni validée. */
export function modifierBrouillon(
  f: FeuilleTemps,
  heures: Record<string, number>,
  commentaire: string,
): Resultat<FeuilleTemps> {
  if (f.statut === "EN_ATTENTE" || f.statut === "VALIDEE")
    return echec("Une feuille envoyée ou validée ne peut plus être modifiée par le collaborateur");
  const e = erreurSaisie(heures);
  if (e) return echec(e);
  return {
    ok: true,
    valeur: {
      ...f,
      heures: { ...f.heures, ...heures },
      commentaire: commentaire.trim(),
      statut: "BROUILLON",
    },
  };
}

/** Envoi au manager : BROUILLON (ou REFUSEE corrigée) → EN_ATTENTE. Pas de semaine future. */
export function envoyerFeuille(f: FeuilleTemps, aujourdhui: string): Resultat<FeuilleTemps> {
  if (f.statut !== "BROUILLON" && f.statut !== "REFUSEE")
    return echec("Cette feuille a déjà été envoyée");
  if (f.lundi > aujourdhui)
    return echec("On ne déclare pas les heures d'une semaine qui n'a pas commencé");
  const e = erreurSaisie(f.heures);
  if (e) return echec(e);
  return {
    ok: true,
    valeur: { ...f, statut: "EN_ATTENTE", motif: null, decidePar: null, decideLe: null },
  };
}

interface Decision {
  par: string;
  le: string;
}

export function validerFeuille(f: FeuilleTemps, d: Decision): Resultat<FeuilleTemps> {
  if (f.statut !== "EN_ATTENTE") return echec("Seule une feuille en attente peut être validée");
  return {
    ok: true,
    valeur: { ...f, statut: "VALIDEE", motif: null, decidePar: d.par, decideLe: d.le },
  };
}

export function refuserFeuille(
  f: FeuilleTemps,
  d: Decision & { motif: string },
): Resultat<FeuilleTemps> {
  if (f.statut !== "EN_ATTENTE") return echec("Seule une feuille en attente peut être refusée");
  if (!d.motif.trim()) return echec("Le motif du refus est obligatoire");
  return {
    ok: true,
    valeur: { ...f, statut: "REFUSEE", motif: d.motif.trim(), decidePar: d.par, decideLe: d.le },
  };
}

/** Le manager corrige les heures (motif obligatoire) : la feuille corrigée est validée. */
export function modifierEtValider(
  f: FeuilleTemps,
  heures: Record<string, number>,
  d: Decision & { motif: string },
): Resultat<FeuilleTemps> {
  if (f.statut !== "EN_ATTENTE")
    return echec("Seule une feuille en attente peut être modifiée par le manager");
  if (!d.motif.trim()) return echec("Le motif de la modification est obligatoire");
  const e = erreurSaisie(heures);
  if (e) return echec(e);
  return {
    ok: true,
    valeur: {
      ...f,
      heures: { ...f.heures, ...heures },
      statut: "VALIDEE",
      motif: d.motif.trim(),
      modifieeParManager: true,
      decidePar: d.par,
      decideLe: d.le,
    },
  };
}

/** Ligne d'historique pour une action sur une feuille (on ajoute, on ne modifie jamais). */
export function entreeHistorique(
  action: ActionHistorique,
  avant: FeuilleTemps,
  apres: FeuilleTemps,
  par: string,
  le: string,
): EntreeHistoriqueHeures {
  const modifiees = JSON.stringify(avant.heures) !== JSON.stringify(apres.heures);
  return {
    id: `${le}-${apres.id}-${action}`,
    le,
    par,
    idCollaborateur: apres.idCollaborateur,
    idFeuille: apres.id,
    lundi: apres.lundi,
    action,
    avant: modifiees ? avant.heures : null,
    apres: apres.heures,
    motif: apres.motif,
  };
}

/** Date jusqu'à laquelle une ligne d'historique doit être gardée (3 ans après l'action). */
export function finConservation(le: string) {
  const d = le.slice(0, 10);
  return `${Number(d.slice(0, 4)) + DUREE_CONSERVATION_ANS}${d.slice(4)}`.replace(
    /-02-29$/,
    "-02-28",
  );
}

/** La durée de conservation est dépassée : la ligne est à supprimer (par un RH, après contrôle). */
export function aSupprimer(e: EntreeHistoriqueHeures, aujourdhui: string) {
  return finConservation(e.le) < aujourdhui;
}

/** Feuilles en attente que cet utilisateur peut traiter (règle de droit fournie par l'appelant). */
export function feuillesATraiter<P>(
  feuilles: FeuilleTemps[],
  personnes: Map<string, P>,
  peutTraiter: (personne: P) => boolean,
) {
  return feuilles.filter((f) => {
    const p = personnes.get(f.idCollaborateur);
    return f.statut === "EN_ATTENTE" && p !== undefined && peutTraiter(p);
  });
}

/** Dimanche de la semaine d'une feuille : les heures sont rattachées au mois de ce jour. */
export const dimancheDe = (f: Pick<FeuilleTemps, "lundi">) => ajouterJours(f.lundi, 6);
