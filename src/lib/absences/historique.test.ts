import { describe, expect, it } from "vitest";
import type { Absence } from "./demandes";
import { debutHistorique, historique12Mois } from "./historique";

const a = (
  id: string,
  idCollaborateur: string,
  dateDebut: string,
  dateFin: string,
  statut: Absence["statut"] = "VALIDEE",
): Absence => ({
  id,
  idCollaborateur,
  type: "CP",
  dateDebut,
  momentDebut: "MATIN",
  dateFin,
  momentFin: "SOIR",
  commentaire: "",
  statut,
  duree: 1,
  motif: null,
  decidePar: null,
  decideLe: null,
});

describe("historique des 12 derniers mois (CDC §5.3)", () => {
  it("part du même jour un an plus tôt", () => {
    expect(debutHistorique("2027-01-20")).toBe("2026-01-20");
    expect(debutHistorique("2028-02-29")).toBe("2027-02-28");
  });

  it("garde les absences de la personne qui touchent les 12 derniers mois, sans les brouillons", () => {
    const absences = [
      a("vieille", "1052", "2025-12-01", "2026-01-19"), // finie avant la fenêtre
      a("a-cheval", "1052", "2026-01-19", "2026-01-21"), // touche la fenêtre
      a("refusee", "1052", "2026-06-01", "2026-06-02", "REFUSEE"),
      a("recente", "1052", "2027-01-11", "2027-01-12"),
      a("brouillon", "1052", "2026-09-01", "2026-09-01", "BROUILLON"),
      a("future", "1052", "2027-03-01", "2027-03-02", "EN_ATTENTE"), // pas encore commencée
      a("autre", "1043", "2026-10-01", "2026-10-01"),
    ];
    expect(historique12Mois(absences, "1052", "2027-01-20").map((x) => x.id)).toEqual([
      "recente",
      "refusee",
      "a-cheval",
    ]);
  });
});
