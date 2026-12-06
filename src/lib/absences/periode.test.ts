import { describe, expect, it } from "vitest";
import { aujourdhuiParis, dimancheDePaques, joursFeries, lundiDeLaSemaine } from "./calendrier";
import {
  couvreDemiJournee,
  dureeAbsence,
  dureeDansLeMois,
  erreurPeriode,
  seChevauchent,
  type Periode,
} from "./periode";

/** Période en journées entières par défaut. */
const p = (
  dateDebut: string,
  dateFin: string,
  momentDebut: Periode["momentDebut"] = "MATIN",
  momentFin: Periode["momentFin"] = "SOIR",
): Periode => ({
  dateDebut,
  dateFin,
  momentDebut,
  momentFin,
});

describe("jours fériés", () => {
  it("donne les 11 jours fériés de 2026", () => {
    expect(joursFeries(2026)).toEqual([
      "2026-01-01",
      "2026-04-06",
      "2026-05-01",
      "2026-05-08",
      "2026-05-14",
      "2026-05-25",
      "2026-07-14",
      "2026-08-15",
      "2026-11-01",
      "2026-11-11",
      "2026-12-25",
    ]);
  });

  it("calcule les fêtes mobiles de 2027 à partir de Pâques (28 mars)", () => {
    expect(dimancheDePaques(2027)).toBe("2027-03-28");
    expect(joursFeries(2027)).toEqual(
      expect.arrayContaining(["2027-03-29", "2027-05-06", "2027-05-17"]),
    );
    expect(joursFeries(2027)).toHaveLength(11);
  });
});

describe("durée d'une absence en jours ouvrés", () => {
  it.each([
    ["lundi au mercredi", p("2027-01-18", "2027-01-20"), 3],
    ["semaine complète du lundi au vendredi", p("2026-11-23", "2026-11-27"), 5],
    ["du vendredi au lundi : week-end exclu", p("2027-01-22", "2027-01-25"), 2],
    ["11 novembre exclu", p("2026-11-09", "2026-11-13"), 4],
    ["changement d'année avec le 1er janvier férié", p("2026-12-31", "2027-01-04"), 2],
    ["lundi de Pâques 2027 exclu", p("2027-03-26", "2027-03-30"), 2],
    ["départ l'après-midi", p("2027-01-18", "2027-01-20", "APRES_MIDI"), 2.5],
    [
      "départ l'après-midi, retour l'après-midi",
      p("2027-01-18", "2027-01-20", "APRES_MIDI", "MIDI"),
      2,
    ],
    ["un matin", p("2027-01-18", "2027-01-18", "MATIN", "MIDI"), 0.5],
    ["un après-midi", p("2027-01-18", "2027-01-18", "APRES_MIDI", "SOIR"), 0.5],
    ["un week-end seul", p("2027-01-16", "2027-01-17"), 0],
    ["samedi après-midi au lundi soir", p("2027-01-16", "2027-01-18", "APRES_MIDI"), 1],
    ["fin de mois à cheval", p("2027-01-29", "2027-02-02"), 3],
  ])("%s", (_libelle, periode, attendu) => {
    expect(dureeAbsence(periode)).toBe(attendu);
  });

  it("refuse une fin avant le début, une date impossible ou un après-midi qui finit à midi", () => {
    expect(erreurPeriode(p("2027-01-20", "2027-01-18"))).not.toBeNull();
    expect(erreurPeriode(p("2027-02-30", "2027-03-01"))).not.toBeNull();
    expect(erreurPeriode(p("2027-01-18", "2027-01-18", "APRES_MIDI", "MIDI"))).not.toBeNull();
    expect(dureeAbsence(p("2027-01-20", "2027-01-18"))).toBe(0);
    expect(erreurPeriode(p("2027-01-18", "2027-01-20"))).toBeNull();
  });

  it("compte uniquement la partie comprise dans le mois", () => {
    expect(dureeDansLeMois(p("2027-01-29", "2027-02-02"), 2027, 1)).toBe(1);
    expect(dureeDansLeMois(p("2027-01-29", "2027-02-02"), 2027, 2)).toBe(2);
    expect(dureeDansLeMois(p("2026-12-31", "2027-01-04"), 2026, 12)).toBe(1);
    expect(dureeDansLeMois(p("2027-01-29", "2027-02-02"), 2027, 3)).toBe(0);
  });
});

describe("chevauchements", () => {
  it("détecte deux absences sur la même demi-journée", () => {
    expect(
      seChevauchent(p("2027-01-18", "2027-01-20"), p("2027-01-20", "2027-01-20", "MATIN", "MIDI")),
    ).toBe(true);
  });

  it("accepte le matin pour l'une et l'après-midi pour l'autre", () => {
    expect(
      seChevauchent(
        p("2027-01-18", "2027-01-20", "MATIN", "MIDI"),
        p("2027-01-20", "2027-01-22", "APRES_MIDI"),
      ),
    ).toBe(false);
  });

  it("accepte des dates séparées", () => {
    expect(seChevauchent(p("2027-01-18", "2027-01-19"), p("2027-01-20", "2027-01-21"))).toBe(false);
  });

  it("sait si une demi-journée est couverte", () => {
    const absence = p("2027-01-18", "2027-01-20", "APRES_MIDI", "MIDI");
    expect(couvreDemiJournee(absence, "2027-01-18", 0)).toBe(false);
    expect(couvreDemiJournee(absence, "2027-01-18", 1)).toBe(true);
    expect(couvreDemiJournee(absence, "2027-01-20", 1)).toBe(false);
  });
});

describe("dates du jour", () => {
  it("utilise le fuseau de Paris : le 31/12 à 23 h 30 UTC, on est déjà le 1er janvier", () => {
    expect(aujourdhuiParis(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });

  it("trouve le lundi de la semaine", () => {
    expect(lundiDeLaSemaine("2027-01-20")).toBe("2027-01-18");
    expect(lundiDeLaSemaine("2027-01-24")).toBe("2027-01-18"); // dimanche
  });
});
