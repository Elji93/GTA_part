// Compteurs de congés détaillés par période : N-2, N-1, N, et compte épargne-temps (CET).
//
// - CP : période de référence du 1er juin au 31 mai (C. trav., art. L3141-10).
//   N = période en cours d'acquisition ; N-1 = jours acquis, à prendre ; N-2 = reliquat reporté.
// - RTT : par année civile (N = année en cours).
// - CET : jours épargnés, si un accord d'entreprise l'a mis en place (facultatif dans le privé).
//   Source : https://www.service-public.gouv.fr/particuliers/vosdroits/F1907
//
// Le CSV ne donne qu'un total par compteur. Hypothèse documentée : solde_cp est placé en N-1
// (jours acquis à prendre), solde_rtt en N (année en cours), N-2 et CET à 0. Un RH peut ajuster.
// Une prise de jours utilise d'abord les plus anciens : N-2, puis N-1, puis N.
import type { Collaborateur } from "../collaborateurs/types";

export const PERIODES = ["N_2", "N_1", "N"] as const;
export type PeriodeCompteur = (typeof PERIODES)[number];
export type Compteur = Record<PeriodeCompteur, number>;

export interface Compteurs {
  cp: Compteur;
  rtt: Compteur;
  cet: number;
}

export type NomCompteur = "cp" | "rtt" | "cet";

/** Jours pris sur chaque période, gardés sur l'absence validée pour pouvoir les rendre à l'identique. */
export type Imputation = { compteur: NomCompteur } & Partial<Compteur> & { cet?: number };

const centiemes = (n: number) => Math.round(n * 100);
const jours = (c: number) => c / 100;

export function compteursInitiaux(c: Pick<Collaborateur, "soldeCp" | "soldeRtt">): Compteurs {
  return {
    cp: { N_2: 0, N_1: c.soldeCp, N: 0 },
    rtt: { N_2: 0, N_1: 0, N: c.soldeRtt },
    cet: 0,
  };
}

export function total(compteur: Compteur) {
  return jours(PERIODES.reduce((n, p) => n + centiemes(compteur[p]), 0));
}

/** Totaux utilisés par les règles de demande (solde disponible, contrôle à la validation). */
export function soldesTotaux(c: Compteurs) {
  return { soldeCp: total(c.cp), soldeRtt: total(c.rtt), soldeCet: c.cet };
}

/** Prend des jours sur un compteur, en commençant par les plus anciens. Null si le total ne suffit pas. */
export function imputer(
  c: Compteurs,
  nom: NomCompteur,
  duree: number,
): { compteurs: Compteurs; imputation: Imputation } | null {
  let reste = centiemes(duree);
  if (nom === "cet") {
    if (centiemes(c.cet) < reste) return null;
    return {
      compteurs: { ...c, cet: jours(centiemes(c.cet) - reste) },
      imputation: { compteur: "cet", cet: duree },
    };
  }
  const compteur = c[nom];
  if (centiemes(total(compteur)) < reste) return null;
  const nouveau = { ...compteur };
  const imputation: Imputation = { compteur: nom };
  for (const p of PERIODES) {
    const pris = Math.min(reste, centiemes(nouveau[p]));
    if (pris > 0) {
      nouveau[p] = jours(centiemes(nouveau[p]) - pris);
      imputation[p] = jours(pris);
      reste -= pris;
    }
  }
  return { compteurs: { ...c, [nom]: nouveau }, imputation };
}

/** Rend les jours d'une absence annulée, sur les mêmes périodes que celles utilisées. */
export function restituer(c: Compteurs, imputation: Imputation): Compteurs {
  if (imputation.compteur === "cet")
    return { ...c, cet: jours(centiemes(c.cet) + centiemes(imputation.cet ?? 0)) };
  const nouveau = { ...c[imputation.compteur] };
  PERIODES.forEach((p) => {
    nouveau[p] = jours(centiemes(nouveau[p]) + centiemes(imputation[p] ?? 0));
  });
  return { ...c, [imputation.compteur]: nouveau };
}

/** Libellés des périodes, avec leurs dates, pour la date du jour (AAAA-MM-JJ). */
export function libellesPeriodes(aujourdhui: string) {
  const annee = Number(aujourdhui.slice(0, 4));
  const debutCp = Number(aujourdhui.slice(5, 7)) >= 6 ? annee : annee - 1; // période CP en cours : juin → mai
  const cp = (decalage: number) => `${debutCp - decalage}-${debutCp - decalage + 1}`;
  return {
    cp: {
      N_2: `N-2 · reliquat ${cp(2)}`,
      N_1: `N-1 · acquis ${cp(1)}`,
      N: `N · en cours ${cp(0)}`,
    } satisfies Record<PeriodeCompteur, string>,
    rtt: {
      N_2: `N-2 · ${annee - 2}`,
      N_1: `N-1 · ${annee - 1}`,
      N: `N · ${annee}`,
    } satisfies Record<PeriodeCompteur, string>,
  };
}
