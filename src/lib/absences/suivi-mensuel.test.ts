import { describe, expect, it } from "vitest";
import type { Absence, StatutAbsence, TypeAbsence } from "./demandes";
import { AUTRE_MOTIF, MOTIFS_REFUS, texteMotifRefus } from "./motifs-refus";
import { libellePeriode, moisCouvert, moisDeLaPeriode, suiviMensuel } from "./suivi-mensuel";

const temps = (taux = 100, dateEmbauche = "2020-01-01", dateFinContrat: string | null = null) => ({
  id: "1052",
  dateEmbauche,
  dateFinContrat,
  tauxTempsTravail: taux,
});

const absence = (
  type: TypeAbsence,
  dateDebut: string,
  dateFin: string,
  statut: StatutAbsence,
): Absence => ({
  id: `${type}-${dateDebut}`,
  idCollaborateur: "1052",
  type,
  dateDebut,
  momentDebut: "MATIN",
  dateFin,
  momentFin: "SOIR",
  commentaire: "",
  statut,
  duree: 0,
  motif: null,
  decidePar: null,
  decideLe: null,
});

const ligne = (lignes: ReturnType<typeof suiviMensuel>, annee: number, mois: number) =>
  lignes.find((l) => l.annee === annee && l.mois === mois)!;

describe("suivi mensuel des compteurs", () => {
  it("découpe la période : CP de juin à mai, RTT et CET par année civile", () => {
    expect(moisDeLaPeriode("cp", { annee: 2027, mois: 2 })[0]).toEqual({ annee: 2026, mois: 6 });
    expect(moisDeLaPeriode("cp", { annee: 2026, mois: 6 })[11]).toEqual({ annee: 2027, mois: 5 });
    expect(moisDeLaPeriode("rtt", { annee: 2027, mois: 2 })[0]).toEqual({ annee: 2027, mois: 1 });
    expect(libellePeriode("cp", { annee: 2026, mois: 12 })).toBe("juin 2026 → mai 2027");
  });

  it("CP : 25/12 j par mois, 25 j sur une période complète", () => {
    const l = suiviMensuel(temps(), [], "cp", { annee: 2026, mois: 12 });
    expect(ligne(l, 2026, 12)).toMatchObject({
      acquisDuMois: 2.08,
      acquisCumules: 14.58, // 7 mois (juin → décembre)
      aAcquerir: 10.42,
    });
    expect(ligne(l, 2027, 5)).toMatchObject({ acquisCumules: 25, aAcquerir: 0 });
  });

  it("le temps partiel acquiert autant de CP, mais des RTT proratisés", () => {
    expect(
      ligne(suiviMensuel(temps(80), [], "cp", { annee: 2027, mois: 5 }), 2027, 5).acquisCumules,
    ).toBe(25);
    const rtt = suiviMensuel(temps(80), [], "rtt", { annee: 2026, mois: 12 });
    expect(ligne(rtt, 2026, 12)).toMatchObject({ acquisCumules: 8, aAcquerir: 0 });
    expect(ligne(rtt, 2026, 6).acquisCumules).toBe(4);
  });

  it("ne compte que les mois entièrement couverts par le contrat", () => {
    expect(
      moisCouvert({ dateEmbauche: "2026-09-15", dateFinContrat: null }, { annee: 2026, mois: 9 }),
    ).toBe(false);
    const arrivee = suiviMensuel(temps(100, "2026-09-15"), [], "cp", { annee: 2026, mois: 12 });
    expect(ligne(arrivee, 2026, 9).acquisDuMois).toBe(0);
    expect(ligne(arrivee, 2026, 12)).toMatchObject({ acquisCumules: 6.25, aAcquerir: 10.42 }); // oct → mai
    const cdd = suiviMensuel(temps(100, "2020-01-01", "2027-02-28"), [], "cp", {
      annee: 2027,
      mois: 1,
    });
    expect(ligne(cdd, 2027, 2).aAcquerir).toBe(0);
    expect(ligne(cdd, 2027, 3).acquisDuMois).toBe(0);
  });

  it("compte les jours pris (validés) et en attente du mois, pour le bon compteur", () => {
    const absences = [
      absence("CP", "2026-12-21", "2026-12-23", "VALIDEE"), // 3 j
      absence("CP", "2026-12-31", "2027-01-04", "EN_ATTENTE"), // 1 j en décembre, 1 j en janvier (le 1er est férié, puis week-end)
      absence("RTT", "2026-12-28", "2026-12-28", "VALIDEE"),
      absence("CP", "2026-12-07", "2026-12-07", "REFUSEE"),
    ];
    const l = suiviMensuel(temps(), absences, "cp", { annee: 2026, mois: 12 });
    expect(ligne(l, 2026, 12)).toMatchObject({ pris: 3, enAttente: 1 });
    expect(ligne(l, 2027, 1)).toMatchObject({ pris: 0, enAttente: 1 });
    expect(
      ligne(suiviMensuel(temps(), absences, "rtt", { annee: 2026, mois: 12 }), 2026, 12).pris,
    ).toBe(1);
  });

  it("CET : pas d'acquisition mensuelle, seulement les prises", () => {
    const l = suiviMensuel(
      temps(),
      [absence("CONGE_CET", "2026-03-02", "2026-03-03", "VALIDEE")],
      "cet",
      { annee: 2026, mois: 3 },
    );
    expect(ligne(l, 2026, 3)).toMatchObject({ acquisDuMois: null, aAcquerir: null, pris: 2 });
  });
});

describe("motifs de refus prédéfinis", () => {
  it("propose des réponses toutes faites et « Autre » en dernier", () => {
    expect(MOTIFS_REFUS.length).toBeGreaterThanOrEqual(5);
    expect(MOTIFS_REFUS.at(-1)?.code).toBe(AUTRE_MOTIF);
  });

  it("garde le libellé choisi, avec une précision facultative", () => {
    expect(texteMotifRefus("FORTE_ACTIVITE", "")).toEqual({
      ok: true,
      motif: "Période de forte activité",
    });
    expect(texteMotifRefus("FORTE_ACTIVITE", " inventaire annuel ")).toEqual({
      ok: true,
      motif: "Période de forte activité : inventaire annuel",
    });
  });

  it("« Autre » exige un texte écrit, et un motif doit être choisi", () => {
    expect(texteMotifRefus(AUTRE_MOTIF, "  ").ok).toBe(false);
    expect(texteMotifRefus(AUTRE_MOTIF, "Formation obligatoire ce jour-là")).toEqual({
      ok: true,
      motif: "Formation obligatoire ce jour-là",
    });
    expect(texteMotifRefus("", "texte").ok).toBe(false);
  });
});
