// Lignes du planning (décision D32) : filtres (service, rôle, nom) et tri (service, nom ou rôle).
// Le filtre et le tri par rôle servent surtout aux administrateurs RH (ex. « tous les managers »).
import type { Collaborateur, ProfilAcces } from "../collaborateurs/types";
import { libelleService } from "../config";

export const TOUS = "tous";
export type TriPlanning = "service" | "nom" | "role";

export const LIBELLES_ROLE: Record<ProfilAcces, string> = {
  RH_ADMIN: "Administrateurs RH",
  MANAGER: "Managers",
  COLLABORATEUR: "Collaborateurs",
};

export const LIBELLE_ROLE_COURT: Record<ProfilAcces, string> = {
  RH_ADMIN: "RH",
  MANAGER: "Manager",
  COLLABORATEUR: "Collaborateur",
};

// Ordre d'affichage : du rôle le plus haut au plus courant.
const ORDRE_ROLE: Record<ProfilAcces, number> = { RH_ADMIN: 0, MANAGER: 1, COLLABORATEUR: 2 };

export interface FiltresPlanning {
  service: string; // code service, ou TOUS
  role: ProfilAcces | typeof TOUS;
  texte: string; // recherche sur le prénom et le nom
  tri: TriPlanning;
}

export function lignesDuPlanning<T extends Collaborateur>(personnes: T[], f: FiltresPlanning): T[] {
  const texte = f.texte.trim().toLowerCase();
  const parNom = (a: T, b: T) => a.nom.localeCompare(b.nom) || a.prenom.localeCompare(b.prenom);
  const parService = (a: T, b: T) =>
    libelleService(a.codeService).localeCompare(libelleService(b.codeService));
  const parRole = (a: T, b: T) => ORDRE_ROLE[a.profilAcces] - ORDRE_ROLE[b.profilAcces];
  const comparer =
    f.tri === "nom"
      ? parNom
      : f.tri === "role"
        ? (a: T, b: T) => parRole(a, b) || parService(a, b) || parNom(a, b)
        : (a: T, b: T) => parService(a, b) || parNom(a, b);
  return personnes
    .filter(
      (p) =>
        (f.service === TOUS || p.codeService === f.service) &&
        (f.role === TOUS || p.profilAcces === f.role) &&
        (!texte || `${p.prenom} ${p.nom}`.toLowerCase().includes(texte)),
    )
    .sort(comparer);
}
