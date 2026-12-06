import { describe, expect, it } from "vitest";
import {
  analyserCsv,
  decoderTexte,
  parseDate,
  parseIdentifiant,
  parseNombre,
  parseTauxTemps,
  remplacerLigne,
} from "./import-csv";

const COLONNES = [
  "id_collaborateur",
  "nom",
  "prenom",
  "email",
  "date_naissance",
  "date_embauche",
  "type_contrat",
  "code_service",
  "intitule_poste",
  "niveau_classification",
  "salaire_brut_mensuel",
  "taux_temps_travail",
  "solde_cp",
  "solde_rtt",
  "id_manager",
  "profil_acces",
  "niveau_formation",
  "competences_cles",
  "date_fin_contrat",
];
const ENTETE = COLONNES.join(";");

const ligne = (surcharges: Partial<Record<string, string>> = {}) => {
  const base: Record<string, string> = {
    id_collaborateur: "1001",
    nom: "DURAND",
    prenom: "Alice",
    email: "a.durand@exemple.fr",
    date_naissance: "1990-04-12",
    date_embauche: "2020-09-01",
    type_contrat: "CDI",
    code_service: "RH",
    intitule_poste: "Chargée RH",
    niveau_classification: "Cadre",
    salaire_brut_mensuel: "3200",
    taux_temps_travail: "1.0",
    solde_cp: "12,5",
    solde_rtt: "4",
    id_manager: "",
    profil_acces: "RH_ADMIN",
    niveau_formation: "Bac+5",
    competences_cles: "Excel|SIRH| Paie",
    date_fin_contrat: "",
    ...surcharges,
  };
  return COLONNES.map((c) => base[c]).join(";");
};
const csv = (...lignes: string[]) => [ENTETE, ...lignes].join("\n");

describe("import CSV : formats acceptés", () => {
  it("importe une ligne valide séparée par des points-virgules, avec les colonnes facultatives", () => {
    const r = analyserCsv(csv(ligne()));
    expect(r.erreurs).toEqual([]);
    expect(r.avertissements).toEqual([]);
    expect(r.collaborateurs).toHaveLength(1);
    expect(r.collaborateurs[0]).toMatchObject({
      id: "1001",
      soldeCp: 12.5,
      tauxTempsTravail: 100,
      niveauFormation: "Bac+5",
      competencesCles: ["Excel", "SIRH", "Paie"],
      dateFinContrat: null,
    });
  });

  it("accepte aussi un fichier séparé par des virgules, avec des dates JJ/MM/AAAA", () => {
    const texte = csv(ligne({ solde_cp: "12", date_naissance: "12/04/1990" })).replaceAll(";", ",");
    const r = analyserCsv(texte);
    expect(r.erreurs).toEqual([]);
    expect(r.collaborateurs[0]?.dateNaissance).toBe("1990-04-12");
  });

  it("n'exige pas les colonnes facultatives", () => {
    const sansFacultatives = COLONNES.slice(0, 16);
    const texte = [sansFacultatives.join(";"), ligne().split(";").slice(0, 16).join(";")].join(
      "\n",
    );
    const r = analyserCsv(texte);
    expect(r.colonnesManquantes).toEqual([]);
    expect(r.collaborateurs[0]?.competencesCles).toEqual([]);
  });

  it("lit l'UTF-8 et, à défaut, l'encodage d'Excel (Windows-1252) sans abîmer les accents", () => {
    expect(decoderTexte(new TextEncoder().encode("Employé"))).toBe("Employé");
    expect(decoderTexte(new Uint8Array([0x45, 0x6d, 0x70, 0x6c, 0x6f, 0x79, 0xe9]))).toBe(
      "Employé",
    );
  });

  it("accepte les 5 types de contrat", () => {
    const types = ["CDI", "CDD", "Alternance", "Stage", "Freelance"];
    const r = analyserCsv(
      csv(
        ...types.map((t, i) =>
          ligne({
            id_collaborateur: `${1001 + i}`,
            email: `p${i}@x.fr`,
            type_contrat: t,
            date_fin_contrat: "2027-06-30",
          }),
        ),
      ),
    );
    expect(r.collaborateurs.map((c) => c.typeContrat)).toEqual(types);
  });
});

describe("import CSV : règles de rejet (ligne écartée, les autres importées)", () => {
  it("refuse tout l'import si une colonne obligatoire manque", () => {
    const r = analyserCsv("id_collaborateur;nom\n1001;DURAND");
    expect(r.colonnesManquantes).toContain("email");
    expect(r.collaborateurs).toHaveLength(0);
  });

  it("rejette une valeur obligatoire vide, y compris classification et soldes", () => {
    for (const colonne of ["nom", "niveau_classification", "solde_cp", "solde_rtt"]) {
      const r = analyserCsv(csv(ligne({ [colonne]: "" })));
      expect(r.collaborateurs).toHaveLength(0);
      expect(r.erreurs[0]).toMatchObject({
        ligne: 2,
        colonne,
        message: "Valeur obligatoire manquante",
      });
    }
  });

  it("exige des identifiants entiers positifs", () => {
    expect(analyserCsv(csv(ligne({ id_collaborateur: "C001" }))).erreurs[0]?.colonne).toBe(
      "id_collaborateur",
    );
    expect(analyserCsv(csv(ligne({ id_manager: "M12" }))).erreurs[0]?.colonne).toBe("id_manager");
  });

  it("rejette une date impossible en rappelant la valeur fautive", () => {
    const r = analyserCsv(csv(ligne({ date_embauche: "2015-13-01" })));
    expect(r.erreurs[0]?.message).toContain("2015-13-01");
  });

  it("rejette un contrat inconnu en rappelant les valeurs autorisées", () => {
    const r = analyserCsv(csv(ligne({ type_contrat: "Interim" })));
    expect(r.erreurs[0]?.colonne).toBe("type_contrat");
    expect(r.erreurs[0]?.message).toContain("CDI, CDD, Alternance, Stage, Freelance");
  });

  it("n'accepte que les profils RH_ADMIN, MANAGER et COLLABORATEUR", () => {
    expect(analyserCsv(csv(ligne({ profil_acces: "MANAGER" }))).collaborateurs).toHaveLength(1);
    expect(analyserCsv(csv(ligne({ profil_acces: "DIRECTEUR" }))).erreurs[0]?.colonne).toBe(
      "profil_acces",
    );
  });

  it("rejette la seconde occurrence d'un identifiant ou d'un e-mail (sans tenir compte des majuscules)", () => {
    const r = analyserCsv(
      csv(
        ligne(),
        ligne({ email: "autre@x.fr" }),
        ligne({ id_collaborateur: "1002", email: "A.Durand@Exemple.fr" }),
      ),
    );
    expect(r.collaborateurs).toHaveLength(1);
    expect(r.erreurs.map((e) => [e.ligne, e.colonne])).toEqual([
      [3, "id_collaborateur"],
      [4, "email"],
    ]);
    expect(r.lignesRejetees).toBe(2);
  });

  it("compte une seule fois une ligne qui a plusieurs erreurs", () => {
    const r = analyserCsv(csv(ligne({ nom: "", type_contrat: "Interim" })));
    expect(r.erreurs).toHaveLength(2);
    expect(r.lignesRejetees).toBe(1);
  });

  it("rejette une ligne qui n'a pas le bon nombre de colonnes", () => {
    const r = analyserCsv(csv(ligne(), "1002;MARTIN;Paul"));
    expect(r.collaborateurs).toHaveLength(1);
    expect(r.erreurs[0]).toMatchObject({ ligne: 3 });
    expect(r.erreurs[0]?.message).toContain("Nombre de colonnes incorrect");
  });

  it("rejette une date de fin de contrat invalide", () => {
    expect(analyserCsv(csv(ligne({ date_fin_contrat: "31/02/2027" }))).erreurs[0]?.colonne).toBe(
      "date_fin_contrat",
    );
  });

  it("donne le vrai numéro de ligne même s'il y a des lignes vides", () => {
    const r = analyserCsv(
      [
        ENTETE,
        ligne(),
        "",
        ";;;",
        ligne({ id_collaborateur: "1002", email: "b@x.fr", nom: "" }),
      ].join("\n"),
    );
    expect(r.totalLignes).toBe(2);
    expect(r.erreurs[0]?.ligne).toBe(5);
  });
});

describe("import CSV : avertissements (ligne importée)", () => {
  it("importe sans manager quand le manager n'existe pas dans le fichier", () => {
    const r = analyserCsv(csv(ligne({ id_manager: "9999" })));
    expect(r.collaborateurs[0]?.idManager).toBeNull();
    expect(r.avertissements[0]).toMatchObject({ ligne: 2, colonne: "id_manager" });
  });

  it("importe sans manager quand la personne est son propre manager", () => {
    const r = analyserCsv(csv(ligne({ id_manager: "1001" })));
    expect(r.collaborateurs[0]?.idManager).toBeNull();
    expect(r.avertissements).toHaveLength(1);
  });

  it("garde le manager quand il apparaît plus loin dans le fichier", () => {
    const r = analyserCsv(
      csv(ligne({ id_manager: "1002" }), ligne({ id_collaborateur: "1002", email: "b@x.fr" })),
    );
    expect(r.collaborateurs[0]?.idManager).toBe("1002");
    expect(r.avertissements).toEqual([]);
  });

  it("ne rattache pas au manager dont la ligne a été rejetée", () => {
    const r = analyserCsv(
      csv(
        ligne({ id_manager: "1002" }),
        ligne({ id_collaborateur: "1002", email: "b@x.fr", nom: "" }),
      ),
    );
    expect(r.collaborateurs[0]?.idManager).toBeNull();
  });

  it("avertit pour un CDD ou un stage sans date de fin", () => {
    const r = analyserCsv(csv(ligne({ type_contrat: "CDD" })));
    expect(r.collaborateurs).toHaveLength(1);
    expect(r.avertissements[0]?.colonne).toBe("date_fin_contrat");
  });
});

describe("conversions", () => {
  it("lit les nombres à la française", () => {
    expect(parseNombre("2 500,50")).toBe(2500.5);
    expect(parseNombre("abc")).toBeNull();
  });

  it("convertit le temps de travail en pourcentage", () => {
    expect(parseTauxTemps("80")).toBe(80);
    expect(parseTauxTemps("0,8")).toBe(80);
    expect(parseTauxTemps("1.0")).toBe(100);
    expect(parseTauxTemps("80%")).toBe(80);
    expect(parseTauxTemps("120")).toBeNull();
  });

  it("lit les dates JJ/MM/AAAA et refuse les dates impossibles", () => {
    expect(parseDate("12/04/1990")).toBe("1990-04-12");
    expect(parseDate("1990-04-12")).toBe("1990-04-12");
    expect(parseDate("31/02/2020")).toBeNull();
  });

  it("lit les identifiants entiers", () => {
    expect(parseIdentifiant("01042")).toBe("1042");
    expect(parseIdentifiant("0")).toBeNull();
    expect(parseIdentifiant("10.5")).toBeNull();
  });
});

describe("import CSV : personnes non importées et correction à la main", () => {
  const fichier = csv(
    ligne(),
    ligne({
      id_collaborateur: "1002",
      prenom: "Marine",
      nom: "MULLER",
      email: "A.DURAND@exemple.fr",
    }),
    ligne({ id_collaborateur: "1003", email: "c@x.fr", type_contrat: "Interim", nom: "" }),
  );

  it("donne pour chaque personne non importée son identité, ses valeurs et toutes ses raisons", () => {
    const r = analyserCsv(fichier);
    expect(r.totalLignes - r.collaborateurs.length).toBe(2);
    expect(r.rejets.map((x) => [x.ligne, x.identite, x.problemes.length])).toEqual([
      [3, "Marine MULLER (1002)", 1],
      [4, "Alice (1003)", 2],
    ]);
    expect(r.rejets[0]?.valeurs?.["email"]).toBe("A.DURAND@exemple.fr");
  });

  it("indique la ligne et la personne qui ont déjà l'e-mail", () => {
    const r = analyserCsv(fichier);
    expect(r.rejets[0]?.problemes[0]?.message).toBe(
      "E-mail « a.durand@exemple.fr » déjà utilisé ligne 2 (Alice DURAND)",
    );
  });

  it("importe la personne après correction à la main, sans toucher aux autres lignes", () => {
    const avant = analyserCsv(fichier);
    const corrige = remplacerLigne(fichier, 3, {
      ...avant.rejets[0]!.valeurs!,
      email: "m.muller2@exemple.fr",
    });
    const apres = analyserCsv(corrige);
    expect(apres.collaborateurs.map((c) => c.id)).toEqual(["1001", "1002"]);
    expect(apres.collaborateurs[1]?.email).toBe("m.muller2@exemple.fr");
    expect(apres.rejets.map((x) => x.ligne)).toEqual([4]);
    expect(corrige.split("\n")[1]).toBe(fichier.split("\n")[1]);
  });

  it("garde le séparateur et les numéros de ligne, même avec des lignes vides", () => {
    const texte = [ENTETE, "", ligne({ nom: "" })].join("\n");
    const r = analyserCsv(texte);
    expect(r.rejets[0]?.ligne).toBe(3);
    const corrige = remplacerLigne(texte, 3, { ...r.rejets[0]!.valeurs!, nom: "DURAND" });
    expect(corrige.split("\n")[2]).toContain(";DURAND;");
    expect(analyserCsv(corrige).collaborateurs).toHaveLength(1);
  });

  it("garde les valeurs qui contiennent le séparateur", () => {
    const base = csv(ligne({ nom: "" }));
    const r = analyserCsv(base);
    const corrige = remplacerLigne(base, 2, {
      ...r.rejets[0]!.valeurs!,
      nom: "DURAND",
      intitule_poste: "Chargée RH; paie",
    });
    expect(analyserCsv(corrige).collaborateurs[0]?.intitulePoste).toBe("Chargée RH; paie");
  });
});
