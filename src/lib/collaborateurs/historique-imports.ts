// Historique des imports CSV, pour pouvoir supprimer facilement un import.
// Chaque import garde la liste des collaborateurs d'AVANT : supprimer le dernier import la rétablit.
// Seul le dernier import peut être supprimé (les suivants dépendent des précédents) ; on peut
// recommencer pour remonter l'historique import par import.
import type { Collaborateur } from "./types";

export interface ImportEnregistre {
  id: string;
  date: string; // date et heure ISO
  fichier: string;
  importes: number;
  rejetes: number;
  corrigees: number; // lignes corrigées à la main avant l'import
  avant: Collaborateur[]; // liste des collaborateurs juste avant cet import
}

export const TAILLE_MAX_HISTORIQUE = 10;

/** Ajoute un import en tête de l'historique (le plus récent d'abord), en gardant les 10 derniers. */
export function ajouterImport(historique: ImportEnregistre[], entree: ImportEnregistre) {
  return [entree, ...historique].slice(0, TAILLE_MAX_HISTORIQUE);
}

/** Supprime le dernier import : renvoie la liste à rétablir et l'historique restant. */
export function supprimerDernierImport(historique: ImportEnregistre[]) {
  const [dernier, ...reste] = historique;
  if (!dernier) return null;
  return { collaborateurs: dernier.avant, historique: reste, supprime: dernier };
}

/** Ce que la suppression du dernier import changerait, pour prévenir avant de confirmer. */
export function effetSuppression(dernier: ImportEnregistre, actuels: Collaborateur[]) {
  const avant = new Set(dernier.avant.map((c) => c.id));
  const apres = new Set(actuels.map((c) => c.id));
  return {
    retires: actuels.filter((c) => !avant.has(c.id)), // personnes qui disparaîtront
    retablis: dernier.avant.filter((c) => !apres.has(c.id)).length, // personnes qui reviendront
    total: dernier.avant.length, // nombre de collaborateurs après suppression
  };
}
