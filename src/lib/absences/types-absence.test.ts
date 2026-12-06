import { describe, expect, it } from "vitest";
import { nomFerie } from "./calendrier";
import { carteDesAbsences, joursDuMois, joursValides, moisDeLAnnee } from "./calendrier-annuel";
import {
  creerBrouillon,
  annulerParDemandeur,
  envoyer,
  saisirPourUnCollaborateur,
  VALIDATION_AUTOMATIQUE,
  proposerComplement,
  soldeConcerne,
  type Absence,
} from "./demandes";
import {
  CATALOGUE_ABSENCES,
  contraste,
  couleurTexte,
  estAbsence,
  infoAbsence,
  typesParCategorie,
} from "./types-absence";

describe("catalogue des types d'absence", () => {
  it("contient les 5 types exigés par le cahier des charges", () => {
    const codes = CATALOGUE_ABSENCES.map((t) => t.code);
    expect(codes).toEqual(
      expect.arrayContaining(["CP", "RTT", "MALADIE", "ABSENCE_NON_REMUNEREE", "AUTRE"]),
    );
  });

  it("a des codes, abréviations et couleurs uniques", () => {
    const uniques = (cle: "code" | "abreviation" | "couleur") =>
      new Set(CATALOGUE_ABSENCES.map((t) => t[cle])).size;
    expect(uniques("code")).toBe(CATALOGUE_ABSENCES.length);
    expect(uniques("abreviation")).toBe(CATALOGUE_ABSENCES.length);
    expect(uniques("couleur")).toBe(CATALOGUE_ABSENCES.length);
  });

  it("cite une source officielle pour chaque type", () => {
    CATALOGUE_ABSENCES.forEach((t) => {
      expect(t.source).toMatch(/^https:\/\/www\.(service-public\.gouv\.fr|legifrance\.gouv\.fr)\//);
    });
  });

  it("reprend les durées minimales de l'article L3142-4 en jours ouvrables", () => {
    const duree = (code: string) => infoAbsence(code).dureeLegale;
    expect(duree("MARIAGE_PACS")).toMatchObject({ valeur: 4, unite: "jours ouvrables" });
    expect(duree("MARIAGE_ENFANT")).toMatchObject({ valeur: 1, unite: "jours ouvrables" });
    expect(duree("NAISSANCE")).toMatchObject({ valeur: 3, unite: "jours ouvrables" });
    expect(duree("DECES_ENFANT")).toMatchObject({ valeur: 12, unite: "jours ouvrables" });
    expect(duree("DECES_FAMILLE")).toMatchObject({ valeur: 3, unite: "jours ouvrables" });
    expect(duree("ANNONCE_PATHOLOGIE_ENFANT")).toMatchObject({
      valeur: 10,
      unite: "jours ouvrables",
    });
  });

  it("garde un texte lisible (contraste au moins 4,5) sur chaque couleur", () => {
    CATALOGUE_ABSENCES.forEach((t) => {
      expect(contraste(t.couleur, couleurTexte(t.couleur)), t.code).toBeGreaterThanOrEqual(4.5);
    });
  });

  it("ne déduit un solde que pour les CP, les RTT et le CET", () => {
    const avecSolde = CATALOGUE_ABSENCES.filter((t) => soldeConcerne(t.code) !== null).map(
      (t) => t.code,
    );
    expect(avecSolde).toEqual(["CP", "RTT", "CONGE_CET"]);
  });

  it("range chaque type dans une catégorie", () => {
    const total = typesParCategorie().reduce((n, g) => n + g.types.length, 0);
    expect(total).toBe(CATALOGUE_ABSENCES.length);
  });

  it("accepte un type du catalogue dans une demande", () => {
    const r = creerBrouillon({
      id: "A1",
      idCollaborateur: "1052",
      type: "MARIAGE_PACS",
      dateDebut: "2027-06-14",
      momentDebut: "MATIN",
      dateFin: "2027-06-17",
      momentFin: "SOIR",
      commentaire: "",
    });
    expect(r.ok && r.valeur.duree).toBe(4);
  });
});

describe("calendrier annuel", () => {
  it("contient tous les jours calendaires de l'année, mois par mois", () => {
    const mois = moisDeLAnnee(2027);
    const jours = mois.flatMap((m) => m.cases.filter((c): c is string => c !== null));
    expect(mois).toHaveLength(12);
    expect(jours).toHaveLength(365);
    expect(moisDeLAnnee(2028).flatMap((m) => m.cases.filter(Boolean))).toHaveLength(366);
    expect(jours[0]).toBe("2027-01-01");
    expect(jours.at(-1)).toBe("2027-12-31");
  });

  it("donne tous les jours d'un mois, y compris février bissextile", () => {
    expect(joursDuMois(2027, 1)).toHaveLength(31);
    expect(joursDuMois(2028, 2)).toHaveLength(29);
    expect(joursDuMois(2027, 2).at(-1)).toBe("2027-02-28");
  });

  it("aligne chaque mois sur le lundi (le 1er janvier 2027 est un vendredi)", () => {
    const janvier = moisDeLAnnee(2027)[0]!;
    expect(janvier.cases.slice(0, 5)).toEqual([null, null, null, null, "2027-01-01"]);
    expect(janvier.cases.length % 7).toBe(0);
  });

  it("donne le nom des jours fériés", () => {
    expect(nomFerie("2027-03-29")).toBe("Lundi de Pâques");
    expect(nomFerie("2027-07-14")).toBe("Fête nationale");
    expect(nomFerie("2027-07-15")).toBeNull();
  });

  const absence = (
    id: string,
    statut: Absence["statut"],
    debut: string,
    fin: string,
    surcharges: Partial<Absence> = {},
  ): Absence => ({
    id,
    idCollaborateur: "1052",
    type: "CP",
    dateDebut: debut,
    momentDebut: "MATIN",
    dateFin: fin,
    momentFin: "SOIR",
    commentaire: "",
    statut,
    duree: 0,
    motif: null,
    decidePar: null,
    decideLe: null,
    ...surcharges,
  });

  it("place chaque absence sur ses demi-journées", () => {
    const carte = carteDesAbsences(
      [absence("A", "VALIDEE", "2027-01-18", "2027-01-19", { momentDebut: "APRES_MIDI" })],
      2027,
    );
    expect(carte.get("2027-01-18")).toEqual({ apresMidi: expect.objectContaining({ id: "A" }) });
    expect(carte.get("2027-01-19")?.matin?.id).toBe("A");
    expect(carte.get("2027-01-20")).toBeUndefined();
  });

  it("n'affiche pas les absences refusées ou annulées, et privilégie la validée", () => {
    const carte = carteDesAbsences(
      [
        absence("R", "REFUSEE", "2027-02-01", "2027-02-01"),
        absence("B", "BROUILLON", "2027-02-02", "2027-02-02"),
        absence("V", "VALIDEE", "2027-02-02", "2027-02-02", { type: "RTT" }),
      ],
      2027,
    );
    expect(carte.has("2027-02-01")).toBe(false);
    expect(carte.get("2027-02-02")?.matin?.id).toBe("V");
  });

  it("limite une absence à cheval sur deux années à l'année affichée", () => {
    const carte = carteDesAbsences([absence("A", "VALIDEE", "2026-12-28", "2027-01-05")], 2027);
    expect([...carte.keys()][0]).toBe("2027-01-01");
    expect(carte.has("2026-12-31")).toBe(false);
  });
});

describe("télétravail : un jour travaillé, pas une absence", () => {
  const saisie = (type: string, debut: string, fin: string, id = type) => {
    const r = creerBrouillon({
      id,
      idCollaborateur: "1052",
      type: type as Absence["type"],
      dateDebut: debut,
      momentDebut: "MATIN",
      dateFin: fin,
      momentFin: "SOIR",
      commentaire: "",
    });
    if (!r.ok) throw new Error(r.erreur);
    return r.valeur;
  };

  it("est le seul type du catalogue qui n'est pas une absence", () => {
    expect(CATALOGUE_ABSENCES.filter((t) => !estAbsence(t.code)).map((t) => t.code)).toEqual([
      "TELETRAVAIL",
    ]);
    expect(infoAbsence("TELETRAVAIL").remuneration).toBe("TRAVAIL");
  });

  it("n'est déduit d'aucun solde et ne déclenche aucun complément", () => {
    expect(soldeConcerne("TELETRAVAIL")).toBeNull();
    const r = envoyer(saisie("TELETRAVAIL", "2027-01-18", "2027-01-19"), {
      soldes: { soldeCp: 0, soldeRtt: 0 },
      autresAbsences: [],
    });
    expect(r.ok && r.valeur).toMatchObject({ statut: "VALIDEE", duree: 2 });
    expect(
      proposerComplement(
        saisie("TELETRAVAIL", "2027-01-18", "2027-01-19"),
        { soldeCp: 0, soldeRtt: 0 },
        [],
      ),
    ).toBeNull();
  });

  it("est validé automatiquement à l'envoi, sans passer par le manager (décision D17)", () => {
    const r = envoyer(saisie("TELETRAVAIL", "2027-01-18", "2027-01-19"), {
      soldes: { soldeCp: 0, soldeRtt: 0 },
      autresAbsences: [],
      le: "2027-01-10T09:00:00Z",
    });
    expect(r.ok && r.valeur).toMatchObject({
      statut: "VALIDEE",
      decidePar: VALIDATION_AUTOMATIQUE,
      decideLe: "2027-01-10T09:00:00Z",
    });
    // Il n'apparaît donc jamais dans les demandes à valider. Un CP, lui, reste en attente.
    const cp = envoyer(saisie("CP", "2027-01-25", "2027-01-25"), {
      soldes: { soldeCp: 5, soldeRtt: 0 },
      autresAbsences: [],
    });
    expect(cp.ok && cp.valeur.statut).toBe("EN_ATTENTE");
  });

  it("peut être annulé par son auteur tant qu'il n'a pas commencé", () => {
    const r = envoyer(saisie("TELETRAVAIL", "2027-01-18", "2027-01-19"), {
      soldes: { soldeCp: 0, soldeRtt: 0 },
      autresAbsences: [],
    });
    if (!r.ok) throw new Error(r.erreur);
    expect(annulerParDemandeur(r.valeur, "2027-01-18")).toMatchObject({
      ok: true,
      valeur: { statut: "ANNULEE" },
    });
    expect(annulerParDemandeur(r.valeur, "2027-01-19").ok).toBe(false);
    // Une absence validée par le manager ne s'annule pas ainsi.
    expect(
      annulerParDemandeur(
        { ...saisie("CP", "2027-01-25", "2027-01-25"), statut: "VALIDEE" },
        "2027-01-01",
      ).ok,
    ).toBe(false);
  });

  it("saisi par un RH pour quelqu'un, il est validé sans toucher aux soldes", () => {
    const soldes = { soldeCp: 4, soldeRtt: 1 };
    const r = saisirPourUnCollaborateur(saisie("TELETRAVAIL", "2027-01-18", "2027-01-18"), {
      soldes,
      autresAbsences: [],
      par: "1091",
      le: "2027-01-10T09:00:00Z",
    });
    expect(r.ok && r.valeur.absence).toMatchObject({ statut: "VALIDEE", decidePar: "1091" });
    expect(r.ok && r.valeur.soldes).toEqual(soldes);
  });

  it("ne peut pas tomber sur une demi-journée déjà posée en absence", () => {
    const cp = { ...saisie("CP", "2027-01-18", "2027-01-20"), statut: "EN_ATTENTE" as const };
    const r = envoyer(saisie("TELETRAVAIL", "2027-01-20", "2027-01-20"), {
      soldes: { soldeCp: 10, soldeRtt: 0 },
      autresAbsences: [cp],
    });
    expect(r.ok).toBe(false);
  });

  it("est compté à part : jamais dans le total des absences", () => {
    const valide = (a: Absence): Absence => ({ ...a, statut: "VALIDEE" });
    const total = joursValides(
      [
        valide(saisie("CP", "2027-01-18", "2027-01-20")),
        valide(saisie("TELETRAVAIL", "2027-01-21", "2027-01-22")),
      ],
      "2027-01-01",
      "2027-01-31",
    );
    expect(total).toEqual({ absence: 3, teletravail: 2 });
  });
});
