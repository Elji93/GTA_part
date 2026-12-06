// Feuille de temps : calcul de la semaine, des heures supplémentaires et complémentaires (D34).
//
// Règles légales appliquées par défaut (à défaut d'accord collectif) :
// - durée légale : 35 heures par semaine civile, du lundi au dimanche (C. trav., art. L3121-27) ;
// - heures supplémentaires (temps plein) : +25 % pour les 8 premières (36e à 43e heure), +50 %
//   au-delà (art. L3121-36) ; contingent annuel de 220 heures (art. L3121-30 et D3121-24) ;
// - heures complémentaires (temps partiel) : +10 % jusqu'au dixième de la durée du contrat,
//   +25 % au-delà, dans la limite du tiers (art. L3123-8, L3123-21 et L3123-29) ;
// - durées maximales : 10 heures par jour, 48 heures par semaine (art. L3121-18 et L3121-20) ;
// - seul le temps de travail EFFECTIF compte : jours fériés chômés, congés payés, RTT, maladie…
//   ne déclenchent pas d'heures supplémentaires, sauf accord ou usage contraire (Cass. soc.,
//   1er décembre 2004, n° 02-21.304 ; 17 novembre 2021, n° 19-15.374). Les RH peuvent cocher
//   les types qu'un accord assimile à du travail effectif (typesTempsEffectif).
// Sources : service-public.gouv.fr (F2391, F32428, F1911), Légifrance.
import { ajouterJours, estChome, estFerie } from "../absences/calendrier";
import type { Absence } from "../absences/demandes";
import { couvreDemiJournee } from "../absences/periode";
import { estAbsence } from "../absences/types-absence";

export const DUREE_LEGALE = 35;
export const HEURES_A_25 = 8;
export const CONTINGENT_ANNUEL = 220;
export const MAX_JOUR = 10;
export const MAX_SEMAINE = 48;
/** Pseudo-type « jour férié chômé », pour le paramétrage du temps effectif. */
export const JOUR_FERIE = "JOUR_FERIE";

const arrondi = (n: number) => Math.round(n * 100) / 100;

/** Les 7 dates de la semaine (lundi → dimanche). */
export function joursDeLaSemaine(lundi: string) {
  return Array.from({ length: 7 }, (_, i) => ajouterJours(lundi, i));
}

/** Durée hebdomadaire prévue au contrat (heures), d'après le taux de temps de travail. */
export function dureeContractuelle(tauxTempsTravail: number) {
  return arrondi((DUREE_LEGALE * tauxTempsTravail) / 100);
}

/** Saisie au quart d'heure, entre 0 et 24 heures. */
export function erreurHeures(heures: number) {
  if (!Number.isFinite(heures) || heures < 0 || heures > 24) return "Entre 0 et 24 heures par jour";
  if (Math.round(heures * 4) !== heures * 4) return "Saisie au quart d'heure (ex. 7,25 ou 7,5)";
  return null;
}

export interface DetailJour {
  date: string;
  travaille: number;
  assimile: number; // heures d'absence comptées comme travail effectif (selon le paramétrage)
  absence: string | null; // type de l'absence validée ce jour-là, ou JOUR_FERIE
}

export interface CalculSemaine {
  jours: DetailJour[];
  contractuel: number; // durée hebdomadaire du contrat
  tempsPartiel: boolean;
  travaille: number;
  assimile: number;
  effectif: number; // travaillé + assimilé : base du calcul
  hs25: number;
  hs50: number;
  hc10: number;
  hc25: number;
  alertes: string[];
}

export function calculerSemaine(
  lundi: string,
  heures: Record<string, number>,
  absences: Absence[], // absences de la personne
  tauxTempsTravail: number,
  typesTempsEffectif: readonly string[],
): CalculSemaine {
  const contractuel = dureeContractuelle(tauxTempsTravail);
  const tempsPartiel = tauxTempsTravail < 100;
  const parDemiJournee = contractuel / 5 / 2;
  const validees = absences.filter((a) => a.statut === "VALIDEE" && estAbsence(a.type));
  const alertes: string[] = [];

  const jours: DetailJour[] = joursDeLaSemaine(lundi).map((date) => {
    const travaille = heures[date] ?? 0;
    const semaine = new Date(`${date}T00:00:00Z`).getUTCDay();
    const ouvre = semaine !== 0 && semaine !== 6;
    let assimile = 0;
    let absence: string | null = null;
    if (ouvre && estFerie(date) && estChome(date)) {
      absence = JOUR_FERIE;
      if (typesTempsEffectif.includes(JOUR_FERIE)) assimile = parDemiJournee * 2;
    } else if (ouvre) {
      for (const demi of [0, 1] as const) {
        const a = validees.find((x) => couvreDemiJournee(x, date, demi));
        if (!a) continue;
        absence = a.type;
        if (typesTempsEffectif.includes(a.type)) assimile += parDemiJournee;
      }
    }
    if (travaille > MAX_JOUR)
      alertes.push(
        `${date} : ${travaille} h, au-delà de la durée maximale de ${MAX_JOUR} h par jour`,
      );
    return { date, travaille, assimile: arrondi(assimile), absence };
  });

  const travaille = arrondi(jours.reduce((n, j) => n + j.travaille, 0));
  const assimile = arrondi(jours.reduce((n, j) => n + j.assimile, 0));
  const effectif = arrondi(travaille + assimile);
  if (travaille > MAX_SEMAINE)
    alertes.push(
      `${travaille} h travaillées : au-delà de la durée maximale de ${MAX_SEMAINE} h par semaine`,
    );

  let hs25 = 0;
  let hs50 = 0;
  let hc10 = 0;
  let hc25 = 0;
  if (!tempsPartiel) {
    const hs = Math.max(0, effectif - DUREE_LEGALE);
    hs25 = Math.min(hs, HEURES_A_25);
    hs50 = hs - hs25;
  } else {
    const hc = Math.max(0, effectif - contractuel);
    const dixieme = contractuel / 10;
    hc10 = Math.min(hc, dixieme);
    hc25 = hc - hc10;
    if (hc > dixieme)
      alertes.push(
        `Heures complémentaires au-delà du dixième du contrat (${arrondi(dixieme)} h) : possible seulement si un accord de branche le prévoit`,
      );
    if (hc > contractuel / 3)
      alertes.push(
        `Heures complémentaires au-delà du tiers du contrat (${arrondi(contractuel / 3)} h) : interdit`,
      );
    if (effectif >= DUREE_LEGALE)
      alertes.push("Un temps partiel ne peut pas atteindre la durée légale de 35 h");
  }
  return {
    jours,
    contractuel,
    tempsPartiel,
    travaille,
    assimile,
    effectif,
    hs25: arrondi(hs25),
    hs50: arrondi(hs50),
    hc10: arrondi(hc10),
    hc25: arrondi(hc25),
    alertes,
  };
}

/** Heures prévues par défaut chaque jour (préremplissage) : 0 les jours d'absence, fériés et week-ends. */
export function heuresParDefaut(
  lundi: string,
  tauxTempsTravail: number,
  calcul: (j: string) => string | null,
) {
  const parJour = dureeContractuelle(tauxTempsTravail) / 5;
  return Object.fromEntries(
    joursDeLaSemaine(lundi).map((date, i) => [date, i < 5 && !calcul(date) ? arrondi(parJour) : 0]),
  );
}
