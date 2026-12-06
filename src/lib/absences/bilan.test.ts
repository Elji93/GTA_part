import { describe, expect, it } from "vitest";
import type { Collaborateur } from "../collaborateurs/types";
import {
  bilanGta,
  evolutionMensuelle,
  joursOuvres,
  periodeDeLAnnee,
  periodeDuMois,
  pourcentage,
} from "./bilan";
import { compteursInitiaux } from "./compteurs";
import type { Absence, StatutAbsence, TypeAbsence } from "./demandes";

const personne = (id: string, service: string, soldeCp: number, soldeRtt: number) =>
  ({
    id,
    nom: `NOM${id}`,
    prenom: "P",
    codeService: service,
    soldeCp,
    soldeRtt,
    idManager: null,
  }) as Collaborateur;

const personnes = [
  personne("1", "IT", 10, 2),
  personne("2", "IT", 5.5, 1),
  personne("3", "COMPTA", 0, 0.25),
];

let n = 0;
const absence = (
  idCollaborateur: string,
  type: TypeAbsence,
  dateDebut: string,
  dateFin: string,
  statut: StatutAbsence = "VALIDEE",
): Absence => ({
  id: `A${++n}`,
  idCollaborateur,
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

const absences = [
  absence("1", "CP", "2027-01-18", "2027-01-20"), // 3 j
  absence("2", "MALADIE", "2027-01-25", "2027-01-26"), // 2 j
  absence("3", "CP", "2027-01-29", "2027-02-02"), // 1 j en janvier, 2 j en février
  absence("1", "TELETRAVAIL", "2027-01-21", "2027-01-22"), // 2 j, pas une absence
  { ...absence("3", "RTT", "2027-01-27", "2027-01-27", "EN_ATTENTE"), duree: 1 },
  absence("2", "CP", "2027-01-11", "2027-01-12", "REFUSEE"), // ignorée
  absence("99", "CP", "2027-01-11", "2027-01-12"), // personne hors du périmètre : ignorée
];

const compteursDe = (c: Collaborateur) => compteursInitiaux(c);

describe("bilan GTA du tableau de bord RH", () => {
  it("compte les jours ouvrés de la période, jours fériés exclus", () => {
    expect(periodeDuMois(2027, 1)).toEqual({ debut: "2027-01-01", fin: "2027-01-31" });
    expect(periodeDuMois(2027, 12)).toEqual({ debut: "2027-12-01", fin: "2027-12-31" });
    expect(joursOuvres(periodeDuMois(2027, 1))).toBe(20); // 1er janvier férié
    expect(joursOuvres(periodeDuMois(2027, 2))).toBe(20);
    expect(pourcentage(1, 0)).toBeNull();
    expect(pourcentage(9, 98 * 254)).toBe(0.04); // un petit taux reste visible
  });

  it("calcule l'absentéisme sur les absences validées, sans le télétravail", () => {
    const b = bilanGta(personnes, absences, compteursDe, periodeDuMois(2027, 1));
    expect(b).toMatchObject({
      effectif: 3,
      joursOuvres: 20,
      joursAbsence: 6,
      joursMaladie: 2,
      joursTeletravail: 2,
      tauxAbsenteisme: 10, // 6 ÷ (3 × 20)
      tauxMaladie: 3.33,
      tauxTeletravail: 3.33,
      nombreAbsences: 3,
      personnesAbsentes: 3,
      enAttente: { nombre: 1, jours: 1 },
    });
    expect(b.parType).toEqual([
      { code: "CP", jours: 4, nombre: 2 },
      { code: "MALADIE", jours: 2, nombre: 1 },
    ]);
    expect(b.parService).toEqual([
      { service: "IT", effectif: 2, joursAbsence: 5, joursTeletravail: 2, taux: 12.5 },
      { service: "COMPTA", effectif: 1, joursAbsence: 1, joursTeletravail: 0, taux: 5 },
    ]);
  });

  it("ne garde que la partie d'une absence comprise dans la période (29/01 → 02/02)", () => {
    const fevrier = bilanGta(personnes, absences, compteursDe, periodeDuMois(2027, 2));
    expect(fevrier.joursAbsence).toBe(2);
    expect(fevrier.tauxAbsenteisme).toBe(3.33);
    expect(evolutionMensuelle(personnes, absences, 2027).slice(0, 3)).toEqual([
      { mois: 1, absence: 6, teletravail: 2 },
      { mois: 2, absence: 2, teletravail: 0 },
      { mois: 3, absence: 0, teletravail: 0 },
    ]);
    expect(bilanGta(personnes, absences, compteursDe, periodeDeLAnnee(2027)).joursAbsence).toBe(8);
  });

  it("donne les soldes moyens exacts et les CP anciens à poser", () => {
    const b = bilanGta(personnes, absences, compteursDe, periodeDuMois(2027, 1));
    expect(b.soldesMoyens).toEqual({ cp: 5.17, rtt: 1.08, cet: 0 });
    expect(b.cpAPoser.map((l) => [l.personne.id, l.jours])).toEqual([
      ["1", 10],
      ["2", 5.5],
    ]);
  });

  it("reste lisible pour une liste vide", () => {
    const b = bilanGta([], absences, compteursDe, periodeDuMois(2027, 1));
    expect(b).toMatchObject({ effectif: 0, joursAbsence: 0, tauxAbsenteisme: null });
    expect(b.soldesMoyens).toBeNull();
  });
});
