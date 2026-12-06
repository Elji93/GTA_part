import { describe, expect, it } from "vitest";
import type { Collaborateur } from "../collaborateurs/types";
import { lignesDuPlanning, TOUS, type FiltresPlanning } from "./planning";

const p = (
  id: string,
  prenom: string,
  nom: string,
  codeService: string,
  profilAcces: Collaborateur["profilAcces"],
) => ({ id, prenom, nom, codeService, profilAcces }) as Collaborateur;

const personnes = [
  p("1", "Manon", "ROUSSEAU", "VENTES", "COLLABORATEUR"),
  p("2", "Alice", "GARCIA", "VENTES", "MANAGER"),
  p("3", "Isabelle", "LEFEVRE", "RH", "RH_ADMIN"),
  p("4", "Olivier", "BERTRAND", "IT", "MANAGER"),
  p("5", "Claire", "BONNET", "IT", "COLLABORATEUR"),
];
const base: FiltresPlanning = { service: TOUS, role: TOUS, texte: "", tri: "service" };
const ids = (l: Collaborateur[]) => l.map((x) => x.id);

describe("lignes du planning : filtre et tri par rôle (D32)", () => {
  it("filtre par rôle : tous les managers", () => {
    expect(ids(lignesDuPlanning(personnes, { ...base, role: "MANAGER" }))).toEqual(["4", "2"]);
    expect(ids(lignesDuPlanning(personnes, { ...base, role: "RH_ADMIN" }))).toEqual(["3"]);
  });

  it("trie par rôle (RH, puis managers, puis collaborateurs), puis par service et nom", () => {
    expect(ids(lignesDuPlanning(personnes, { ...base, tri: "role" }))).toEqual([
      "3",
      "4",
      "2",
      "5",
      "1",
    ]);
  });

  it("trie par nom, et combine les filtres avec le service et la recherche", () => {
    expect(ids(lignesDuPlanning(personnes, { ...base, tri: "nom" }))).toEqual([
      "4",
      "5",
      "2",
      "3",
      "1",
    ]);
    expect(
      ids(lignesDuPlanning(personnes, { ...base, service: "IT", role: "COLLABORATEUR" })),
    ).toEqual(["5"]);
    expect(ids(lignesDuPlanning(personnes, { ...base, texte: " gar " }))).toEqual(["2"]);
  });
});
