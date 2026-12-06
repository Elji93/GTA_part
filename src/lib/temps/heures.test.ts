import { describe, expect, it } from "vitest";
import type { Absence } from "../absences/demandes";
import { calculerSemaine, erreurHeures, JOUR_FERIE } from "./heures";

const lundi = "2027-01-18";
const semaine = (h: number[]) =>
  Object.fromEntries(h.map((v, i) => [`2027-01-${String(18 + i).padStart(2, "0")}`, v]));
const cp = (date: string): Absence => ({
  id: "cp",
  idCollaborateur: "1052",
  type: "CP",
  dateDebut: date,
  momentDebut: "MATIN",
  dateFin: date,
  momentFin: "SOIR",
  commentaire: "",
  statut: "VALIDEE",
  duree: 1,
  motif: null,
  decidePar: null,
  decideLe: null,
});

describe("feuille de temps : heures supplémentaires et complémentaires (D34)", () => {
  it("temps plein : 8 premières heures à 25 %, au-delà à 50 %", () => {
    const r = calculerSemaine(lundi, semaine([10, 10, 10, 10, 6, 0, 0]), [], 100, []);
    expect(r).toMatchObject({ travaille: 46, effectif: 46, hs25: 8, hs50: 3 });
  });

  it("un CP ne compte pas comme travail effectif, sauf si les RH l'assimilent", () => {
    const h = semaine([9, 9, 0, 9, 9, 0, 0]);
    expect(calculerSemaine(lundi, h, [cp("2027-01-20")], 100, []).hs25).toBe(1);
    expect(calculerSemaine(lundi, h, [cp("2027-01-20")], 100, ["CP"])).toMatchObject({
      assimile: 7,
      hs25: 8,
    });
  });

  it("temps partiel 80 % (28 h) : 10 % jusqu'à 2,8 h, puis 25 %, avec alerte", () => {
    const r = calculerSemaine(lundi, semaine([7, 7, 7, 7, 4, 0, 0]), [], 80, []);
    expect(r).toMatchObject({ contractuel: 28, hc10: 2.8, hc25: 1.2, hs25: 0 });
    expect(r.alertes.length).toBeGreaterThan(0);
  });

  it("alerte au-delà de 10 h par jour ; saisie au quart d'heure", () => {
    expect(calculerSemaine(lundi, semaine([11, 7, 7, 7, 7, 0, 0]), [], 100, []).alertes[0]).toMatch(
      /10 h/,
    );
    expect(erreurHeures(7.25)).toBeNull();
    expect(erreurHeures(7.1)).toMatch(/quart/);
    expect(JOUR_FERIE).toBe("JOUR_FERIE");
  });
});
