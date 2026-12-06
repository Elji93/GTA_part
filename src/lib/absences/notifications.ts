// Notifications de la GTA dans l'application (décision D26) :
// - pour le DEMANDEUR : sa demande a été validée, refusée ou annulée par quelqu'un d'autre ;
// - pour le VALIDEUR : une demande attend sa décision (y compris par délégation).
// Les notifications se déduisent des données ; seule la liste des notifications déjà lues est
// gardée, par utilisateur (clé = id de l'absence + statut : une nouvelle décision renotifie).
import type { Collaborateur } from "../collaborateurs/types";
import type { Absence } from "./demandes";
import { VALIDATION_AUTOMATIQUE } from "./demandes";
import { infoAbsence } from "./types-absence";
import type { FeuilleTemps } from "../temps/feuilles";

export type GenreNotification = "VALIDEE" | "REFUSEE" | "ANNULEE" | "A_TRAITER";

export interface Notification {
  cle: string;
  genre: GenreNotification;
  absence?: Absence;
  titre: string;
  detail: string;
  date: string | null; // date de la décision (ISO), pour trier
}

export const cleNotification = (a: Absence) => `${a.id}:${a.statut}`;

const periode = (a: Absence) =>
  a.dateDebut === a.dateFin ? `le ${a.dateDebut}` : `du ${a.dateDebut} au ${a.dateFin}`;

/**
 * Notifications non lues de cet utilisateur, les plus récentes d'abord.
 * `aTraiter` : demandes qu'il peut traiter (demandesATraiter, avec les délégations).
 */
export function notificationsDe(
  idUtilisateur: string,
  absences: Absence[],
  aTraiter: Absence[],
  collaborateurs: Map<string, Pick<Collaborateur, "prenom" | "nom">>,
  lues: ReadonlySet<string>,
): Notification[] {
  const nom = (id: string | null) => {
    const c = id ? collaborateurs.get(id) : undefined;
    return c ? `${c.prenom} ${c.nom}` : "un administrateur";
  };
  const decisions: Notification[] = absences
    .filter(
      (a) =>
        a.idCollaborateur === idUtilisateur &&
        (a.statut === "VALIDEE" || a.statut === "REFUSEE" || a.statut === "ANNULEE") &&
        a.decidePar !== null &&
        a.decidePar !== idUtilisateur &&
        a.decidePar !== VALIDATION_AUTOMATIQUE,
    )
    .map((a) => {
      const libelle = infoAbsence(a.type).libelle;
      const verbe = { VALIDEE: "validée", REFUSEE: "refusée", ANNULEE: "annulée" }[
        a.statut as "VALIDEE" | "REFUSEE" | "ANNULEE"
      ];
      return {
        cle: cleNotification(a),
        genre: a.statut as GenreNotification,
        absence: a,
        titre: `Demande ${verbe} : ${libelle}`,
        detail: `${periode(a)}, par ${nom(a.decidePar)}${a.motif ? ` · motif : ${a.motif}` : ""}`,
        date: a.decideLe,
      };
    });
  const demandes: Notification[] = aTraiter.map((a) => ({
    cle: cleNotification(a),
    genre: "A_TRAITER" as const,
    absence: a,
    titre: `À valider : ${infoAbsence(a.type).libelle}`,
    detail: `${nom(a.idCollaborateur)}, ${periode(a)} (${String(a.duree).replace(".", ",")} j)`,
    date: null,
  }));
  return [...demandes, ...decisions]
    .filter((n) => !lues.has(n.cle))
    .sort((x, y) => (y.date ?? "9999").localeCompare(x.date ?? "9999"));
}

/** Notifications des feuilles de temps (D34) : décision du manager, ou feuille à valider. */
export function notificationsFeuilles(
  idUtilisateur: string,
  feuilles: FeuilleTemps[],
  aTraiter: FeuilleTemps[],
  collaborateurs: Map<string, Pick<Collaborateur, "prenom" | "nom">>,
  lues: ReadonlySet<string>,
): Notification[] {
  const nom = (id: string | null) => {
    const c = id ? collaborateurs.get(id) : undefined;
    return c ? `${c.prenom} ${c.nom}` : "un administrateur";
  };
  const decisions: Notification[] = feuilles
    .filter(
      (f) =>
        f.idCollaborateur === idUtilisateur &&
        (f.statut === "VALIDEE" || f.statut === "REFUSEE") &&
        f.decidePar !== null &&
        f.decidePar !== idUtilisateur,
    )
    .map((f) => ({
      cle: `${f.id}:${f.statut}:${f.decideLe ?? ""}`,
      genre: f.statut as "VALIDEE" | "REFUSEE",
      titre: `Heures ${f.statut === "VALIDEE" ? (f.modifieeParManager ? "modifiées et validées" : "validées") : "refusées"} : semaine du ${f.lundi}`,
      detail: `par ${nom(f.decidePar)}${f.motif ? ` · motif : ${f.motif}` : ""}`,
      date: f.decideLe,
    }));
  const demandes: Notification[] = aTraiter.map((f) => ({
    cle: `${f.id}:EN_ATTENTE`,
    genre: "A_TRAITER" as const,
    titre: "Heures à valider",
    detail: `${nom(f.idCollaborateur)}, semaine du ${f.lundi}`,
    date: null,
  }));
  return [...demandes, ...decisions].filter((n) => !lues.has(n.cle));
}
