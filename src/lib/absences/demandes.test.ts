import { describe, expect, it } from "vitest";
import {
  annulerParDemandeur,
  annulerValidee,
  creerBrouillon,
  envoyer,
  refuser,
  saisirPourUnCollaborateur,
  soldeDisponible,
  valider,
  type Absence,
  type NouvelleDemande,
} from "./demandes";

const nouvelle = (surcharges: Partial<NouvelleDemande> = {}): NouvelleDemande => ({
  id: "A1",
  idCollaborateur: "1052",
  type: "CP",
  dateDebut: "2027-01-18",
  momentDebut: "MATIN",
  dateFin: "2027-01-20",
  momentFin: "SOIR",
  commentaire: "",
  ...surcharges,
});

function absence(
  surcharges: Partial<NouvelleDemande> = {},
  statut: Absence["statut"] = "BROUILLON",
): Absence {
  const r = creerBrouillon(nouvelle(surcharges));
  if (!r.ok) throw new Error(r.erreur);
  return { ...r.valeur, statut };
}

const soldes = { soldeCp: 16.2, soldeRtt: 5.2 };
const decision = { par: "1043", le: "2027-01-13T10:00:00Z" };
const decisionRh = { par: "1091", le: "2027-01-13T10:00:00Z" }; // RH_ADMIN (seul autorisé à saisir pour autrui)

describe("brouillon et envoi", () => {
  it("un brouillon accepte un solde insuffisant, mais pas des dates incorrectes", () => {
    expect(creerBrouillon(nouvelle({ dateDebut: "2027-03-01", dateFin: "2027-03-31" })).ok).toBe(
      true,
    );
    expect(creerBrouillon(nouvelle({ dateFin: "2027-01-10" })).ok).toBe(false);
  });

  it("calcule le solde disponible avec les demandes en attente du même type", () => {
    const enAttente = [
      absence({ id: "B" }, "EN_ATTENTE"),
      absence(
        { id: "C", type: "RTT", dateDebut: "2027-02-01", dateFin: "2027-02-01" },
        "EN_ATTENTE",
      ),
    ];
    expect(soldeDisponible({ soldeCp: 5, soldeRtt: 1 }, enAttente, "CP")).toBe(2);
    expect(soldeDisponible({ soldeCp: 5, soldeRtt: 1 }, enAttente, "RTT")).toBe(0);
    expect(soldeDisponible({ soldeCp: 5, soldeRtt: 1 }, enAttente, "MALADIE")).toBeNull();
  });

  it("bloque l'envoi si le solde disponible est insuffisant (1041 : 0,3 jour de CP)", () => {
    const r = envoyer(absence({ dateFin: "2027-01-18" }), {
      soldes: { soldeCp: 0.3, soldeRtt: 5 },
      autresAbsences: [],
    });
    expect(r).toEqual({
      ok: false,
      erreur: "Solde insuffisant : 1 jour(s) demandé(s), 0,3 jour(s) disponible(s)",
    });
  });

  it("compte les demandes déjà en attente dans le solde disponible", () => {
    const premiere = absence(
      { id: "B", dateDebut: "2027-02-01", dateFin: "2027-02-05" },
      "EN_ATTENTE",
    ); // 5 jours
    const r = envoyer(absence(), {
      soldes: { soldeCp: 7, soldeRtt: 0 },
      autresAbsences: [premiere],
    }); // 3 jours > 2
    expect(r.ok).toBe(false);
  });

  it("ne demande aucun solde pour une maladie", () => {
    const r = envoyer(absence({ type: "MALADIE" }), {
      soldes: { soldeCp: 0, soldeRtt: 0 },
      autresAbsences: [],
    });
    expect(r.ok).toBe(true);
  });

  it("refuse un chevauchement avec une demande en attente ou validée, pas avec une refusée", () => {
    const existante = absence({ id: "B" }, "EN_ATTENTE");
    const matin20 = absence({ dateDebut: "2027-01-20", dateFin: "2027-01-20", momentFin: "MIDI" });
    expect(envoyer(matin20, { soldes, autresAbsences: [existante] }).ok).toBe(false);
    expect(
      envoyer(matin20, { soldes, autresAbsences: [{ ...existante, statut: "REFUSEE" }] }).ok,
    ).toBe(true);
    expect(
      envoyer(matin20, { soldes, autresAbsences: [{ ...existante, idCollaborateur: "1055" }] }).ok,
    ).toBe(true);
  });

  it("refuse une période sans jour ouvré et un deuxième envoi", () => {
    expect(
      envoyer(absence({ dateDebut: "2027-01-16", dateFin: "2027-01-17" }), {
        soldes,
        autresAbsences: [],
      }).ok,
    ).toBe(false);
    expect(envoyer(absence({}, "EN_ATTENTE"), { soldes, autresAbsences: [] }).ok).toBe(false);
  });

  it("recalcule la durée au lieu de faire confiance à celle reçue", () => {
    const r = envoyer({ ...absence(), duree: 0.5 }, { soldes, autresAbsences: [] });
    expect(r.ok && r.valeur.duree).toBe(3);
  });

  it("le demandeur peut annuler un brouillon ou une demande en attente, pas une absence validée", () => {
    expect(annulerParDemandeur(absence({}, "EN_ATTENTE")).ok).toBe(true);
    expect(annulerParDemandeur(absence({}, "VALIDEE")).ok).toBe(false);
  });
});

describe("validation, refus et annulation", () => {
  it("valide et déduit le solde sans erreur d'arrondi", () => {
    const r = valider(absence({}, "EN_ATTENTE"), { soldes, autresAbsences: [], ...decision });
    expect(r.ok && r.valeur.soldes).toEqual({ soldeCp: 13.2, soldeRtt: 5.2 });
    expect(r.ok && r.valeur.absence).toMatchObject({ statut: "VALIDEE", decidePar: "1043" });
  });

  it("vérifie de nouveau le solde réel au moment de la validation", () => {
    const r = valider(absence({}, "EN_ATTENTE"), {
      soldes: { soldeCp: 2, soldeRtt: 0 },
      autresAbsences: [],
      ...decision,
    });
    expect(r.ok).toBe(false);
  });

  it("ne modifie aucun solde pour une absence non rémunérée", () => {
    const r = valider(absence({ type: "ABSENCE_NON_REMUNEREE" }, "EN_ATTENTE"), {
      soldes,
      autresAbsences: [],
      ...decision,
    });
    expect(r.ok && r.valeur.soldes).toEqual(soldes);
  });

  it("exige un motif pour refuser, et ne touche pas au solde", () => {
    expect(refuser(absence({}, "EN_ATTENTE"), { motif: "   ", ...decision }).ok).toBe(false);
    const r = refuser(absence({}, "EN_ATTENTE"), { motif: "Inventaire ce jour-là", ...decision });
    expect(r.ok && r.valeur).toMatchObject({ statut: "REFUSEE", motif: "Inventaire ce jour-là" });
  });

  it("annule une absence validée à venir et recrédite le solde une seule fois", () => {
    const validee = valider(absence({}, "EN_ATTENTE"), { soldes, autresAbsences: [], ...decision });
    if (!validee.ok) throw new Error(validee.erreur);
    const contexte = {
      motif: "Report demandé",
      soldes: validee.valeur.soldes,
      aujourdhui: "2027-01-14",
      ...decision,
    };
    const r = annulerValidee(validee.valeur.absence, contexte);
    expect(r.ok && r.valeur.soldes.soldeCp).toBe(16.2);
    if (!r.ok) return;
    expect(annulerValidee(r.valeur.absence, { ...contexte, soldes: r.valeur.soldes }).ok).toBe(
      false,
    );
  });

  it("n'annule pas une absence déjà commencée, ni sans motif", () => {
    const validee = absence({}, "VALIDEE");
    expect(
      annulerValidee(validee, { motif: "x", soldes, aujourdhui: "2027-01-18", ...decision }).ok,
    ).toBe(false);
    expect(
      annulerValidee(validee, { motif: "", soldes, aujourdhui: "2027-01-14", ...decision }).ok,
    ).toBe(false);
  });
});

describe("règles de validation précisées par l'équipe", () => {
  it("un arrêt maladie ou un congé pour événement familial ne peut pas être refusé", () => {
    for (const type of ["MALADIE", "MARIAGE_PACS", "ENFANT_MALADE"] as const) {
      const r = refuser(absence({ type }, "EN_ATTENTE"), { motif: "Surcharge", ...decision });
      expect(r.ok, type).toBe(false);
      expect(!r.ok && r.erreur).toMatch(/^Refus impossible/);
    }
  });

  it("des CP, des RTT ou un congé sans solde peuvent être refusés avec un motif", () => {
    for (const type of ["CP", "RTT", "ABSENCE_NON_REMUNEREE"] as const) {
      expect(
        refuser(absence({ type }, "EN_ATTENTE"), { motif: "Inventaire", ...decision }).ok,
        type,
      ).toBe(true);
    }
  });

  it("une absence saisie par un RH pour un collaborateur est validée aussitôt", () => {
    const r = saisirPourUnCollaborateur(absence(), { soldes, autresAbsences: [], ...decisionRh });
    expect(r.ok && r.valeur.absence).toMatchObject({ statut: "VALIDEE", decidePar: "1091" });
    expect(r.ok && r.valeur.soldes.soldeCp).toBe(13.2);
  });

  it("garde les contrôles de solde et de chevauchement pour une saisie par un RH", () => {
    expect(
      saisirPourUnCollaborateur(absence(), {
        soldes: { soldeCp: 1, soldeRtt: 0 },
        autresAbsences: [],
        ...decisionRh,
      }).ok,
    ).toBe(false);
    const existante = absence({ id: "B" }, "VALIDEE");
    expect(
      saisirPourUnCollaborateur(absence(), { soldes, autresAbsences: [existante], ...decisionRh })
        .ok,
    ).toBe(false);
  });
});
