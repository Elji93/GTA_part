// Recette minimale du socle GTA (cahier des charges, §5.5), jouée sur le vrai fichier CSV fictif.
// Ce test vérifie les règles métier. Les écrans, la base et la connexion se testent à la main
// (voir le plan de recette).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { analyserCsv, decoderTexte, remplacerLigne } from "@/lib/collaborateurs/import-csv";
import type { Collaborateur } from "@/lib/collaborateurs/types";
import {
  creerBrouillon,
  demandesATraiter,
  envoyer,
  valider,
  type Absence,
} from "@/lib/absences/demandes";
import {
  creerOrganigramme,
  peutTraiterDemande,
  peutVoirFiche,
  type Utilisateur,
} from "@/lib/droits";

// Chemin depuis la racine du projet (les tests sont lancés depuis la racine).
const fichier = readFileSync(resolve(process.cwd(), "src/test/fixtures/collaborateurs-cdc.csv"));
const resultat = analyserCsv(decoderTexte(new Uint8Array(fichier)));
const parId = new Map(resultat.collaborateurs.map((c) => [c.id, c]));
const organigramme = creerOrganigramme(resultat.collaborateurs);

function personne(id: string): Collaborateur {
  const c = parId.get(id);
  if (!c) throw new Error(`Collaborateur ${id} absent de l'import`);
  return c;
}
const utilisateur = (id: string): Utilisateur => ({ id, profil: personne(id).profilAcces });

describe("Recette GTA du cahier des charges (§5.5)", () => {
  // État partagé entre les étapes, comme dans la démonstration.
  let demande: Absence;
  let soldes = { soldeCp: 0, soldeRtt: 0 };

  it("1. le RH_ADMIN importe le CSV fourni : rapport d'import correct", () => {
    expect(resultat.colonnesManquantes).toEqual([]);
    expect(resultat.totalLignes).toBe(100);
    expect(resultat.collaborateurs).toHaveLength(98);
    expect(resultat.lignesRejetees).toBe(2);
    expect(resultat.erreurs.map((e) => [e.ligne, e.colonne])).toEqual([
      [39, "email"],
      [101, "email"],
    ]);
    expect(resultat.avertissements).toEqual([]);
    expect(personne("1001").niveauClassification).toBe("Employé N3"); // accents lus correctement
    expect(personne("1091").profilAcces).toBe("RH_ADMIN");
    // Les 2 personnes non importées sont identifiées, avec la ligne qui a déjà leur e-mail.
    expect(resultat.rejets.map((r) => r.identite)).toEqual([
      "Marine MULLER (1038)",
      "Emma GARCIA (1100)",
    ]);
    expect(resultat.rejets[0]?.problemes[0]?.message).toMatch(/déjà utilisé ligne 26 \(/);
  });

  it("1 bis. après correction à la main des 2 e-mails, les 100 collaborateurs sont importables", () => {
    // Décision de l'équipe (02/12/2026) : Marine MULLER → ma.muller@, Emma GARCIA → em.garcia@
    let texte = decoderTexte(new Uint8Array(fichier));
    for (const [ligne, email] of [
      [39, "ma.muller@entreprise.fr"],
      [101, "em.garcia@entreprise.fr"],
    ] as const) {
      const rejet = analyserCsv(texte).rejets.find((r) => r.ligne === ligne);
      texte = remplacerLigne(texte, ligne, { ...rejet!.valeurs!, email });
    }
    const corrige = analyserCsv(texte);
    expect(corrige.collaborateurs).toHaveLength(100);
    expect(corrige.rejets).toEqual([]);
    expect(corrige.avertissements).toEqual([]);
    const emails = new Map(corrige.collaborateurs.map((c) => [c.id, c.email]));
    expect(emails.get("1038")).toBe("ma.muller@entreprise.fr");
    expect(emails.get("1100")).toBe("em.garcia@entreprise.fr");
    expect(emails.get("1025")).toBe(resultat.collaborateurs.find((c) => c.id === "1025")?.email); // Mickael inchangé
  });

  it("2. un COLLABORATEUR pose 3 jours de CP : durée calculée, « En attente », solde inchangé", () => {
    const manon = personne("1052");
    soldes = { soldeCp: manon.soldeCp, soldeRtt: manon.soldeRtt };
    expect(soldes.soldeCp).toBe(16.2);

    const brouillon = creerBrouillon({
      id: "A1",
      idCollaborateur: manon.id,
      type: "CP",
      dateDebut: "2027-01-18",
      momentDebut: "MATIN",
      dateFin: "2027-01-20",
      momentFin: "SOIR",
      commentaire: "",
    });
    expect(brouillon.ok).toBe(true);
    if (!brouillon.ok) return;

    const envoi = envoyer(brouillon.valeur, { soldes, autresAbsences: [] });
    expect(envoi.ok).toBe(true);
    if (!envoi.ok) return;
    demande = envoi.valeur;

    expect(demande.duree).toBe(3);
    expect(demande.statut).toBe("EN_ATTENTE");
    expect(soldes.soldeCp).toBe(16.2);
  });

  it("3. son MANAGER voit la demande à traiter, un autre manager non", () => {
    const aTraiter = (id: string) =>
      demandesATraiter(utilisateur(id), [demande], parId).map((a) => a.id);
    expect(personne("1052").idManager).toBe("1043");
    expect(aTraiter("1043")).toEqual(["A1"]);
    expect(aTraiter("1046")).toEqual([]);
    expect(aTraiter("1052")).toEqual([]);
  });

  it("4. le MANAGER valide : le solde CP diminue de 3 jours, une seule fois", () => {
    expect(peutTraiterDemande(utilisateur("1043"), personne("1052"))).toBe(true);
    const validation = valider(demande, {
      soldes,
      autresAbsences: [],
      par: "1043",
      le: "2027-01-13T10:00:00Z",
    });
    expect(validation.ok).toBe(true);
    if (!validation.ok) return;
    expect(validation.valeur.absence.statut).toBe("VALIDEE");
    expect(validation.valeur.soldes.soldeCp).toBe(13.2);

    const doubleClic = valider(validation.valeur.absence, {
      soldes: validation.valeur.soldes,
      autresAbsences: [],
      par: "1043",
      le: "2027-01-13T10:00:01Z",
    });
    expect(doubleClic.ok).toBe(false);
  });

  it("5. le COLLABORATEUR ne peut pas ouvrir la fiche d'un collègue", () => {
    const manon = utilisateur("1052");
    expect(peutVoirFiche(manon, personne("1052"), organigramme)).toBe(true);
    expect(peutVoirFiche(manon, personne("1055"), organigramme)).toBe(false); // collègue de la même équipe
    expect(peutVoirFiche(manon, personne("1043"), organigramme)).toBe(false); // son propre manager
    // Les managers voient toute leur hiérarchie, jamais l'équipe d'un autre manager.
    expect(peutVoirFiche(utilisateur("1043"), personne("1052"), organigramme)).toBe(true);
    expect(peutVoirFiche(utilisateur("1094"), personne("1052"), organigramme)).toBe(true); // N+2
    expect(peutVoirFiche(utilisateur("1046"), personne("1052"), organigramme)).toBe(false);
  });
});
