// Durée d'une absence en jours ouvrés, à la demi-journée près.
// Simplification assumée (CDC §5.3) : décompte en jours OUVRÉS et non en jours ouvrables,
// identique pour les temps partiels.
import { ajouterJours, estDateValide, estJourOuvre } from "./calendrier";

export type MomentDebut = "MATIN" | "APRES_MIDI";
export type MomentFin = "MIDI" | "SOIR";

/** Une absence commence le matin ou l'après-midi, et se termine à midi ou le soir. */
export interface Periode {
  dateDebut: string; // AAAA-MM-JJ
  momentDebut: MomentDebut;
  dateFin: string; // AAAA-MM-JJ
  momentFin: MomentFin;
}

/** Renvoie la raison pour laquelle la période est invalide, ou null si elle est correcte. */
export function erreurPeriode(p: Periode): string | null {
  if (!estDateValide(p.dateDebut)) return "Date de début invalide";
  if (!estDateValide(p.dateFin)) return "Date de fin invalide";
  if (p.dateFin < p.dateDebut) return "La date de fin est avant la date de début";
  if (p.dateDebut === p.dateFin && p.momentDebut === "APRES_MIDI" && p.momentFin === "MIDI") {
    return "Une absence d'un seul jour ne peut pas commencer l'après-midi et finir à midi";
  }
  return null;
}

/**
 * Nombre de jours d'absence, éventuellement limité aux dates comprises entre `debutLimite` et `finLimite`.
 * Chaque jour ouvré compte 2 demi-journées de 0,5 jour ; week-ends et jours fériés comptent 0.
 * Une période invalide compte 0.
 */
export function dureeAbsence(p: Periode, debutLimite?: string, finLimite?: string): number {
  if (erreurPeriode(p)) return 0;
  const debut = debutLimite && debutLimite > p.dateDebut ? debutLimite : p.dateDebut;
  const fin = finLimite && finLimite < p.dateFin ? finLimite : p.dateFin;
  let demiJournees = 0; // entier : pas d'erreur d'arrondi
  for (let jour = debut; jour <= fin; jour = ajouterJours(jour, 1)) {
    if (!estJourOuvre(jour)) continue;
    demiJournees += 2;
    if (jour === p.dateDebut && p.momentDebut === "APRES_MIDI") demiJournees--;
    if (jour === p.dateFin && p.momentFin === "MIDI") demiJournees--;
  }
  return demiJournees / 2;
}

/** Durée d'une absence comprise dans un mois donné (mois de 1 à 12). */
export function dureeDansLeMois(p: Periode, annee: number, mois: number) {
  const debut = `${annee}-${String(mois).padStart(2, "0")}-01`;
  const fin = ajouterJours(
    mois === 12 ? `${annee + 1}-01-01` : `${annee}-${String(mois + 1).padStart(2, "0")}-01`,
    -1,
  );
  return dureeAbsence(p, debut, fin);
}

/** Position d'une demi-journée dans le temps, pour comparer deux périodes. */
const borneDebut = (p: Periode) => `${p.dateDebut}#${p.momentDebut === "MATIN" ? 0 : 1}`;
const borneFin = (p: Periode) => `${p.dateFin}#${p.momentFin === "MIDI" ? 0 : 1}`;

/** Deux absences se chevauchent-elles ? Un matin et l'après-midi du même jour ne se chevauchent pas. */
export function seChevauchent(a: Periode, b: Periode) {
  return borneDebut(a) <= borneFin(b) && borneDebut(b) <= borneFin(a);
}

/** L'absence couvre-t-elle cette demi-journée ? (0 = matin, 1 = après-midi) */
export function couvreDemiJournee(p: Periode, jour: string, demi: 0 | 1) {
  const borne = `${jour}#${demi}`;
  return borneDebut(p) <= borne && borne <= borneFin(p);
}
