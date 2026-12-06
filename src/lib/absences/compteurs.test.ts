import { describe, expect, it } from "vitest";
import {
  compteursInitiaux,
  imputer,
  libellesPeriodes,
  restituer,
  soldesTotaux,
  type Compteurs,
} from "./compteurs";
import {
  appliquerComplement,
  creerBrouillon,
  decouperPeriode,
  envoyerAvecComplement,
  proposerComplement,
  type Absence,
  type NouvelleDemande,
} from "./demandes";

describe("compteurs N-2, N-1, N et CET", () => {
  it("place le solde CP du CSV en N-1 et le solde RTT en N", () => {
    expect(compteursInitiaux({ soldeCp: 16.2, soldeRtt: 5.2 })).toEqual({
      cp: { N_2: 0, N_1: 16.2, N: 0 },
      rtt: { N_2: 0, N_1: 0, N: 5.2 },
      cet: 0,
    });
  });

  const c: Compteurs = { cp: { N_2: 1, N_1: 2, N: 4 }, rtt: { N_2: 0, N_1: 0.5, N: 3 }, cet: 5 };

  it("additionne les périodes pour les totaux", () => {
    expect(soldesTotaux(c)).toEqual({ soldeCp: 7, soldeRtt: 3.5, soldeCet: 5 });
  });

  it("prend d'abord les jours les plus anciens : N-2, puis N-1, puis N", () => {
    const r = imputer(c, "cp", 2.5)!;
    expect(r.compteurs.cp).toEqual({ N_2: 0, N_1: 0.5, N: 4 });
    expect(r.imputation).toEqual({ compteur: "cp", N_2: 1, N_1: 1.5 });
  });

  it("refuse si le total ne suffit pas, sans rien modifier", () => {
    expect(imputer(c, "rtt", 4)).toBeNull();
    expect(imputer(c, "cet", 5.5)).toBeNull();
  });

  it("rend les jours sur les mêmes périodes après une annulation", () => {
    const r = imputer(c, "cp", 2.5)!;
    expect(restituer(r.compteurs, r.imputation)).toEqual(c);
    const cet = imputer(c, "cet", 2)!;
    expect(cet.compteurs.cet).toBe(3);
    expect(restituer(cet.compteurs, cet.imputation)).toEqual(c);
  });

  it("calcule sans erreur d'arrondi", () => {
    const r = imputer({ ...c, cp: { N_2: 0.1, N_1: 0.2, N: 0 } }, "cp", 0.3)!;
    expect(r.compteurs.cp).toEqual({ N_2: 0, N_1: 0, N: 0 });
  });

  it("nomme les périodes : CP de juin à mai, RTT par année civile", () => {
    expect(libellesPeriodes("2026-12-02").cp.N).toBe("N · en cours 2026-2027");
    expect(libellesPeriodes("2026-12-02").cp.N_1).toBe("N-1 · acquis 2025-2026");
    expect(libellesPeriodes("2027-03-15").cp.N).toBe("N · en cours 2026-2027");
    expect(libellesPeriodes("2027-06-01").cp.N).toBe("N · en cours 2027-2028");
    expect(libellesPeriodes("2026-12-02").rtt.N_1).toBe("N-1 · 2025");
  });
});

describe("complément RTT ↔ CP quand un solde ne suffit pas", () => {
  const demande = (surcharges: Partial<NouvelleDemande> = {}): Absence => {
    const r = creerBrouillon({
      id: "A1",
      idCollaborateur: "1052",
      type: "RTT",
      dateDebut: "2027-01-18", // lundi
      momentDebut: "MATIN",
      dateFin: "2027-01-20", // mercredi
      momentFin: "SOIR",
      commentaire: "",
      ...surcharges,
    });
    if (!r.ok) throw new Error(r.erreur);
    return r.valeur;
  };

  it("propose de compléter des RTT insuffisants avec des CP", () => {
    expect(proposerComplement(demande(), { soldeCp: 10, soldeRtt: 1 }, [])).toEqual({
      typeInitial: "RTT",
      typeComplement: "CP",
      joursInitial: 1,
      joursComplement: 2,
      disponibleInitial: 1,
      disponibleComplement: 10,
    });
  });

  it("et inversement, des CP insuffisants avec des RTT", () => {
    const p = proposerComplement(demande({ type: "CP" }), { soldeCp: 0.5, soldeRtt: 4 }, []);
    expect(p).toMatchObject({ typeComplement: "RTT", joursInitial: 0.5, joursComplement: 2.5 });
  });

  it("ne propose rien si le solde suffit, si les deux réunis ne suffisent pas, ou pour un autre type", () => {
    expect(proposerComplement(demande(), { soldeCp: 0, soldeRtt: 3 }, [])).toBeNull();
    expect(proposerComplement(demande(), { soldeCp: 1, soldeRtt: 1 }, [])).toBeNull();
    expect(
      proposerComplement(demande({ type: "MALADIE" }), { soldeCp: 0, soldeRtt: 0 }, []),
    ).toBeNull();
  });

  it("utilise les RTT par demi-journées entières (0,7 j disponible → 0,5 j de RTT)", () => {
    const p = proposerComplement(demande(), { soldeCp: 10, soldeRtt: 0.7 }, [])!;
    expect([p.joursInitial, p.joursComplement]).toEqual([0.5, 2.5]);
    const [rtt, cp] = appliquerComplement(demande(), p);
    expect(rtt).toMatchObject({
      type: "RTT",
      dateDebut: "2027-01-18",
      dateFin: "2027-01-18",
      momentFin: "MIDI",
      duree: 0.5,
    });
    expect(cp).toMatchObject({
      type: "CP",
      dateDebut: "2027-01-18",
      momentDebut: "APRES_MIDI",
      dateFin: "2027-01-20",
      duree: 2.5,
    });
  });

  it("met toute la période sur l'autre compteur s'il ne reste aucun RTT", () => {
    const p = proposerComplement(demande(), { soldeCp: 10, soldeRtt: 0 }, [])!;
    const parties = appliquerComplement(demande(), p);
    expect(parties).toHaveLength(1);
    expect(parties[0]).toMatchObject({ type: "CP", duree: 3, id: "A1" });
  });

  it("coupe une période en sautant le week-end", () => {
    const periode = {
      dateDebut: "2027-01-21",
      momentDebut: "MATIN" as const,
      dateFin: "2027-01-26",
      momentFin: "SOIR" as const,
    };
    expect(decouperPeriode(periode, 2)).toEqual([
      { dateDebut: "2027-01-21", momentDebut: "MATIN", dateFin: "2027-01-22", momentFin: "SOIR" },
      { dateDebut: "2027-01-25", momentDebut: "MATIN", dateFin: "2027-01-26", momentFin: "SOIR" },
    ]);
  });

  it("envoie les deux parties « En attente », pour la même durée totale", () => {
    const d = demande();
    const p = proposerComplement(d, { soldeCp: 10, soldeRtt: 1 }, [])!;
    const r = envoyerAvecComplement(d, p, {
      soldes: { soldeCp: 10, soldeRtt: 1 },
      autresAbsences: [],
    });
    expect(r.ok && r.valeur.map((a) => [a.type, a.statut, a.duree])).toEqual([
      ["RTT", "EN_ATTENTE", 1],
      ["CP", "EN_ATTENTE", 2],
    ]);
    expect(r.ok && r.valeur[1]?.commentaire).toContain("Complément Congés payés");
  });
});
