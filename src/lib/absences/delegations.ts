// Délégation des validations d'un manager pendant ses absences (décision D25). Deux mécanismes :
// - délégation MANUELLE : le manager (ou un administrateur) choisit un autre manager et une période ;
// - délégataire PAR DÉFAUT : choisi une fois ; il prend la main automatiquement chaque jour où le
//   manager a une absence validée (congés, maladie…, mais pas le télétravail : il travaille).
// Le délégataire traite les demandes de l'équipe DIRECTE du manager, comme lui. Il ne traite jamais
// sa propre demande. Le manager garde aussi ses droits pendant la délégation.
import type { Collaborateur } from "../collaborateurs/types";
import { estAdministrateur, estSonManager, peutTraiterDemande, type Utilisateur } from "../droits";
import { estDateValide } from "./calendrier";
import type { Absence } from "./demandes";
import { estAbsence } from "./types-absence";

type Personne = Pick<Collaborateur, "id" | "idManager" | "profilAcces">;

export interface Delegation {
  id: string;
  idManager: string; // celui qui confie ses validations
  idDelegataire: string; // celui qui les reçoit
  debut: string; // AAAA-MM-JJ, inclus
  fin: string; // AAAA-MM-JJ, inclus
  creePar: string;
  creeLe: string; // date et heure ISO
}

/** Délégation en vigueur un jour donné, manuelle ou automatique. */
export interface DelegationActive {
  idManager: string;
  idDelegataire: string;
  origine: "MANUELLE" | "AUTOMATIQUE";
  jusquAu: string | null; // fin de la délégation manuelle ; null pour l'automatique (jour par jour)
}

/** Peut-on recevoir des validations ? Un autre manager, ou un administrateur. */
export function peutRecevoirDelegation(personne: Personne) {
  return personne.profilAcces === "MANAGER" || personne.profilAcces === "RH_ADMIN";
}

/** Le manager lui-même, ou un administrateur, gère les délégations d'un manager. */
export function peutGererDelegation(utilisateur: Utilisateur, idManager: string) {
  return estAdministrateur(utilisateur) || utilisateur.id === idManager;
}

export function erreurDelegation(
  d: Pick<Delegation, "idManager" | "idDelegataire" | "debut" | "fin">,
  personnes: Map<string, Personne>,
): string | null {
  const manager = personnes.get(d.idManager);
  const delegataire = personnes.get(d.idDelegataire);
  if (!manager || manager.profilAcces !== "MANAGER")
    return "Seul un manager peut confier ses validations";
  if (!delegataire) return "Choisissez la personne qui validera à votre place";
  if (delegataire.id === manager.id) return "Choisissez une autre personne que vous-même";
  if (!peutRecevoirDelegation(delegataire))
    return "Les validations ne peuvent être confiées qu'à un autre manager ou à un RH";
  if (!estDateValide(d.debut) || !estDateValide(d.fin)) return "Dates invalides";
  if (d.fin < d.debut) return "La date de fin doit être après la date de début";
  return null;
}

/** Absence validée (hors télétravail) qui couvre ce jour : le manager est absent. */
function estAbsentCeJour(idManager: string, absences: Absence[], jour: string) {
  return absences.some(
    (a) =>
      a.idCollaborateur === idManager &&
      a.statut === "VALIDEE" &&
      estAbsence(a.type) &&
      a.dateDebut <= jour &&
      jour <= a.dateFin,
  );
}

export function delegationsActives(
  manuelles: Delegation[],
  parDefaut: Record<string, string>, // idManager → idDelegataire
  absences: Absence[],
  jour: string,
): DelegationActive[] {
  const actives: DelegationActive[] = manuelles
    .filter((d) => d.debut <= jour && jour <= d.fin)
    .map((d) => ({
      idManager: d.idManager,
      idDelegataire: d.idDelegataire,
      origine: "MANUELLE",
      jusquAu: d.fin,
    }));
  Object.entries(parDefaut).forEach(([idManager, idDelegataire]) => {
    if (
      idDelegataire &&
      estAbsentCeJour(idManager, absences, jour) &&
      !actives.some((a) => a.idManager === idManager && a.idDelegataire === idDelegataire)
    )
      actives.push({ idManager, idDelegataire, origine: "AUTOMATIQUE", jusquAu: null });
  });
  return actives;
}

/**
 * Peut-il traiter cette demande ? Règles normales (droits.ts), ou délégation en vigueur :
 * le demandeur est dans l'équipe directe d'un manager qui a délégué à cet utilisateur.
 */
export function peutTraiterAvecDelegation(
  utilisateur: Utilisateur,
  demandeur: Pick<Collaborateur, "id" | "idManager">,
  actives: DelegationActive[],
) {
  if (peutTraiterDemande(utilisateur, demandeur)) return true;
  if (utilisateur.id === demandeur.id) return false;
  return actives.some(
    (d) =>
      d.idDelegataire === utilisateur.id &&
      estSonManager({ id: d.idManager, profil: "MANAGER" }, demandeur),
  );
}

/** Délégation qui donne ce droit (pour l'afficher : « par délégation de … »), ou null. */
export function delegationUtilisee(
  utilisateur: Utilisateur,
  demandeur: Pick<Collaborateur, "id" | "idManager">,
  actives: DelegationActive[],
) {
  if (peutTraiterDemande(utilisateur, demandeur)) return null;
  return (
    actives.find(
      (d) => d.idDelegataire === utilisateur.id && d.idManager === demandeur.idManager,
    ) ?? null
  );
}
