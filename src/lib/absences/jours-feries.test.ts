import { afterEach, describe, expect, it } from "vitest";
import {
  definirParametresCalendrier,
  erreurParametres,
  estChome,
  estJourOuvre,
  journeeSolidarite,
  nomFerie,
  PARAMETRES_PAR_DEFAUT,
  retraitSolidarite,
  type ParametresCalendrier,
} from "./calendrier";
import { dureeAbsence } from "./periode";

const p = (dateDebut: string, dateFin: string): Parameters<typeof dureeAbsence>[0] => ({
  dateDebut,
  momentDebut: "MATIN",
  dateFin,
  momentFin: "SOIR",
});

const avec = (modif: Partial<ParametresCalendrier>) =>
  definirParametresCalendrier({ ...PARAMETRES_PAR_DEFAUT, ...modif });

afterEach(() => definirParametresCalendrier(PARAMETRES_PAR_DEFAUT));

describe("calendrier des jours fériés paramétrable", () => {
  it("par défaut, la journée de solidarité est fractionnée : tous les jours fériés restent chômés (CDC §5.3)", () => {
    expect(journeeSolidarite(2027)).toMatchObject({ mode: "FRACTIONNEE", jourTravaille: null });
    expect(estJourOuvre("2027-05-17")).toBe(false);
    expect(nomFerie("2027-05-17")).toBe("Lundi de Pentecôte");
    expect(dureeAbsence(p("2027-05-17", "2027-05-21"))).toBe(4);
  });

  it("si les RH choisissent le lundi de Pentecôte, il devient travaillé", () => {
    avec({ solidarite: { "2027": { mode: "LUNDI_PENTECOTE" } } });
    expect(journeeSolidarite(2027).jourTravaille).toBe("2027-05-17");
    expect(estJourOuvre("2027-05-17")).toBe(true);
    expect(nomFerie("2027-05-17")).toBe("Lundi de Pentecôte (journée de solidarité, travaillé)");
    expect(dureeAbsence(p("2027-05-17", "2027-05-21"))).toBe(5);
  });

  it("la journée de solidarité peut être un autre jour férié, qui devient travaillé", () => {
    avec({ solidarite: { "2027": { mode: "AUTRE_FERIE", date: "2027-05-06" } } });
    expect(estJourOuvre("2027-05-06")).toBe(true); // Ascension travaillée
    expect(estJourOuvre("2027-05-17")).toBe(false); // Pentecôte de nouveau chômée
  });

  it("en mode RTT ou fractionnée, aucun jour férié n'est travaillé", () => {
    avec({ solidarite: { "2027": { mode: "RTT" }, "2028": { mode: "FRACTIONNEE" } } });
    expect(journeeSolidarite(2027).jourTravaille).toBeNull();
    expect(estJourOuvre("2027-05-17")).toBe(false);
    expect(estJourOuvre("2028-06-05")).toBe(false); // lundi de Pentecôte 2028
    expect(retraitSolidarite(100)).toBe(1);
    expect(retraitSolidarite(80)).toBe(0.8);
  });

  it("un jour férié peut être travaillé, et un jour chômé propre à l'entreprise ajouté", () => {
    avec({
      feriesTravailles: ["2027-11-11"],
      joursChomesAjoutes: [{ date: "2027-11-12", nom: "Pont de l'Armistice" }],
    });
    expect(estJourOuvre("2027-11-11")).toBe(true);
    expect(nomFerie("2027-11-11")).toBe("Armistice 1918 (travaillé dans l'entreprise)");
    expect(estChome("2027-11-12")).toBe(true);
    expect(nomFerie("2027-11-12")).toBe("Pont de l'Armistice (jour chômé de l'entreprise)");
    expect(dureeAbsence(p("2027-11-08", "2027-11-12"))).toBe(4); // le pont ne compte pas
  });

  it("le 1er mai reste toujours chômé, et les erreurs de saisie sont signalées", () => {
    expect(
      erreurParametres({ ...PARAMETRES_PAR_DEFAUT, feriesTravailles: ["2027-05-01"] }),
    ).toMatch(/1er mai/);
    expect(
      erreurParametres({
        ...PARAMETRES_PAR_DEFAUT,
        solidarite: { "2027": { mode: "AUTRE_FERIE", date: "2027-05-01" } },
      }),
    ).toMatch(/1er mai|jour férié/);
    expect(
      erreurParametres({ ...PARAMETRES_PAR_DEFAUT, feriesTravailles: ["2027-03-03"] }),
    ).toMatch(/n'est pas un jour férié/);
    expect(
      erreurParametres({
        ...PARAMETRES_PAR_DEFAUT,
        joursChomesAjoutes: [{ date: "2027-12-24", nom: " " }],
      }),
    ).toMatch(/nom/);
    expect(erreurParametres(PARAMETRES_PAR_DEFAUT)).toBeNull();
    avec({ feriesTravailles: ["2027-05-01"] });
    expect(estChome("2027-05-01")).toBe(true);
  });
});

describe("journée de solidarité en mode RTT", () => {
  it("retire 1 RTT à temps plein, au prorata à temps partiel, et signale les soldes insuffisants", async () => {
    const { retirerSolidariteRtt } = await import("./solidarite");
    const { compteursInitiaux } = await import("./compteurs");
    const personnes = [
      { id: "1", prenom: "A", nom: "PLEIN", tauxTempsTravail: 100 },
      { id: "2", prenom: "B", nom: "PARTIEL", tauxTempsTravail: 80 },
      { id: "3", prenom: "C", nom: "SANS", tauxTempsTravail: 100 },
    ];
    const soldes: Record<string, number> = { "1": 3, "2": 3, "3": 0.5 };
    const r = retirerSolidariteRtt(personnes, (id) =>
      compteursInitiaux({ soldeCp: 0, soldeRtt: soldes[id]! }),
    );
    expect(r.nouveaux["1"]!.rtt.N).toBe(2);
    expect(r.nouveaux["2"]!.rtt.N).toBe(2.2);
    expect(r.insuffisants).toEqual(["C SANS"]);
  });
});
