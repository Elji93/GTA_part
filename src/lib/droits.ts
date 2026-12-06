// Qui a le droit de faire quoi (cahier des charges, §5.1, précisé par l'équipe le 02/12/2026).
// Ces règles servent à l'affichage ET doivent être appliquées par le serveur et la base :
// masquer un bouton ne protège rien.
//
// - RH_ADMIN : voit toute l'entreprise (les RH du fichier n'encadrent personne).
// - MANAGER : voit sa fiche et TOUTES les personnes placées sous lui dans l'organigramme
//   (son équipe, l'équipe de ses managers, etc.), jamais l'équipe d'un autre manager.
// - COLLABORATEUR : voit uniquement sa fiche.
// - Valider ou refuser : le manager DIRECT (N+1), son délégataire pendant une délégation (delegations.ts),
//   ou un RH_ADMIN. Le RH_ADMIN, rôle le plus haut, valide TOUT, y compris ses propres demandes
//   (décision D24) ; un manager ne traite jamais sa propre demande.
// - Saisir une absence pour quelqu'un d'autre : UNIQUEMENT un RH_ADMIN (décision D15).
//   Un manager valide les demandes de son équipe mais ne pose pas d'absence à sa place.
import type { Collaborateur, ProfilAcces } from "./collaborateurs/types";

/** La personne connectée : identité et rôle lus par le serveur, jamais fournis par le navigateur. */
export interface Utilisateur {
  id: string;
  profil: ProfilAcces;
}

/** RH_ADMIN (rôle le plus haut, les 3 rôles du CDC) : voit toute l'entreprise et administre les absences. */
export function estAdministrateur(utilisateur: Utilisateur) {
  return utilisateur.profil === "RH_ADMIN";
}

type Personne = Pick<Collaborateur, "id" | "idManager">;

/** Organigramme : pour chaque id_collaborateur, l'id de son manager direct (ou null). */
export type Organigramme = Map<string, string | null>;

export function creerOrganigramme(personnes: Personne[]): Organigramme {
  return new Map(personnes.map((p) => [p.id, p.idManager]));
}

/** Manager direct (N+1) de la personne, avec le rôle MANAGER. */
export function estSonManager(utilisateur: Utilisateur, personne: Personne) {
  return (
    utilisateur.profil === "MANAGER" &&
    personne.idManager === utilisateur.id &&
    personne.id !== utilisateur.id
  );
}

/**
 * La personne est-elle placée sous ce manager, à n'importe quel niveau (N+1, N+2…) ?
 * On remonte la chaîne des managers ; une boucle éventuelle dans le fichier est arrêtée.
 */
export function estSousSaResponsabilite(
  utilisateur: Utilisateur,
  personne: Personne,
  organigramme: Organigramme,
) {
  if (utilisateur.profil !== "MANAGER" || personne.id === utilisateur.id) return false;
  const vus = new Set<string>([personne.id]);
  let chef = personne.idManager;
  while (chef && !vus.has(chef)) {
    if (chef === utilisateur.id) return true;
    vus.add(chef);
    chef = organigramme.get(chef) ?? null;
  }
  return false;
}

/** Fiche et absences : RH_ADMIN tout ; MANAGER sa fiche et sa hiérarchie ; COLLABORATEUR sa fiche. */
export function peutVoirFiche(
  utilisateur: Utilisateur,
  personne: Personne,
  organigramme: Organigramme,
) {
  return (
    estAdministrateur(utilisateur) ||
    utilisateur.id === personne.id ||
    estSousSaResponsabilite(utilisateur, personne, organigramme)
  );
}

/** Décision D4 : le salaire n'est visible que par la personne concernée et les RH_ADMIN. */
export function peutVoirSalaire(utilisateur: Utilisateur, personne: Personne) {
  return estAdministrateur(utilisateur) || utilisateur.id === personne.id;
}

/**
 * Valider, refuser ou annuler une demande validée : le manager DIRECT, ou un administrateur
 * (RH_ADMIN), qui peut tout valider, y compris ses propres demandes (décision D24).
 * Un manager ne traite jamais sa propre demande. Délégations : voir delegations.ts.
 */
export function peutTraiterDemande(utilisateur: Utilisateur, demandeur: Personne) {
  if (estAdministrateur(utilisateur)) return true;
  if (utilisateur.id === demandeur.id) return false;
  return estSonManager(utilisateur, demandeur);
}

/**
 * Saisir une absence : chacun pour lui-même ; pour quelqu'un d'autre, seulement un RH_ADMIN
 * (décision D15), dont la saisie vaut validation. Le manager, lui, valide les demandes.
 */
export function peutSaisirPour(utilisateur: Utilisateur, personne: Personne) {
  return utilisateur.id === personne.id || estAdministrateur(utilisateur);
}

/** Absences : comme la fiche, mais les brouillons restent privés (seul leur auteur et les RH les voient). */
export function peutVoirAbsence(
  utilisateur: Utilisateur,
  demandeur: Personne,
  statut: string,
  organigramme: Organigramme,
) {
  if (utilisateur.id === demandeur.id || estAdministrateur(utilisateur)) return true;
  return estSousSaResponsabilite(utilisateur, demandeur, organigramme) && statut !== "BROUILLON";
}

/** Les personnes que cet utilisateur peut voir, dans l'ordre de la liste fournie. */
export function personnesVisibles<T extends Personne>(
  utilisateur: Utilisateur,
  personnes: T[],
): T[] {
  const organigramme = creerOrganigramme(personnes);
  return personnes.filter((p) => peutVoirFiche(utilisateur, p, organigramme));
}

export function peutImporter(utilisateur: Utilisateur) {
  return estAdministrateur(utilisateur);
}
