import type { CSSProperties } from "react";
import type { StatutAbsence } from "@/lib/absences/demandes";

/**
 * Style d'une absence selon son statut : plein (validée), hachuré (en attente), pointillé (brouillon).
 * Le télétravail a un style à part : teinte claire avec contour.
 */
export function styleStatut(
  couleur: string,
  statut: StatutAbsence,
  travail = false,
): CSSProperties {
  // Télétravail (jour travaillé) : teinte claire et contour, pour ne pas ressembler à une absence.
  if (travail) {
    const contour = {
      outline: `2px ${statut === "BROUILLON" ? "dashed" : "solid"} ${couleur}`,
      outlineOffset: "-2px",
    };
    if (statut === "EN_ATTENTE") {
      return {
        background: `repeating-linear-gradient(135deg, ${couleur}40 0 4px, transparent 4px 8px)`,
        ...contour,
      };
    }
    return { background: `${couleur}${statut === "VALIDEE" ? "33" : "14"}`, ...contour };
  }
  if (statut === "VALIDEE") return { background: couleur };
  if (statut === "EN_ATTENTE") {
    return {
      background: `repeating-linear-gradient(135deg, ${couleur} 0 4px, ${couleur}80 4px 8px)`,
    };
  }
  return { background: `${couleur}26`, outline: `2px dashed ${couleur}`, outlineOffset: "-2px" };
}
