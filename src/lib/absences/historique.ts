// Historique des absences d'un collaborateur sur les 12 derniers mois (CDC §5.3).
// Fenêtre : du même jour un an plus tôt jusqu'à aujourd'hui (inclus). Une absence compte si elle
// touche cette fenêtre. Les brouillons ne font pas partie de l'historique (rien n'a été demandé).
// Les droits de lecture sont appliqués avant (peutVoirAbsence) : la liste reçue est déjà filtrée.
import type { Absence } from "./demandes";

/** Début de la fenêtre : même jour un an plus tôt (29 février → 28 février). */
export function debutHistorique(aujourdhui: string) {
  const annee = Number(aujourdhui.slice(0, 4)) - 1;
  const md = aujourdhui.slice(5) === "02-29" ? "02-28" : aujourdhui.slice(5);
  return `${annee}-${md}`;
}

export function historique12Mois(absences: Absence[], idCollaborateur: string, aujourdhui: string) {
  const debut = debutHistorique(aujourdhui);
  return absences
    .filter(
      (a) =>
        a.idCollaborateur === idCollaborateur &&
        a.statut !== "BROUILLON" &&
        a.dateFin >= debut &&
        a.dateDebut <= aujourdhui,
    )
    .sort((a, b) => b.dateDebut.localeCompare(a.dateDebut) || a.id.localeCompare(b.id));
}
