// Bilan GTA pour le tableau de bord des administrateurs RH (décision D18).
// Réservé aux RH_ADMIN : l'appelant vérifie estAdministrateur (src/lib/droits.ts).
//
// Règles de calcul :
// - seules les absences VALIDEES comptent, pour leur seule partie comprise dans la période ;
// - le télétravail n'est jamais une absence (D14) : il est compté à part ;
// - taux d'absentéisme = jours d'absence ÷ (effectif × jours ouvrés de la période) ;
// - les jours sont additionnés en demi-journées entières et les soldes en centièmes :
//   aucune erreur d'arrondi.
import type { Collaborateur } from "../collaborateurs/types";
import { ajouterJours } from "./calendrier";
import { soldesTotaux, type Compteurs } from "./compteurs";
import type { Absence, TypeAbsence } from "./demandes";
import { dureeAbsence } from "./periode";
import { estAbsence, infoAbsence } from "./types-absence";

export interface PeriodeBilan {
  debut: string; // AAAA-MM-JJ, inclus
  fin: string; // AAAA-MM-JJ, inclus
}

export function periodeDuMois(annee: number, mois: number): PeriodeBilan {
  const debut = `${annee}-${String(mois).padStart(2, "0")}-01`;
  const suivant =
    mois === 12 ? `${annee + 1}-01-01` : `${annee}-${String(mois + 1).padStart(2, "0")}-01`;
  return { debut, fin: ajouterJours(suivant, -1) };
}

export function periodeDeLAnnee(annee: number): PeriodeBilan {
  return { debut: `${annee}-01-01`, fin: `${annee}-12-31` };
}

/** Jours ouvrés (lundi-vendredi hors jours fériés) de la période. */
export function joursOuvres({ debut, fin }: PeriodeBilan) {
  return dureeAbsence({ dateDebut: debut, momentDebut: "MATIN", dateFin: fin, momentFin: "SOIR" });
}

/** Pourcentage à deux décimales (un petit taux ne s'affiche pas « 0 % ») ; null si le dénominateur est nul. */
export function pourcentage(numerateur: number, denominateur: number) {
  if (denominateur <= 0) return null;
  return Math.round((numerateur / denominateur) * 10000) / 100;
}

const demiJournees = (a: Absence, p: PeriodeBilan) =>
  Math.round(dureeAbsence(a, p.debut, p.fin) * 2);

export interface LigneType {
  code: TypeAbsence;
  jours: number;
  nombre: number; // nombre d'absences touchant la période
}

export interface LigneService {
  service: string;
  effectif: number;
  joursAbsence: number;
  joursTeletravail: number;
  taux: number | null;
}

export interface LigneMois {
  mois: number; // 1 à 12
  absence: number;
  teletravail: number;
}

export interface CpAPoser {
  personne: Collaborateur;
  jours: number; // N-2 + N-1
}

export interface BilanGta {
  effectif: number;
  joursOuvres: number;
  joursAbsence: number;
  joursMaladie: number; // catégorie « Santé » : maladie, accident du travail, maladie professionnelle
  joursTeletravail: number;
  tauxAbsenteisme: number | null;
  tauxMaladie: number | null;
  tauxTeletravail: number | null;
  nombreAbsences: number;
  personnesAbsentes: number;
  parType: LigneType[]; // absences seulement, du plus grand nombre de jours au plus petit
  parService: LigneService[]; // du taux le plus élevé au plus faible
  enAttente: { nombre: number; jours: number };
  soldesMoyens: { cp: number; rtt: number; cet: number } | null;
  cpAPoser: CpAPoser[]; // les 10 plus gros reliquats N-2 + N-1, à poser avant le 31 mai
}

export function bilanGta(
  personnes: Collaborateur[],
  absences: Absence[],
  compteursDe: (c: Collaborateur) => Compteurs,
  periode: PeriodeBilan,
): BilanGta {
  const ids = new Set(personnes.map((p) => p.id));
  const serviceDe = new Map(personnes.map((p) => [p.id, p.codeService]));
  const ouvres = joursOuvres(periode);
  const effectif = personnes.length;
  const capacite = effectif * ouvres;

  let absence = 0;
  let maladie = 0;
  let teletravail = 0;
  let nombreAbsences = 0;
  const absents = new Set<string>();
  const parType = new Map<TypeAbsence, { demi: number; nombre: number }>();
  const parService = new Map<string, { absence: number; teletravail: number }>();

  absences
    .filter((a) => a.statut === "VALIDEE" && ids.has(a.idCollaborateur))
    .forEach((a) => {
      const demi = demiJournees(a, periode);
      if (demi === 0) return;
      const service = serviceDe.get(a.idCollaborateur) ?? "";
      const ligneService = parService.get(service) ?? { absence: 0, teletravail: 0 };
      if (!estAbsence(a.type)) {
        teletravail += demi;
        ligneService.teletravail += demi;
      } else {
        absence += demi;
        ligneService.absence += demi;
        nombreAbsences++;
        absents.add(a.idCollaborateur);
        if (infoAbsence(a.type).categorie === "SANTE") maladie += demi;
        const t = parType.get(a.type) ?? { demi: 0, nombre: 0 };
        parType.set(a.type, { demi: t.demi + demi, nombre: t.nombre + 1 });
      }
      parService.set(service, ligneService);
    });

  const effectifs = new Map<string, number>();
  personnes.forEach((p) => effectifs.set(p.codeService, (effectifs.get(p.codeService) ?? 0) + 1));

  const enAttente = absences.filter((a) => a.statut === "EN_ATTENTE" && ids.has(a.idCollaborateur));

  const centiemes = (n: number) => Math.round(n * 100);
  const moyenne = (total: number) => Math.round(total / effectif) / 100;
  let cp = 0;
  let rtt = 0;
  let cet = 0;
  const cpAPoser: CpAPoser[] = [];
  personnes.forEach((p) => {
    const c = compteursDe(p);
    const s = soldesTotaux(c);
    cp += centiemes(s.soldeCp);
    rtt += centiemes(s.soldeRtt);
    cet += centiemes(s.soldeCet);
    const anciens = (centiemes(c.cp.N_2) + centiemes(c.cp.N_1)) / 100;
    if (anciens > 0) cpAPoser.push({ personne: p, jours: anciens });
  });

  return {
    effectif,
    joursOuvres: ouvres,
    joursAbsence: absence / 2,
    joursMaladie: maladie / 2,
    joursTeletravail: teletravail / 2,
    tauxAbsenteisme: pourcentage(absence / 2, capacite),
    tauxMaladie: pourcentage(maladie / 2, capacite),
    tauxTeletravail: pourcentage(teletravail / 2, capacite),
    nombreAbsences,
    personnesAbsentes: absents.size,
    parType: [...parType.entries()]
      .map(([code, t]) => ({ code, jours: t.demi / 2, nombre: t.nombre }))
      .sort((a, b) => b.jours - a.jours || a.code.localeCompare(b.code)),
    parService: [...effectifs.entries()]
      .map(([service, n]) => {
        const l = parService.get(service) ?? { absence: 0, teletravail: 0 };
        return {
          service,
          effectif: n,
          joursAbsence: l.absence / 2,
          joursTeletravail: l.teletravail / 2,
          taux: pourcentage(l.absence / 2, n * ouvres),
        };
      })
      .sort((a, b) => (b.taux ?? 0) - (a.taux ?? 0) || a.service.localeCompare(b.service)),
    enAttente: {
      nombre: enAttente.length,
      jours: enAttente.reduce((n, a) => n + Math.round(a.duree * 2), 0) / 2,
    },
    soldesMoyens: effectif === 0 ? null : { cp: moyenne(cp), rtt: moyenne(rtt), cet: moyenne(cet) },
    cpAPoser: cpAPoser
      .sort((a, b) => b.jours - a.jours || a.personne.nom.localeCompare(b.personne.nom))
      .slice(0, 10),
  };
}

/** Jours d'absence et de télétravail validés, mois par mois, pour une année. */
export function evolutionMensuelle(
  personnes: Collaborateur[],
  absences: Absence[],
  annee: number,
): LigneMois[] {
  const ids = new Set(personnes.map((p) => p.id));
  const validees = absences.filter((a) => a.statut === "VALIDEE" && ids.has(a.idCollaborateur));
  return Array.from({ length: 12 }, (_, i) => {
    const periode = periodeDuMois(annee, i + 1);
    let absence = 0;
    let teletravail = 0;
    validees.forEach((a) => {
      const demi = demiJournees(a, periode);
      if (estAbsence(a.type)) absence += demi;
      else teletravail += demi;
    });
    return { mois: i + 1, absence: absence / 2, teletravail: teletravail / 2 };
  });
}
