import { describe, expect, it } from "vitest";
import {
  ajouterImport,
  effetSuppression,
  supprimerDernierImport,
  TAILLE_MAX_HISTORIQUE,
  type ImportEnregistre,
} from "./historique-imports";
import type { Collaborateur } from "./types";

const personne = (id: string) => ({ id, nom: `NOM${id}` }) as Collaborateur;
const entree = (id: string, avant: Collaborateur[]): ImportEnregistre => ({
  id,
  date: "2026-12-02T10:00:00Z",
  fichier: `${id}.csv`,
  importes: 0,
  rejetes: 0,
  corrigees: 0,
  avant,
});

describe("historique des imports", () => {
  const vide: Collaborateur[] = [];
  const premierImport = [personne("1"), personne("2")];
  const secondImport = [personne("1"), personne("3")];
  const historique = ajouterImport(
    ajouterImport([], entree("I1", vide)),
    entree("I2", premierImport),
  );

  it("garde le plus récent en premier", () => {
    expect(historique.map((h) => h.id)).toEqual(["I2", "I1"]);
  });

  it("supprimer le dernier import rétablit la liste d'avant", () => {
    const r = supprimerDernierImport(historique)!;
    expect(r.supprime.id).toBe("I2");
    expect(r.collaborateurs.map((c) => c.id)).toEqual(["1", "2"]);
    expect(r.historique.map((h) => h.id)).toEqual(["I1"]);
  });

  it("permet de remonter jusqu'à une liste vide", () => {
    const r1 = supprimerDernierImport(historique)!;
    const r2 = supprimerDernierImport(r1.historique)!;
    expect(r2.collaborateurs).toEqual([]);
    expect(supprimerDernierImport(r2.historique)).toBeNull();
  });

  it("annonce qui disparaîtra et qui reviendra", () => {
    const effet = effetSuppression(historique[0]!, secondImport);
    expect(effet.retires.map((c) => c.id)).toEqual(["3"]);
    expect(effet.retablis).toBe(1); // la personne 2
    expect(effet.total).toBe(2);
  });

  it("ne garde que les derniers imports", () => {
    let h: ImportEnregistre[] = [];
    for (let i = 0; i < TAILLE_MAX_HISTORIQUE + 3; i++) h = ajouterImport(h, entree(`I${i}`, vide));
    expect(h).toHaveLength(TAILLE_MAX_HISTORIQUE);
    expect(h[0]?.id).toBe(`I${TAILLE_MAX_HISTORIQUE + 2}`);
  });
});
