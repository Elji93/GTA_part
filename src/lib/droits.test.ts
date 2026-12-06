import { describe, expect, it } from "vitest";
import {
  creerOrganigramme,
  peutImporter,
  peutSaisirPour,
  peutTraiterDemande,
  peutVoirAbsence,
  peutVoirFiche,
  peutVoirSalaire,
  personnesVisibles,
  type Utilisateur,
} from "./droits";

// Extrait de l'organisation du CSV fourni : 1094 (direction) → 1043 et 1046 (managers) → leurs équipes.
const p = (id: string, idManager: string | null) => ({ id, idManager });
const francois = p("1094", null); // MANAGER sans manager (N+2 de Manon)
const alice = p("1043", "1094"); // MANAGER (N+1 de Manon)
const olivier = p("1046", "1094"); // autre MANAGER
const manon = p("1052", "1043"); // COLLABORATEUR, équipe de 1043
const claire = p("1055", "1043"); // collègue de la même équipe
const pierre = p("1047", "1046"); // équipe d'Olivier
const isabelle = p("1091", null); // RH_ADMIN
const tous = [francois, alice, olivier, manon, claire, pierre, isabelle];
const orga = creerOrganigramme(tous);

const collaboratrice: Utilisateur = { id: "1052", profil: "COLLABORATEUR" };
const manager: Utilisateur = { id: "1043", profil: "MANAGER" };
const autreManager: Utilisateur = { id: "1046", profil: "MANAGER" };
const direction: Utilisateur = { id: "1094", profil: "MANAGER" };
const rh: Utilisateur = { id: "1091", profil: "RH_ADMIN" };

describe("qui voit quelles fiches", () => {
  it("un COLLABORATEUR ne voit que sa fiche", () => {
    expect(personnesVisibles(collaboratrice, tous).map((x) => x.id)).toEqual(["1052"]);
  });

  it("un MANAGER voit sa fiche et son équipe, pas son propre manager", () => {
    expect(personnesVisibles(manager, tous).map((x) => x.id)).toEqual(["1043", "1052", "1055"]);
    expect(peutVoirFiche(manager, francois, orga)).toBe(false);
  });

  it("un MANAGER ne voit jamais l'équipe d'un autre manager", () => {
    expect(peutVoirFiche(manager, pierre, orga)).toBe(false);
    expect(peutVoirFiche(manager, olivier, orga)).toBe(false);
    expect(peutVoirFiche(autreManager, manon, orga)).toBe(false);
  });

  it("un MANAGER voit toute la hiérarchie sous lui (N+1, N+2…)", () => {
    expect(personnesVisibles(direction, tous).map((x) => x.id)).toEqual([
      "1094",
      "1043",
      "1046",
      "1052",
      "1055",
      "1047",
    ]);
  });

  it("le rôle MANAGER est nécessaire pour voir des personnes placées sous soi", () => {
    expect(peutVoirFiche({ id: "1043", profil: "COLLABORATEUR" }, manon, orga)).toBe(false);
  });

  it("un RH_ADMIN voit toute l'entreprise", () => {
    expect(personnesVisibles(rh, tous)).toHaveLength(tous.length);
  });

  it("s'arrête si le fichier contient une boucle de managers", () => {
    const boucle = creerOrganigramme([p("1", "2"), p("2", "1")]);
    expect(peutVoirFiche({ id: "3", profil: "MANAGER" }, p("1", "2"), boucle)).toBe(false);
  });

  it("le salaire n'est visible que par la personne et les RH_ADMIN (décision D4)", () => {
    expect(peutVoirSalaire(collaboratrice, manon)).toBe(true);
    expect(peutVoirSalaire(manager, manon)).toBe(false);
    expect(peutVoirSalaire(direction, manon)).toBe(false);
    expect(peutVoirSalaire(rh, manon)).toBe(true);
  });
});

describe("qui valide et qui saisit pour un autre", () => {
  it("le manager DIRECT valide ; le N+2 voit la demande mais ne la valide pas", () => {
    expect(peutTraiterDemande(manager, manon)).toBe(true);
    expect(peutTraiterDemande(direction, manon)).toBe(false);
    expect(peutTraiterDemande(direction, alice)).toBe(true);
    expect(peutTraiterDemande(autreManager, manon)).toBe(false);
  });

  it("un manager ne traite pas sa propre demande ; un administrateur valide tout, même les siennes (D24)", () => {
    expect(peutTraiterDemande(manager, alice)).toBe(false);
    expect(peutTraiterDemande(rh, isabelle)).toBe(true);
  });

  it("un RH_ADMIN traite les demandes des personnes sans manager", () => {
    expect(peutTraiterDemande(rh, francois)).toBe(true);
    expect(peutTraiterDemande(collaboratrice, manon)).toBe(false);
  });

  it("chacun saisit pour soi ; pour un autre, seul un RH_ADMIN (décision D15)", () => {
    expect(peutSaisirPour(collaboratrice, manon)).toBe(true);
    expect(peutSaisirPour(manager, alice)).toBe(true);
    expect(peutSaisirPour(collaboratrice, claire)).toBe(false);
    // Le manager direct valide les demandes de son équipe, mais ne pose pas d'absence à sa place.
    expect(peutTraiterDemande(manager, manon)).toBe(true);
    expect(peutSaisirPour(manager, manon)).toBe(false);
    expect(peutSaisirPour(direction, manon)).toBe(false);
    expect(peutSaisirPour(rh, pierre)).toBe(true);
    expect(peutSaisirPour(rh, manon)).toBe(true);
    expect(peutTraiterDemande(rh, manon)).toBe(true);
    expect(peutVoirAbsence(rh, manon, "EN_ATTENTE", orga)).toBe(true);
  });

  it("les brouillons restent privés ; le N+2 voit les demandes envoyées", () => {
    expect(peutVoirAbsence(manager, manon, "BROUILLON", orga)).toBe(false);
    expect(peutVoirAbsence(manager, manon, "EN_ATTENTE", orga)).toBe(true);
    expect(peutVoirAbsence(direction, manon, "VALIDEE", orga)).toBe(true);
    expect(peutVoirAbsence(autreManager, manon, "VALIDEE", orga)).toBe(false);
    expect(peutVoirAbsence(collaboratrice, claire, "VALIDEE", orga)).toBe(false);
  });

  it("seul un RH_ADMIN peut importer", () => {
    expect(peutImporter(rh)).toBe(true);
    expect(peutImporter(manager)).toBe(false);
  });
});
