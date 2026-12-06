// Motifs de refus d'une demande d'absence (décision D22) : une liste de réponses prédéfinies,
// plus « Autre », qui demande un texte libre. Le motif reste obligatoire (refuser, demandes.ts).
// Repère juridique : l'employeur fixe l'ordre des départs en congés après avis du CSE
// (C. trav., art. L3141-15 et L3141-16) ; un refus doit rester justifié par l'organisation.

export const AUTRE_MOTIF = "AUTRE";

export const MOTIFS_REFUS = [
  { code: "NECESSITE_SERVICE", libelle: "Nécessités de service (continuité de l'activité)" },
  { code: "EFFECTIF_MINIMUM", libelle: "Effectif minimum de l'équipe non atteint sur la période" },
  { code: "FORTE_ACTIVITE", libelle: "Période de forte activité" },
  { code: "CONGES_COLLEGUES", libelle: "Trop de collègues déjà absents sur la période" },
  { code: "DELAI_PREVENANCE", libelle: "Délai de prévenance non respecté" },
  { code: "ORDRE_DEPARTS", libelle: "Dates incompatibles avec l'ordre des départs en congés" },
  {
    code: "DATES_A_REVOIR",
    libelle: "Dates à revoir ensemble : merci de proposer une autre période",
  },
  { code: AUTRE_MOTIF, libelle: "Autre (préciser)" },
] as const;

export type CodeMotifRefus = (typeof MOTIFS_REFUS)[number]["code"];

/**
 * Texte du motif enregistré sur la demande. « Autre » exige un texte libre ; pour un motif
 * prédéfini, un complément facultatif est ajouté après le libellé.
 */
export function texteMotifRefus(
  code: string,
  precision: string,
): { ok: true; motif: string } | { ok: false; erreur: string } {
  const choix = MOTIFS_REFUS.find((m) => m.code === code);
  if (!choix) return { ok: false, erreur: "Choisissez un motif de refus" };
  const libre = precision.trim();
  if (choix.code === AUTRE_MOTIF) {
    return libre ? { ok: true, motif: libre } : { ok: false, erreur: "Écrivez le motif du refus" };
  }
  return { ok: true, motif: libre ? `${choix.libelle} : ${libre}` : choix.libelle };
}
