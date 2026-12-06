// Journal des compteurs (décision D27), consultable par les administrateurs RH :
// qui a modifié quel compteur, quand, et la valeur avant / après. Chaque changement de période
// (CP N-2, N-1, N ; RTT N-2, N-1, N ; CET) donne une ligne. Le journal n'est jamais modifié :
// on ajoute seulement des lignes.
import { PERIODES, type Compteurs, type NomCompteur, type PeriodeCompteur } from "./compteurs";

export type OrigineChangement = "AJUSTEMENT_RH" | "VALIDATION" | "ANNULATION" | "SOLIDARITE";

export const LIBELLES_ORIGINE: Record<OrigineChangement, string> = {
  AJUSTEMENT_RH: "Ajustement RH",
  VALIDATION: "Absence validée",
  ANNULATION: "Absence annulée",
  SOLIDARITE: "Journée de solidarité",
};

export interface EntreeJournal {
  id: string;
  le: string; // date et heure ISO
  par: string; // id de la personne qui a fait l'action
  idCollaborateur: string;
  compteur: NomCompteur;
  periode: PeriodeCompteur | null; // null pour le CET
  avant: number;
  apres: number;
  origine: OrigineChangement;
  reference: string; // ex. « Congés payés du 2027-01-18 au 2027-01-20 »
}

/** Lignes du journal pour passer de `avant` à `apres` (seules les valeurs qui changent). */
export function changementsCompteurs(
  avant: Compteurs,
  apres: Compteurs,
  contexte: Omit<EntreeJournal, "id" | "compteur" | "periode" | "avant" | "apres">,
): EntreeJournal[] {
  const lignes: EntreeJournal[] = [];
  const ajouter = (
    compteur: NomCompteur,
    periode: PeriodeCompteur | null,
    a: number,
    b: number,
  ) => {
    if (Math.round(a * 100) === Math.round(b * 100)) return;
    lignes.push({
      ...contexte,
      id: `${contexte.le}-${contexte.idCollaborateur}-${compteur}-${periode ?? "cet"}`,
      compteur,
      periode,
      avant: a,
      apres: b,
    });
  };
  (["cp", "rtt"] as const).forEach((c) =>
    PERIODES.forEach((p) => ajouter(c, p, avant[c][p], apres[c][p])),
  );
  ajouter("cet", null, avant.cet, apres.cet);
  return lignes;
}

/** Filtre du journal (vide = tout), du plus récent au plus ancien. */
export function filtrerJournal(
  journal: EntreeJournal[],
  filtre: { idCollaborateur?: string | undefined; compteur?: NomCompteur | undefined },
) {
  return journal
    .filter(
      (e) =>
        (!filtre.idCollaborateur || e.idCollaborateur === filtre.idCollaborateur) &&
        (!filtre.compteur || e.compteur === filtre.compteur),
    )
    .sort((a, b) => b.le.localeCompare(a.le));
}
