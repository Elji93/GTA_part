import { describe, expect, it } from "vitest";
import type { Collaborateur } from "../collaborateurs/types";
import type { Utilisateur } from "../droits";
import { compteursInitiaux, imputer } from "./compteurs";
import {
  delegationsActives,
  delegationUtilisee,
  erreurDelegation,
  peutTraiterAvecDelegation,
  type Delegation,
} from "./delegations";
import { demandesATraiter, VALIDATION_AUTOMATIQUE, type Absence } from "./demandes";
import { changementsCompteurs, filtrerJournal } from "./journal-compteurs";
import { cleNotification, notificationsDe } from "./notifications";

const personne = (
  id: string,
  idManager: string | null,
  profilAcces: Collaborateur["profilAcces"],
) => ({ id, idManager, profilAcces, prenom: "P", nom: `N${id}` }) as Collaborateur;

// Alice (1043) manage Manon (1052) ; Olivier (1046) est un autre manager ; Isabelle (1091) est RH.
const alice = personne("1043", "1094", "MANAGER");
const manon = personne("1052", "1043", "COLLABORATEUR");
const olivier = personne("1046", "1094", "MANAGER");
const isabelle = personne("1091", null, "RH_ADMIN");
const personnes = new Map([alice, manon, olivier, isabelle].map((p) => [p.id, p]));
const u = (p: Collaborateur): Utilisateur => ({ id: p.id, profil: p.profilAcces });

const absence = (
  idCollaborateur: string,
  dateDebut: string,
  dateFin: string,
  statut: Absence["statut"],
  type: Absence["type"] = "CP",
  surcharges: Partial<Absence> = {},
): Absence => ({
  id: `${idCollaborateur}-${dateDebut}-${type}`,
  idCollaborateur,
  type,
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
  ...surcharges,
});

const manuelle: Delegation = {
  id: "D1",
  idManager: "1043",
  idDelegataire: "1046",
  debut: "2027-02-01",
  fin: "2027-02-12",
  creePar: "1043",
  creeLe: "2027-01-20T10:00:00Z",
};

describe("délégation des validations", () => {
  it("contrôle la délégation : un manager confie à un autre manager ou à un RH", () => {
    expect(erreurDelegation(manuelle, personnes)).toBeNull();
    expect(erreurDelegation({ ...manuelle, idDelegataire: "1052" }, personnes)).toMatch(/manager/);
    expect(erreurDelegation({ ...manuelle, idDelegataire: "1043" }, personnes)).toMatch(/autre/);
    expect(erreurDelegation({ ...manuelle, fin: "2027-01-01" }, personnes)).toMatch(/fin/);
    expect(erreurDelegation({ ...manuelle, idManager: "1052" }, personnes)).toMatch(/manager/);
  });

  it("une délégation manuelle donne le droit de valider l'équipe directe pendant la période", () => {
    const pendant = delegationsActives([manuelle], {}, [], "2027-02-05");
    expect(peutTraiterAvecDelegation(u(olivier), manon, pendant)).toBe(true);
    expect(delegationUtilisee(u(olivier), manon, pendant)).toMatchObject({ origine: "MANUELLE" });
    expect(
      peutTraiterAvecDelegation(
        u(olivier),
        manon,
        delegationsActives([manuelle], {}, [], "2027-02-13"),
      ),
    ).toBe(false);
    // Alice garde ses droits pendant la délégation.
    expect(peutTraiterAvecDelegation(u(alice), manon, pendant)).toBe(true);
  });

  it("le délégataire par défaut prend la main seulement les jours d'absence validée du manager", () => {
    const absences = [
      absence("1043", "2027-03-08", "2027-03-12", "VALIDEE"),
      absence("1043", "2027-03-15", "2027-03-15", "VALIDEE", "TELETRAVAIL"),
      absence("1043", "2027-03-22", "2027-03-22", "EN_ATTENTE"),
    ];
    const defaut = { "1043": "1046" };
    expect(delegationsActives([], defaut, absences, "2027-03-10")).toEqual([
      { idManager: "1043", idDelegataire: "1046", origine: "AUTOMATIQUE", jusquAu: null },
    ]);
    expect(delegationsActives([], defaut, absences, "2027-03-15")).toEqual([]); // télétravail : il travaille
    expect(delegationsActives([], defaut, absences, "2027-03-22")).toEqual([]); // pas encore validée
  });

  it("le délégataire voit les demandes à traiter, mais jamais la sienne", () => {
    const demandes = [absence("1052", "2027-02-08", "2027-02-08", "EN_ATTENTE")];
    const actives = delegationsActives([manuelle], {}, [], "2027-02-05");
    const regle = (x: Utilisateur, d: Collaborateur) => peutTraiterAvecDelegation(x, d, actives);
    expect(demandesATraiter(u(olivier), demandes, personnes, regle)).toHaveLength(1);
    expect(demandesATraiter(u(olivier), demandes, personnes)).toHaveLength(0);
    expect(peutTraiterAvecDelegation(u(olivier), olivier, actives)).toBe(false);
  });
});

describe("notifications dans l'application", () => {
  const noms = new Map([...personnes].map(([id, p]) => [id, p]));

  it("prévient le demandeur d'une décision, avec le motif, jusqu'à ce qu'elle soit lue", () => {
    const refusee = absence("1052", "2027-02-08", "2027-02-09", "REFUSEE", "CP", {
      decidePar: "1043",
      decideLe: "2027-01-21T09:00:00Z",
      motif: "Période de forte activité",
    });
    const notes = notificationsDe("1052", [refusee], [], noms, new Set());
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatchObject({ genre: "REFUSEE", titre: "Demande refusée : Congés payés" });
    expect(notes[0]!.detail).toContain("Période de forte activité");
    expect(
      notificationsDe("1052", [refusee], [], noms, new Set([cleNotification(refusee)])),
    ).toEqual([]);
  });

  it("ne notifie pas ses propres actions ni le télétravail validé automatiquement", () => {
    const tt = absence("1052", "2027-02-10", "2027-02-10", "VALIDEE", "TELETRAVAIL", {
      decidePar: VALIDATION_AUTOMATIQUE,
    });
    const annuleeParMoi = absence("1052", "2027-02-11", "2027-02-11", "ANNULEE", "CP", {
      decidePar: "1052",
    });
    expect(notificationsDe("1052", [tt, annuleeParMoi], [], noms, new Set())).toEqual([]);
  });

  it("prévient le valideur des demandes en attente ; une nouvelle décision renotifie", () => {
    const enAttente = absence("1052", "2027-02-08", "2027-02-08", "EN_ATTENTE");
    expect(notificationsDe("1043", [enAttente], [enAttente], noms, new Set())[0]).toMatchObject({
      genre: "A_TRAITER",
    });
    const lue = new Set([cleNotification(enAttente)]);
    const validee = { ...enAttente, statut: "VALIDEE" as const, decidePar: "1043", decideLe: "x" };
    expect(notificationsDe("1052", [validee], [], noms, lue)).toHaveLength(1);
  });
});

describe("journal des compteurs", () => {
  it("garde une ligne par période modifiée, avec la valeur avant et après", () => {
    const avant = compteursInitiaux({ soldeCp: 16.2, soldeRtt: 5.2 });
    const apres = imputer(avant, "cp", 3)!.compteurs;
    const lignes = changementsCompteurs(avant, apres, {
      le: "2027-01-21T09:00:00Z",
      par: "1043",
      idCollaborateur: "1052",
      origine: "VALIDATION",
      reference: "Congés payés du 2027-01-18 au 2027-01-20",
    });
    expect(lignes).toHaveLength(1);
    expect(lignes[0]).toMatchObject({
      compteur: "cp",
      periode: "N_1",
      avant: 16.2,
      apres: 13.2,
      par: "1043",
    });
  });

  it("note aussi le CET et filtre par personne et par compteur, le plus récent d'abord", () => {
    const avant = compteursInitiaux({ soldeCp: 1, soldeRtt: 1 });
    const contexte = { par: "1091", origine: "AJUSTEMENT_RH" as const, reference: "" };
    const l1 = changementsCompteurs(
      avant,
      { ...avant, cet: 5 },
      { ...contexte, le: "2027-01-01T00:00:00Z", idCollaborateur: "1052" },
    );
    const l2 = changementsCompteurs(
      avant,
      { ...avant, rtt: { ...avant.rtt, N: 3 } },
      { ...contexte, le: "2027-01-02T00:00:00Z", idCollaborateur: "1041" },
    );
    expect(l1[0]).toMatchObject({ compteur: "cet", periode: null, avant: 0, apres: 5 });
    const journal = [...l1, ...l2];
    expect(filtrerJournal(journal, {}).map((e) => e.idCollaborateur)).toEqual(["1041", "1052"]);
    expect(filtrerJournal(journal, { compteur: "cet" })).toHaveLength(1);
    expect(filtrerJournal(journal, { idCollaborateur: "1041" })[0]!.compteur).toBe("rtt");
  });
});
