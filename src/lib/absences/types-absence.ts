// Catalogue des types d'absence du salarié du secteur privé (droit français), avec leur couleur.
// Sources : fiches service-public.gouv.fr et Code du travail (Légifrance), consultées le 02/12/2026.
// Les durées sont des MINIMUMS légaux ou des maximums indicatifs : la convention collective
// ou un accord d'entreprise peut prévoir mieux. Ce catalogue informe ; il ne remplace pas la fiche officielle.
//
// Les 5 types exigés par le cahier des charges (CP, RTT, Maladie, Absence non rémunérée, Autre)
// gardent leurs codes : CP, RTT, MALADIE, ABSENCE_NON_REMUNEREE, AUTRE.

export type CategorieAbsence =
  | "TRAVAIL"
  | "CONGES_REPOS"
  | "SANTE"
  | "PARENTALITE"
  | "EVENEMENTS_FAMILIAUX"
  | "AIDANTS"
  | "PERSONNEL_AUTRES";

export const LIBELLES_CATEGORIE: Record<CategorieAbsence, string> = {
  TRAVAIL: "Jours travaillés (pas des absences)",
  CONGES_REPOS: "Congés et repos",
  SANTE: "Maladie et accident",
  PARENTALITE: "Naissance, adoption et parentalité",
  EVENEMENTS_FAMILIAUX: "Événements familiaux",
  AIDANTS: "Aide à un proche",
  PERSONNEL_AUTRES: "Motif personnel et autres",
};

/** Qui paie pendant l'absence (indication générale, hors convention plus favorable). */
export type Remuneration =
  "TRAVAIL" | "MAINTENUE" | "IJ_SECURITE_SOCIALE" | "ALLOCATION" | "NON_REMUNEREE";

export const LIBELLES_REMUNERATION: Record<Remuneration, string> = {
  TRAVAIL: "Jour travaillé : salaire normal, ce n'est pas une absence",
  MAINTENUE: "Salaire maintenu par l'employeur",
  IJ_SECURITE_SOCIALE:
    "Salaire suspendu : indemnités journalières de la Sécurité sociale (complément employeur possible)",
  ALLOCATION: "Non rémunéré par l'employeur : allocation possible (CAF, MSA ou CPAM)",
  NON_REMUNEREE: "Non rémunéré",
};

export interface DureeLegale {
  valeur: number;
  unite:
    "jours ouvrables" | "jours ouvrés" | "jours calendaires" | "semaines" | "mois" | "jours par an";
  precision?: string;
}

export interface TypeAbsenceInfo {
  code: string;
  libelle: string;
  abreviation: string; // affichée dans les cases du calendrier
  categorie: CategorieAbsence;
  couleur: string; // couleur de fond (#RRGGBB)
  remuneration: Remuneration;
  dureeLegale?: DureeLegale;
  justificatif?: string;
  /** false : jour travaillé (télétravail), affiché mais jamais compté comme une absence ni déduit d'un solde. */
  absence?: false;
  /** Si présent : l'employeur ne peut pas refuser cette absence (il en prend acte), pour cette raison. */
  nonRefusable?: string;
  reference: string; // article ou texte de référence
  source: string; // page officielle
}

const SP = "https://www.service-public.gouv.fr/particuliers/vosdroits/";
const L3142_4 = "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000054251220";

export const CATALOGUE_ABSENCES = [
  // ---------- Jours travaillés (pas des absences) ----------
  {
    code: "TELETRAVAIL",
    libelle: "Télétravail",
    abreviation: "TT",
    categorie: "TRAVAIL",
    couleur: "#00695C",
    remuneration: "TRAVAIL",
    absence: false,
    justificatif: "Accord de l'employeur, selon l'accord collectif ou la charte de télétravail",
    reference:
      "C. trav., art. L1222-9 à L1222-11 (refus motivé si le poste est éligible selon l'accord ou la charte)",
    source:
      "https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006072050/LEGISCTA000025558058/",
  },
  // ---------- Congés et repos ----------
  {
    code: "CP",
    libelle: "Congés payés",
    abreviation: "CP",
    categorie: "CONGES_REPOS",
    couleur: "#2E7D32",
    remuneration: "MAINTENUE",
    reference: "C. trav., art. L3141-1 et suivants (2,5 jours ouvrables acquis par mois)",
    source: `${SP}F2258`,
  },
  {
    code: "RTT",
    libelle: "RTT (réduction du temps de travail)",
    abreviation: "RTT",
    categorie: "CONGES_REPOS",
    couleur: "#00838F",
    remuneration: "MAINTENUE",
    reference: "Convention ou accord collectif (pas de durée fixée par la loi)",
    source: `${SP}F34151`,
  },
  {
    code: "CONGE_CET",
    libelle: "Congé pris sur le compte épargne-temps (CET)",
    abreviation: "CET",
    categorie: "CONGES_REPOS",
    couleur: "#0D47A1",
    remuneration: "MAINTENUE",
    justificatif: "Accord de l'employeur, selon l'accord d'entreprise qui a créé le CET",
    reference: "C. trav., art. L3151-1 et suivants (CET facultatif, créé par accord collectif)",
    source: `${SP}F1907`,
  },
  // ---------- Maladie et accident ----------
  {
    code: "MALADIE",
    libelle: "Arrêt maladie",
    abreviation: "MAL",
    categorie: "SANTE",
    couleur: "#C62828",
    remuneration: "IJ_SECURITE_SOCIALE",
    justificatif: "Arrêt de travail (certificat médical) à adresser à l'employeur",
    nonRefusable: "Arrêt prescrit par un médecin : l'employeur ne peut pas le refuser.",
    reference: "Code de la sécurité sociale ; C. trav., art. L1226-1 (complément employeur)",
    source: `${SP}F303`,
  },
  {
    code: "ACCIDENT_TRAVAIL",
    libelle: "Accident du travail",
    abreviation: "AT",
    categorie: "SANTE",
    couleur: "#AD1457",
    remuneration: "IJ_SECURITE_SOCIALE",
    justificatif: "Certificat médical ; déclaration d'accident par l'employeur",
    nonRefusable: "Arrêt prescrit par un médecin : l'employeur ne peut pas le refuser.",
    reference: "Code de la sécurité sociale, art. L411-1",
    source: `${SP}F171`,
  },
  {
    code: "MALADIE_PROFESSIONNELLE",
    libelle: "Maladie professionnelle",
    abreviation: "MP",
    categorie: "SANTE",
    couleur: "#6A1B9A",
    remuneration: "IJ_SECURITE_SOCIALE",
    justificatif: "Certificat médical",
    nonRefusable: "Arrêt prescrit par un médecin : l'employeur ne peut pas le refuser.",
    reference: "Code de la sécurité sociale, art. L461-1",
    source: `${SP}F176`,
  },
  // ---------- Naissance, adoption et parentalité ----------
  {
    code: "MATERNITE",
    libelle: "Congé de maternité",
    abreviation: "MAT",
    categorie: "PARENTALITE",
    couleur: "#D81B60",
    remuneration: "IJ_SECURITE_SOCIALE",
    dureeLegale: {
      valeur: 16,
      unite: "semaines",
      precision:
        "1er ou 2e enfant (6 avant, 10 après) ; davantage à partir du 3e enfant ou pour des naissances multiples",
    },
    justificatif: "Certificat médical",
    nonRefusable: "Congé protégé par la loi : l'employeur ne peut pas le refuser.",
    reference: "C. trav., art. L1225-17",
    source: `${SP}F2265`,
  },
  {
    code: "NAISSANCE",
    libelle: "Congé de naissance ou d'arrivée d'un enfant adopté",
    abreviation: "NAI",
    categorie: "PARENTALITE",
    couleur: "#3949AB",
    remuneration: "MAINTENUE",
    dureeLegale: { valeur: 3, unite: "jours ouvrables" },
    justificatif: "Acte de naissance ou attestation d'arrivée de l'enfant",
    nonRefusable:
      "Congé obligatoire (C. trav., art. L3142-1) : l'employeur ne peut pas le refuser.",
    reference: "C. trav., art. L3142-1 et L3142-4",
    source: `${SP}F2266`,
  },
  {
    code: "PATERNITE",
    libelle: "Congé de paternité et d'accueil de l'enfant",
    abreviation: "PAT",
    categorie: "PARENTALITE",
    couleur: "#1E88E5",
    remuneration: "IJ_SECURITE_SOCIALE",
    dureeLegale: {
      valeur: 25,
      unite: "jours calendaires",
      precision: "32 en cas de naissances multiples ; prévenir l'employeur 1 mois avant",
    },
    reference: "C. trav., art. L1225-35",
    source: `${SP}F3156`,
  },
  {
    code: "ADOPTION",
    libelle: "Congé d'adoption",
    abreviation: "ADO",
    categorie: "PARENTALITE",
    couleur: "#8E24AA",
    remuneration: "IJ_SECURITE_SOCIALE",
    dureeLegale: {
      valeur: 16,
      unite: "semaines",
      precision: "pour 1 enfant, si 0 ou 1 enfant déjà à charge",
    },
    reference: "C. trav., art. L1225-37",
    source: `${SP}F2268`,
  },
  {
    code: "CONGE_SUPPLEMENTAIRE_NAISSANCE",
    libelle: "Congé supplémentaire de naissance",
    abreviation: "CSN",
    categorie: "PARENTALITE",
    couleur: "#9575CD",
    remuneration: "ALLOCATION",
    dureeLegale: {
      valeur: 2,
      unite: "mois",
      precision: "1 ou 2 mois par parent, dans les 9 mois suivant la naissance",
    },
    nonRefusable:
      "L'employeur ne peut pas refuser ce congé si le délai de prévenance est respecté.",
    reference: "C. trav., art. L1225-46-2 et suivants",
    source: `${SP}F39685`,
  },
  {
    code: "CONGE_PARENTAL",
    libelle: "Congé parental d'éducation",
    abreviation: "CPE",
    categorie: "PARENTALITE",
    couleur: "#5E35B1",
    remuneration: "ALLOCATION",
    reference: "C. trav., art. L1225-47",
    source: `${SP}F2280`,
  },
  {
    code: "ENFANT_MALADE",
    libelle: "Congé pour enfant malade",
    abreviation: "ENF",
    categorie: "PARENTALITE",
    couleur: "#EF6C00",
    remuneration: "NON_REMUNEREE",
    dureeLegale: {
      valeur: 3,
      unite: "jours par an",
      precision: "5 si l'enfant a moins d'1 an ou si 3 enfants ou plus de moins de 16 ans",
    },
    justificatif: "Certificat médical",
    nonRefusable:
      "L'employeur ne peut ni refuser ni reporter ce congé, dans la limite des jours prévus.",
    reference: "C. trav., art. L1225-61",
    source: `${SP}F151`,
  },
  {
    code: "PRESENCE_PARENTALE",
    libelle: "Congé de présence parentale",
    abreviation: "PRP",
    categorie: "PARENTALITE",
    couleur: "#BA68C8",
    remuneration: "ALLOCATION",
    dureeLegale: {
      valeur: 310,
      unite: "jours ouvrés",
      precision: "par enfant et par pathologie, sur 3 ans maximum",
    },
    justificatif: "Certificat médical",
    nonRefusable: "L'employeur ne peut pas refuser ce congé.",
    reference: "C. trav., art. L1225-62",
    source: `${SP}F1631`,
  },
  // ---------- Événements familiaux (C. trav., art. L3142-4 : durées minimales en jours ouvrables) ----------
  {
    code: "MARIAGE_PACS",
    libelle: "Mariage ou Pacs du salarié",
    abreviation: "MAR",
    categorie: "EVENEMENTS_FAMILIAUX",
    couleur: "#F9A825",
    remuneration: "MAINTENUE",
    dureeLegale: { valeur: 4, unite: "jours ouvrables" },
    justificatif: "Acte de mariage ou attestation de Pacs",
    nonRefusable:
      "Droit du salarié sur justification (C. trav., art. L3142-1) : l'employeur ne peut pas le refuser.",
    reference: "C. trav., art. L3142-4",
    source: `${SP}F34154`,
  },
  {
    code: "MARIAGE_ENFANT",
    libelle: "Mariage d'un enfant",
    abreviation: "MEN",
    categorie: "EVENEMENTS_FAMILIAUX",
    couleur: "#FFD54F",
    remuneration: "MAINTENUE",
    dureeLegale: { valeur: 1, unite: "jours ouvrables" },
    justificatif: "Acte de mariage",
    nonRefusable:
      "Droit du salarié sur justification (C. trav., art. L3142-1) : l'employeur ne peut pas le refuser.",
    reference: "C. trav., art. L3142-4",
    source: `${SP}F35134`,
  },
  {
    code: "DECES_ENFANT",
    libelle: "Décès d'un enfant",
    abreviation: "DEN",
    categorie: "EVENEMENTS_FAMILIAUX",
    couleur: "#37474F",
    remuneration: "MAINTENUE",
    dureeLegale: {
      valeur: 12,
      unite: "jours ouvrables",
      precision:
        "14 si l'enfant avait moins de 25 ans, s'il était lui-même parent ou en cas de décès d'une personne de moins de 25 ans à charge",
    },
    justificatif: "Acte de décès",
    nonRefusable:
      "Droit du salarié sur justification (C. trav., art. L3142-1) : l'employeur ne peut pas le refuser.",
    reference: "C. trav., art. L3142-4",
    source: L3142_4,
  },
  {
    code: "CONGE_DEUIL",
    libelle: "Congé de deuil (enfant de moins de 25 ans)",
    abreviation: "DEU",
    categorie: "EVENEMENTS_FAMILIAUX",
    couleur: "#263238",
    remuneration: "MAINTENUE",
    dureeLegale: {
      valeur: 8,
      unite: "jours ouvrables",
      precision:
        "en plus du congé pour décès ; fractionnable, dans l'année du décès, prévenir 24 h avant",
    },
    justificatif: "Acte de décès",
    nonRefusable:
      "Droit du salarié sur justification (C. trav., art. L3142-1) : l'employeur ne peut pas le refuser.",
    reference: "C. trav., art. L3142-1-1 (le texte ne précise pas l'unité des jours)",
    source: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000041976515",
  },
  {
    code: "DECES_FAMILLE",
    libelle: "Décès du conjoint, d'un parent, d'un beau-parent, d'un frère ou d'une sœur",
    abreviation: "DEC",
    categorie: "EVENEMENTS_FAMILIAUX",
    couleur: "#546E7A",
    remuneration: "MAINTENUE",
    dureeLegale: { valeur: 3, unite: "jours ouvrables" },
    justificatif: "Acte de décès",
    nonRefusable:
      "Droit du salarié sur justification (C. trav., art. L3142-1) : l'employeur ne peut pas le refuser.",
    reference: "C. trav., art. L3142-4",
    source: `${SP}F2278`,
  },
  {
    code: "ANNONCE_PATHOLOGIE_ENFANT",
    libelle: "Annonce d'un handicap, d'une pathologie chronique ou d'un cancer chez un enfant",
    abreviation: "HAN",
    categorie: "EVENEMENTS_FAMILIAUX",
    couleur: "#FF8A65",
    remuneration: "MAINTENUE",
    dureeLegale: { valeur: 10, unite: "jours ouvrables" },
    justificatif: "Justificatif médical",
    nonRefusable:
      "Droit du salarié sur justification (C. trav., art. L3142-1) : l'employeur ne peut pas le refuser.",
    reference: "C. trav., art. L3142-4",
    source: L3142_4,
  },
  // ---------- Aide à un proche ----------
  {
    code: "PROCHE_AIDANT",
    libelle: "Congé de proche aidant",
    abreviation: "AID",
    categorie: "AIDANTS",
    couleur: "#0277BD",
    remuneration: "ALLOCATION",
    dureeLegale: {
      valeur: 3,
      unite: "mois",
      precision: "renouvelable, dans la limite d'un an sur toute la carrière",
    },
    reference: "C. trav., art. L3142-16 et suivants",
    source: `${SP}F16920`,
  },
  {
    code: "SOLIDARITE_FAMILIALE",
    libelle: "Congé de solidarité familiale (proche en fin de vie)",
    abreviation: "SOL",
    categorie: "AIDANTS",
    couleur: "#4FC3F7",
    remuneration: "ALLOCATION",
    reference: "C. trav., art. L3142-6 et suivants",
    source: `${SP}F1767`,
  },
  // ---------- Motif personnel et autres ----------
  {
    code: "ABSENCE_NON_REMUNEREE",
    libelle: "Absence non rémunérée (congé sans solde)",
    abreviation: "ANR",
    categorie: "PERSONNEL_AUTRES",
    couleur: "#6D4C41",
    remuneration: "NON_REMUNEREE",
    justificatif: "Accord de l'employeur (il peut refuser)",
    reference: "Pas prévu par la loi : durée convenue avec l'employeur",
    source: `${SP}F10431`,
  },
  {
    code: "SABBATIQUE",
    libelle: "Congé sabbatique",
    abreviation: "SAB",
    categorie: "PERSONNEL_AUTRES",
    couleur: "#A1887F",
    remuneration: "NON_REMUNEREE",
    justificatif: "36 mois d'ancienneté au moins",
    reference: "C. trav., art. L3142-28 et suivants",
    source: `${SP}F2381`,
  },
  {
    code: "FORMATION",
    libelle: "Formation (temps de travail)",
    abreviation: "FOR",
    categorie: "PERSONNEL_AUTRES",
    couleur: "#827717",
    remuneration: "MAINTENUE",
    reference: "Plan de développement des compétences",
    source: `${SP}F10030`,
  },
  {
    code: "AUTRE",
    libelle: "Autre absence (à préciser en commentaire)",
    abreviation: "AUT",
    categorie: "PERSONNEL_AUTRES",
    couleur: "#9E9E9E",
    remuneration: "NON_REMUNEREE",
    reference: "Selon le motif",
    source: "https://www.service-public.gouv.fr/particuliers/vosdroits/N510",
  },
] as const satisfies readonly TypeAbsenceInfo[];

export type CodeAbsence = (typeof CATALOGUE_ABSENCES)[number]["code"];

const PAR_CODE = new Map<string, TypeAbsenceInfo>(CATALOGUE_ABSENCES.map((t) => [t.code, t]));

export function infoAbsence(code: string): TypeAbsenceInfo {
  const info = PAR_CODE.get(code);
  if (!info) throw new Error(`Type d'absence inconnu : ${code}`);
  return info;
}

/** Le type est-il une absence ? (Le télétravail est un jour travaillé : non.) */
export function estAbsence(code: string) {
  return infoAbsence(code).absence !== false;
}

/** Types regroupés par catégorie, dans l'ordre du catalogue (pour les listes et la légende). */
export function typesParCategorie() {
  const groupes = new Map<CategorieAbsence, TypeAbsenceInfo[]>();
  CATALOGUE_ABSENCES.forEach((t) =>
    groupes.set(t.categorie, [...(groupes.get(t.categorie) ?? []), t]),
  );
  return [...groupes.entries()].map(([categorie, types]) => ({
    categorie,
    libelle: LIBELLES_CATEGORIE[categorie],
    types,
  }));
}

/* ---------- Contraste des couleurs (accessibilité) ---------- */

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contraste(hexA: string, hexB: string) {
  const [a, b] = [luminance(hexA), luminance(hexB)].sort((x, y) => y - x);
  return (a! + 0.05) / (b! + 0.05);
}

/** Couleur du texte (noir ou blanc) la plus lisible sur la couleur de fond. */
export function couleurTexte(fond: string) {
  return contraste(fond, "#FFFFFF") >= contraste(fond, "#1A1A1A") ? "#FFFFFF" : "#1A1A1A";
}
