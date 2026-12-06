import { describe, expect, it } from "vitest";
import type { Absence } from "../absences/demandes";
import {
  aSupprimer,
  entreeHistorique,
  envoyerFeuille,
  feuillesATraiter,
  finConservation,
  modifierBrouillon,
  modifierEtValider,
  nouvelleFeuille,
  refuserFeuille,
  validerFeuille,
  type FeuilleTemps,
} from "./feuilles";
import {
  codesParDefaut,
  compteurDuType,
  contingentAnnuel,
  csvVariables,
  erreurCodes,
  variablesDuMois,
} from "./paie";

const d = { par: "1043", le: "2027-01-25T09:00:00Z" };
const heures = (h: number[]) =>
  Object.fromEntries(h.map((v, i) => [`2027-01-${String(18 + i).padStart(2, "0")}`, v]));
const ok = <T>(r: { ok: true; valeur: T } | { ok: false; erreur: string }) => {
  if (!r.ok) throw new Error(r.erreur);
  return r.valeur;
};

describe("circulation d'une feuille de temps", () => {
  const f = nouvelleFeuille("1052", "2027-01-20", heures([8, 8, 8, 8, 8, 0, 0]));

  it("rattache la feuille à la semaine du lundi, et refuse une saisie qui n'est pas au quart d'heure", () => {
    expect(f).toMatchObject({ id: "F-1052-2027-01-18", lundi: "2027-01-18", statut: "BROUILLON" });
    expect(modifierBrouillon(f, { "2027-01-18": 7.1 }, "").ok).toBe(false);
    expect(envoyerFeuille(f, "2027-01-10").ok).toBe(false); // semaine pas commencée
  });

  it("envoi, puis validation ; une feuille validée n'est plus modifiable par le collaborateur", () => {
    const envoyee = ok(envoyerFeuille(f, "2027-01-24"));
    expect(envoyee.statut).toBe("EN_ATTENTE");
    const validee = ok(validerFeuille(envoyee, d));
    expect(validee).toMatchObject({ statut: "VALIDEE", decidePar: "1043" });
    expect(modifierBrouillon(validee, {}, "").ok).toBe(false);
  });

  it("refus avec motif obligatoire ; la feuille refusée se corrige et se renvoie", () => {
    const envoyee = ok(envoyerFeuille(f, "2027-01-24"));
    expect(refuserFeuille(envoyee, { ...d, motif: " " }).ok).toBe(false);
    const refusee = ok(refuserFeuille(envoyee, { ...d, motif: "Mardi : 7 h, pas 8 h" }));
    const corrigee = ok(modifierBrouillon(refusee, { "2027-01-19": 7 }, ""));
    expect(ok(envoyerFeuille(corrigee, "2027-01-24")).statut).toBe("EN_ATTENTE");
  });

  it("modification par le manager avec motif, tracée avec les heures avant et après", () => {
    const envoyee = ok(envoyerFeuille(f, "2027-01-24"));
    const modifiee = ok(
      modifierEtValider(envoyee, { "2027-01-22": 6 }, { ...d, motif: "Départ à 15 h vendredi" }),
    );
    expect(modifiee).toMatchObject({ statut: "VALIDEE", modifieeParManager: true });
    const h = entreeHistorique("MODIFICATION", envoyee, modifiee, "1043", d.le);
    expect(h.avant?.["2027-01-22"]).toBe(8);
    expect(h.apres["2027-01-22"]).toBe(6);
    expect(h.motif).toBe("Départ à 15 h vendredi");
  });

  it("historique gardé 3 ans, puis signalé « à supprimer »", () => {
    const envoyee = ok(envoyerFeuille(f, "2027-01-24"));
    const h = entreeHistorique("ENVOI", f, envoyee, "1052", "2027-01-24T08:00:00Z");
    expect(finConservation(h.le)).toBe("2030-01-24");
    expect(aSupprimer(h, "2030-01-24")).toBe(false);
    expect(aSupprimer(h, "2030-01-25")).toBe(true);
  });

  it("liste les feuilles à traiter selon la règle de droit fournie", () => {
    const envoyee = ok(envoyerFeuille(f, "2027-01-24"));
    const personnes = new Map([["1052", { id: "1052", idManager: "1043" }]]);
    expect(feuillesATraiter([envoyee, f], personnes, (p) => p.idManager === "1043")).toHaveLength(
      1,
    );
    expect(feuillesATraiter([envoyee], personnes, () => false)).toHaveLength(0);
  });
});

describe("remontée vers la Paie (rubriques)", () => {
  const validee = (h: number[], id = "1052", lundi = "2027-01-18"): FeuilleTemps => ({
    ...nouvelleFeuille(id, lundi, heures(h)),
    statut: "VALIDEE",
  });
  const absence = (type: Absence["type"], dateDebut: string, dateFin: string): Absence => ({
    id: type,
    idCollaborateur: "1052",
    type,
    dateDebut,
    momentDebut: "MATIN",
    dateFin,
    momentFin: "SOIR",
    commentaire: "",
    statut: "VALIDEE",
    duree: 0,
    motif: null,
    decidePar: null,
    decideLe: null,
  });

  it("associe chaque type d'absence à un compteur de paie", () => {
    expect(compteurDuType("CP")).toBe("CP");
    expect(compteurDuType("CONGE_CET")).toBe("CET");
    expect(compteurDuType("MALADIE")).toBe("ABSENCE_IJSS");
    expect(compteurDuType("ABSENCE_NON_REMUNEREE")).toBe("ABSENCE_NON_REMUNEREE");
    expect(compteurDuType("CONGE_PARENTAL")).toBe("ABSENCE_ALLOCATION");
    expect(compteurDuType("MARIAGE_PACS")).toBe("ABSENCE_REMUNEREE");
  });

  it("refuse un code vide ou utilisé deux fois", () => {
    expect(erreurCodes(codesParDefaut())).toBeNull();
    expect(erreurCodes({ ...codesParDefaut(), HS50: "HS25" })).toMatch(/deux fois/);
    expect(erreurCodes({ ...codesParDefaut(), CP: " " })).toMatch(/manquant/);
  });

  it("fait remonter les tranches d'heures sup et les absences du mois, avec les codes choisis", () => {
    const codes = { ...codesParDefaut(), HS25: "1100" };
    const lignes = variablesDuMois(
      "2027-01",
      [{ id: "1052", tauxTempsTravail: 100 }],
      [
        absence("CP", "2027-01-25", "2027-01-26"),
        absence("ABSENCE_NON_REMUNEREE", "2027-01-29", "2027-02-02"),
      ],
      [
        validee([10, 10, 10, 10, 6, 0, 0]),
        { ...validee([12, 12, 12, 12, 0, 0, 0], "1052", "2027-01-11"), statut: "EN_ATTENTE" },
      ],
      codes,
      [],
    );
    expect(lignes.map((l) => [l.code, l.quantite])).toEqual([
      ["1100", 8],
      ["HS50", 3],
      ["ABS-CP", 2],
      ["ABS-NR", 1], // 29/01 seulement : le reste est en février
    ]);
    expect(csvVariables("2027-01", lignes).split("\n")[1]).toBe(
      "2027-01;1052;1100;Heures supplémentaires majorées à 25 %;8;heures",
    );
  });

  it("suit le contingent annuel de 220 h", () => {
    const c = contingentAnnuel(2027, "1052", 100, [], [validee([10, 10, 10, 10, 6, 0, 0])], []);
    expect(c).toMatchObject({ total: 11, depassement: 0 });
    expect(c.part).toBeCloseTo(0.05, 2);
  });
});
