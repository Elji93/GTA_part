// Calculs du calendrier annuel de la GTA : grille des 12 mois et absences de chaque demi-journée.
import { ajouterJours } from "./calendrier";
import type { Absence, StatutAbsence } from "./demandes";
import { couvreDemiJournee, dureeAbsence } from "./periode";
import { estAbsence } from "./types-absence";

export const NOMS_MOIS = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];
export const JOURS_SEMAINE = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

export interface MoisCalendrier {
  annee: number;
  mois: number; // 1 à 12
  libelle: string;
  /** Cases de la grille, du lundi au dimanche : une date AAAA-MM-JJ, ou null pour une case vide. */
  cases: (string | null)[];
}

/** Les 12 mois d'une année, chacun en grille commençant un lundi. */
export function moisDeLAnnee(annee: number): MoisCalendrier[] {
  return NOMS_MOIS.map((libelle, i) => {
    const mois = i + 1;
    const premier = `${annee}-${String(mois).padStart(2, "0")}-01`;
    const jourSemaine = (new Date(`${premier}T00:00:00Z`).getUTCDay() + 6) % 7; // 0 = lundi
    const cases: (string | null)[] = Array.from({ length: jourSemaine }, () => null);
    for (
      let jour = premier;
      jour.slice(0, 7) === premier.slice(0, 7);
      jour = ajouterJours(jour, 1)
    ) {
      cases.push(jour);
    }
    while (cases.length % 7 !== 0) cases.push(null);
    return { annee, mois, libelle, cases };
  });
}

/** Tous les jours calendaires d'un mois (mois de 1 à 12), au format AAAA-MM-JJ. */
export function joursDuMois(annee: number, mois: number) {
  const premier = `${annee}-${String(mois).padStart(2, "0")}-01`;
  const jours: string[] = [];
  for (let j = premier; j.slice(0, 7) === premier.slice(0, 7); j = ajouterJours(j, 1))
    jours.push(j);
  return jours;
}

/** Statuts affichés dans le calendrier (les absences refusées ou annulées n'y apparaissent pas). */
const PRIORITE: Partial<Record<StatutAbsence, number>> = {
  VALIDEE: 3,
  EN_ATTENTE: 2,
  BROUILLON: 1,
};

/** Absences d'une journée : une pour le matin, une pour l'après-midi (ou aucune). */
export interface JourOccupe {
  matin?: Absence;
  apresMidi?: Absence;
}

/**
 * Pour une année, associe chaque date à l'absence de son matin et de son après-midi.
 * Si deux absences se superposent (par exemple un brouillon et une absence validée),
 * la plus avancée l'emporte : validée, puis en attente, puis brouillon.
 */
export function carteDesAbsences(absences: Absence[], annee: number): Map<string, JourOccupe> {
  const carte = new Map<string, JourOccupe>();
  const debutAnnee = `${annee}-01-01`;
  const finAnnee = `${annee}-12-31`;
  const garder = (actuelle: Absence | undefined, nouvelle: Absence) =>
    !actuelle || (PRIORITE[nouvelle.statut] ?? 0) > (PRIORITE[actuelle.statut] ?? 0)
      ? nouvelle
      : actuelle;

  absences
    .filter((a) => PRIORITE[a.statut] !== undefined)
    .forEach((a) => {
      const debut = a.dateDebut > debutAnnee ? a.dateDebut : debutAnnee;
      const fin = a.dateFin < finAnnee ? a.dateFin : finAnnee;
      for (let jour = debut; jour <= fin; jour = ajouterJours(jour, 1)) {
        const occupe = carte.get(jour) ?? {};
        if (couvreDemiJournee(a, jour, 0)) occupe.matin = garder(occupe.matin, a);
        if (couvreDemiJournee(a, jour, 1)) occupe.apresMidi = garder(occupe.apresMidi, a);
        carte.set(jour, occupe);
      }
    });
  return carte;
}

/**
 * Jours validés sur une période (bornes incluses), en séparant les absences du télétravail,
 * qui est un jour travaillé et ne doit jamais être compté comme une absence.
 */
export function joursValides(absences: Absence[], debut: string, fin: string) {
  let absence = 0;
  let teletravail = 0;
  absences
    .filter((a) => a.statut === "VALIDEE")
    .forEach((a) => {
      const jours = Math.round(dureeAbsence(a, debut, fin) * 2);
      if (estAbsence(a.type)) absence += jours;
      else teletravail += jours;
    });
  return { absence: absence / 2, teletravail: teletravail / 2 };
}
