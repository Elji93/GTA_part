// Remontée de la GTA vers la Paie (décision D35) : chaque compteur GTA est associé à un code
// rubrique de paie, pour que la valorisation se fasse sans ressaisie. Les codes proposés par défaut
// sont modifiables par les RH (Administration RH) pour reprendre ceux du module Paie.
// La GTA ne calcule AUCUN montant : elle transmet des quantités (heures ou jours) par rubrique.
// Rattachement au mois :
// - heures supplémentaires et complémentaires : mois du dimanche de la semaine (semaine civile) ;
// - absences : partie de l'absence comprise dans le mois (jours ouvrés).
import type { Collaborateur } from "../collaborateurs/types";
import type { Absence } from "../absences/demandes";
import { dureeAbsence } from "../absences/periode";
import { infoAbsence, type CodeAbsence } from "../absences/types-absence";
import { calculerSemaine, CONTINGENT_ANNUEL } from "./heures";
import { dimancheDe, type FeuilleTemps } from "./feuilles";

export const COMPTEURS_PAIE = [
  "HS25",
  "HS50",
  "HC10",
  "HC25",
  "CP",
  "RTT",
  "CET",
  "ABSENCE_NON_REMUNEREE",
  "ABSENCE_IJSS",
  "ABSENCE_ALLOCATION",
  "ABSENCE_REMUNEREE",
  "TELETRAVAIL",
] as const;
export type CompteurPaie = (typeof COMPTEURS_PAIE)[number];

export interface DefinitionRubrique {
  libelle: string;
  unite: "heures" | "jours";
  codeParDefaut: string;
  detail: string;
}

export const RUBRIQUES: Record<CompteurPaie, DefinitionRubrique> = {
  HS25: {
    libelle: "Heures supplémentaires majorées à 25 %",
    unite: "heures",
    codeParDefaut: "HS25",
    detail: "36e à 43e heure de la semaine (C. trav., art. L3121-36)",
  },
  HS50: {
    libelle: "Heures supplémentaires majorées à 50 %",
    unite: "heures",
    codeParDefaut: "HS50",
    detail: "À partir de la 44e heure de la semaine",
  },
  HC10: {
    libelle: "Heures complémentaires majorées à 10 %",
    unite: "heures",
    codeParDefaut: "HC10",
    detail: "Temps partiel, jusqu'au dixième du contrat (art. L3123-8)",
  },
  HC25: {
    libelle: "Heures complémentaires majorées à 25 %",
    unite: "heures",
    codeParDefaut: "HC25",
    detail: "Temps partiel, au-delà du dixième du contrat",
  },
  CP: {
    libelle: "Congés payés pris",
    unite: "jours",
    codeParDefaut: "ABS-CP",
    detail: "Indemnité de congés payés",
  },
  RTT: {
    libelle: "RTT pris",
    unite: "jours",
    codeParDefaut: "ABS-RTT",
    detail: "Jours de réduction du temps de travail",
  },
  CET: {
    libelle: "Congés pris sur le CET",
    unite: "jours",
    codeParDefaut: "ABS-CET",
    detail: "Jours pris sur le compte épargne-temps",
  },
  ABSENCE_NON_REMUNEREE: {
    libelle: "Absences non rémunérées",
    unite: "jours",
    codeParDefaut: "ABS-NR",
    detail: "Retenue sur salaire (CDC §10.3)",
  },
  ABSENCE_IJSS: {
    libelle: "Absences indemnisées par la Sécurité sociale",
    unite: "jours",
    codeParDefaut: "ABS-IJ",
    detail: "Maladie, accident du travail, maternité, paternité…",
  },
  ABSENCE_ALLOCATION: {
    libelle: "Absences indemnisées par une allocation",
    unite: "jours",
    codeParDefaut: "ABS-ALLOC",
    detail: "Congé parental, proche aidant…",
  },
  ABSENCE_REMUNEREE: {
    libelle: "Autres absences rémunérées",
    unite: "jours",
    codeParDefaut: "ABS-MAINT",
    detail: "Événements familiaux, formation…",
  },
  TELETRAVAIL: {
    libelle: "Jours de télétravail",
    unite: "jours",
    codeParDefaut: "TT",
    detail: "Pour information : jour travaillé, sans effet sur le salaire",
  },
};

export const codesParDefaut = () =>
  Object.fromEntries(COMPTEURS_PAIE.map((c) => [c, RUBRIQUES[c].codeParDefaut])) as Record<
    CompteurPaie,
    string
  >;

/** Compteur de paie d'un type d'absence. */
export function compteurDuType(type: CodeAbsence): CompteurPaie {
  if (type === "CP" || type === "RTT" || type === "TELETRAVAIL") return type;
  if (type === "CONGE_CET") return "CET";
  const r = infoAbsence(type).remuneration;
  if (r === "NON_REMUNEREE") return "ABSENCE_NON_REMUNEREE";
  if (r === "IJ_SECURITE_SOCIALE") return "ABSENCE_IJSS";
  if (r === "ALLOCATION") return "ABSENCE_ALLOCATION";
  return "ABSENCE_REMUNEREE";
}

/** Erreur dans les codes saisis par les RH (vide ou en double), ou null. */
export function erreurCodes(codes: Record<CompteurPaie, string>) {
  const vus = new Map<string, CompteurPaie>();
  for (const c of COMPTEURS_PAIE) {
    const code = (codes[c] ?? "").trim();
    if (!code) return `Code manquant pour « ${RUBRIQUES[c].libelle} »`;
    if (vus.has(code)) return `Le code ${code} est utilisé deux fois`;
    vus.set(code, c);
  }
  return null;
}

export interface LigneVariable {
  idCollaborateur: string;
  compteur: CompteurPaie;
  code: string;
  libelle: string;
  quantite: number;
  unite: "heures" | "jours";
}

const arrondi = (n: number) => Math.round(n * 100) / 100;

/** Heures supplémentaires et complémentaires d'une feuille VALIDÉE. */
export function heuresDeLaFeuille(
  f: FeuilleTemps,
  absences: Absence[],
  tauxTempsTravail: number,
  typesTempsEffectif: readonly string[],
) {
  const c = calculerSemaine(f.lundi, f.heures, absences, tauxTempsTravail, typesTempsEffectif);
  return { HS25: c.hs25, HS50: c.hs50, HC10: c.hc10, HC25: c.hc25, travaille: c.travaille };
}

/**
 * Variables de paie d'un mois (AAAA-MM) : une ligne par collaborateur et par rubrique non nulle.
 * Seules les feuilles et absences VALIDÉES remontent.
 */
export function variablesDuMois(
  mois: string,
  personnes: Pick<Collaborateur, "id" | "tauxTempsTravail">[],
  absences: Absence[],
  feuilles: FeuilleTemps[],
  codes: Record<CompteurPaie, string>,
  typesTempsEffectif: readonly string[],
): LigneVariable[] {
  const debut = `${mois}-01`;
  const [a, m] = mois.split("-").map(Number);
  const fin = new Date(Date.UTC(a!, m!, 0)).toISOString().slice(0, 10);
  const lignes: LigneVariable[] = [];
  for (const p of personnes) {
    const totaux = new Map<CompteurPaie, number>();
    const ajouter = (c: CompteurPaie, q: number) =>
      q > 0 && totaux.set(c, arrondi((totaux.get(c) ?? 0) + q));
    const siennes = absences.filter((x) => x.idCollaborateur === p.id);
    feuilles
      .filter(
        (f) =>
          f.idCollaborateur === p.id && f.statut === "VALIDEE" && dimancheDe(f).startsWith(mois),
      )
      .forEach((f) => {
        const h = heuresDeLaFeuille(f, siennes, p.tauxTempsTravail, typesTempsEffectif);
        (["HS25", "HS50", "HC10", "HC25"] as const).forEach((c) => ajouter(c, h[c]));
      });
    siennes
      .filter((x) => x.statut === "VALIDEE")
      .forEach((x) => ajouter(compteurDuType(x.type), dureeAbsence(x, debut, fin)));
    COMPTEURS_PAIE.forEach((c) => {
      const q = totaux.get(c);
      if (q)
        lignes.push({
          idCollaborateur: p.id,
          compteur: c,
          code: codes[c],
          libelle: RUBRIQUES[c].libelle,
          quantite: q,
          unite: RUBRIQUES[c].unite,
        });
    });
  }
  return lignes;
}

/** Fichier CSV (séparateur « ; », comme Excel en français) des variables du mois, pour la Paie. */
export function csvVariables(mois: string, lignes: LigneVariable[]) {
  const nombre = (n: number) => String(n).replace(".", ",");
  return [
    "mois;id_collaborateur;code_rubrique;libelle;quantite;unite",
    ...lignes.map((l) =>
      [mois, l.idCollaborateur, l.code, l.libelle, nombre(l.quantite), l.unite].join(";"),
    ),
  ].join("\n");
}

/** Heures supplémentaires de l'année civile d'une personne, et contingent de 220 h. */
export function contingentAnnuel(
  annee: number,
  idCollaborateur: string,
  tauxTempsTravail: number,
  absences: Absence[],
  feuilles: FeuilleTemps[],
  typesTempsEffectif: readonly string[],
) {
  const hs = feuilles
    .filter(
      (f) =>
        f.idCollaborateur === idCollaborateur &&
        f.statut === "VALIDEE" &&
        dimancheDe(f).startsWith(String(annee)),
    )
    .reduce((n, f) => {
      const h = heuresDeLaFeuille(f, absences, tauxTempsTravail, typesTempsEffectif);
      return n + h.HS25 + h.HS50;
    }, 0);
  const total = arrondi(hs);
  // Au-delà du contingent : contrepartie obligatoire en repos de 100 % (entreprise de plus de
  // 20 salariés, C. trav., art. L3121-30 et D3121-23) ; 50 % pour 20 salariés au plus.
  return {
    total,
    part: total / CONTINGENT_ANNUEL,
    depassement: arrondi(Math.max(0, total - CONTINGENT_ANNUEL)),
  };
}
