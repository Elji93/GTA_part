import { describe, expect, it } from "vitest";
import type { Collaborateur } from "../collaborateurs/types";
import { alertesContingent, bilanHeures } from "./bilan-heures";
import { nouvelleFeuille, type FeuilleTemps } from "./feuilles";

const p = (id: string, codeService: string, taux = 100) =>
  ({ id, prenom: "P", nom: id, codeService, tauxTempsTravail: taux }) as Collaborateur;
const semaine = (
  lundi: string,
  h: number[],
  id: string,
  statut: FeuilleTemps["statut"] = "VALIDEE",
): FeuilleTemps => {
  const f = nouvelleFeuille(id, lundi, {});
  return {
    ...f,
    heures: Object.fromEntries(Object.keys(f.heures).map((d, i) => [d, h[i] ?? 0])),
    statut,
  };
};

describe("heures supplémentaires dans le tableau de bord RH (D36)", () => {
  const personnes = [p("1", "IT"), p("2", "VENTES"), p("3", "VENTES", 80)];
  const feuilles = [
    semaine("2027-01-18", [10, 10, 10, 10, 6], "1"), // 8 h à 25 %, 3 h à 50 %
    semaine("2027-01-18", [8, 8, 8, 8, 8], "2"), // 5 h à 25 %
    semaine("2027-01-18", [7, 7, 7, 7, 2], "3"), // temps partiel : 2 h à 10 %
    semaine("2027-01-25", [12, 12, 12, 12, 0], "2", "EN_ATTENTE"),
  ];

  it("additionne les tranches sur la période, par service et par personne", () => {
    const b = bilanHeures(personnes, [], feuilles, "2027-01-01", "2027-01-31", []);
    expect(b).toMatchObject({
      hs25: 13,
      hs50: 3,
      hc10: 2,
      total: 18,
      personnesConcernees: 3,
      enAttente: 1,
    });
    expect(b.parService).toEqual([
      { service: "IT", total: 11 },
      { service: "VENTES", total: 7 },
    ]);
    expect(b.parPersonne[0]!.personne.id).toBe("1");
  });

  it("signale les personnes à 80 % ou plus du contingent de 220 h", () => {
    const lourdes = Array.from({ length: 16 }, (_, i) => {
      const lundi = new Date(Date.UTC(2027, 0, 4 + 7 * i)).toISOString().slice(0, 10);
      return semaine(lundi, [12, 12, 12, 12, 0], "1"); // 13 h sup par semaine
    });
    const a = alertesContingent(2027, personnes, [], lourdes, []);
    expect(a).toHaveLength(1);
    expect(a[0]).toMatchObject({ total: 208, depassement: 0 });
  });
});
