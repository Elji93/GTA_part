// Lecture et vérification du fichier CSV des collaborateurs (cahier des charges, §4.2).
// Chaque ligne est contrôlée : les lignes en erreur sont écartées, les autres sont importées.
import Papa from "papaparse";
import {
  COLONNES_CSV,
  PROFILS_ACCES,
  TYPES_CONTRAT,
  type Collaborateur,
  type ProfilAcces,
  type TypeContrat,
} from "./types";

export interface Probleme {
  ligne: number; // numéro de ligne dans le fichier (l'en-tête est la ligne 1)
  colonne?: string;
  message: string;
}

/** Une personne du fichier qui ne sera pas importée, avec les raisons, pour l'afficher et la corriger. */
export interface LigneRejetee {
  ligne: number;
  identite: string; // ex. « Marine MULLER (1038) », ou « Ligne 39 » si le nom est illisible
  valeurs: Record<string, string> | null; // valeurs lues par colonne ; null si la ligne est mal découpée
  problemes: Probleme[];
}

export interface ResultatImport {
  collaborateurs: Collaborateur[];
  erreurs: Probleme[];
  avertissements: Probleme[];
  colonnesManquantes: string[];
  totalLignes: number; // lignes de données non vides
  lignesRejetees: number; // une ligne avec plusieurs erreurs compte une seule fois
  rejets: LigneRejetee[]; // détail de chaque ligne rejetée, dans l'ordre du fichier
}

/* ---------- Petites fonctions de conversion ---------- */

function normaliserEntete(h: string) {
  return h
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[\s-]+/g, "_");
}

/** "2 500,50 €" → 2500.5 ; renvoie null si ce n'est pas un nombre. */
export function parseNombre(valeur: string): number | null {
  const v = valeur.replace(/[\s\u00a0\u202f€%]/g, "").replace(",", ".");
  if (v === "" || !/^-?\d+(\.\d+)?$/.test(v)) return null;
  return Number(v);
}

/** Taux de temps de travail en % : "80", "80%", "0,8" et "0.8" donnent tous 80. */
export function parseTauxTemps(valeur: string): number | null {
  const n = parseNombre(valeur);
  if (n === null) return null;
  const pct = n > 0 && n <= 1 ? n * 100 : n;
  if (pct <= 0 || pct > 100) return null;
  return Math.round(pct * 100) / 100;
}

/** Accepte AAAA-MM-JJ ou JJ/MM/AAAA et renvoie AAAA-MM-JJ, ou null si la date n'existe pas. */
export function parseDate(valeur: string): string | null {
  const v = valeur.trim();
  let a: number, m: number, j: number;
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v);
  if (match) {
    [a, m, j] = [Number(match[1]), Number(match[2]), Number(match[3])];
  } else {
    match = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/.exec(v);
    if (!match) return null;
    [j, m, a] = [Number(match[1]), Number(match[2]), Number(match[3])];
  }
  const d = new Date(Date.UTC(a, m - 1, j));
  if (d.getUTCFullYear() !== a || d.getUTCMonth() !== m - 1 || d.getUTCDate() !== j) return null;
  return d.toISOString().slice(0, 10);
}

/** Identifiant : entier positif. "01042" devient "1042" ; renvoie null sinon. */
export function parseIdentifiant(valeur: string): string | null {
  const v = valeur.trim();
  if (!/^\d+$/.test(v)) return null;
  const n = Number(v);
  if (n <= 0 || !Number.isSafeInteger(n)) return null;
  return String(n);
}

/** "cdi" ou "Cdi" → "CDI". */
export function normaliserTypeContrat(valeur: string): TypeContrat | null {
  const v = valeur.trim().toLowerCase();
  return TYPES_CONTRAT.find((t) => t.toLowerCase() === v) ?? null;
}

/** "rh admin" ou "Rh_Admin" → "RH_ADMIN". */
export function normaliserProfil(valeur: string): ProfilAcces | null {
  const v = valeur
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
  return PROFILS_ACCES.find((p) => p === v) ?? null;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Colonnes qui ne peuvent pas être vides (id_manager est vide pour la direction). */
const OBLIGATOIRES_NON_VIDES = COLONNES_CSV.filter((c) => c !== "id_manager");

/* ---------- Analyse complète du fichier ---------- */

export function analyserCsv(texte: string): ResultatImport {
  // Sans en-tête automatique : chaque élément de `lignes` correspond à une ligne du fichier,
  // vides comprises, ce qui donne le vrai numéro de ligne (index + 1).
  // Limite : un champ entre guillemets contenant un retour à la ligne décale la numérotation.
  const lecture = Papa.parse<string[]>(texte.replace(/^\uFEFF/, ""), {
    header: false,
    skipEmptyLines: false,
    delimitersToGuess: [";", ","],
  });
  const lignes = lecture.data;
  const entetes = (lignes[0] ?? []).map(normaliserEntete);
  const colonnesManquantes = COLONNES_CSV.filter((c) => !entetes.includes(c));
  const estVide = (cellules: string[]) => cellules.every((c) => c.trim() === "");
  const totalLignes = lignes.slice(1).filter((l) => !estVide(l)).length;

  if (colonnesManquantes.length > 0) {
    return {
      collaborateurs: [],
      erreurs: [],
      avertissements: [],
      colonnesManquantes,
      totalLignes,
      lignesRejetees: 0,
      rejets: [],
    };
  }

  // Lignes que la lecture n'a pas su découper correctement (guillemets mal fermés…).
  const lignesMalFormees = new Map<number, string>();
  lecture.errors.forEach((e) => {
    if (e.row !== undefined && e.row > 0 && e.type === "Quotes") {
      lignesMalFormees.set(e.row, "Ligne mal formée : guillemets mal fermés");
    }
  });

  const erreurs: Probleme[] = [];
  const avertissements: Probleme[] = [];
  const rejets: LigneRejetee[] = [];
  const acceptes: { collaborateur: Collaborateur; ligne: number }[] = [];
  // Pour chaque identifiant et e-mail déjà accepté : la ligne et la personne concernées.
  const idsAcceptes = new Map<string, string>();
  const emailsAcceptes = new Map<string, string>();
  const rejeter = (
    ligne: number,
    identite: string,
    valeurs: LigneRejetee["valeurs"],
    problemes: Probleme[],
  ) => {
    erreurs.push(...problemes);
    rejets.push({ ligne, identite, valeurs, problemes });
  };

  lignes.forEach((cellules, index) => {
    if (index === 0 || estVide(cellules)) return;
    const ligne = index + 1;

    const malFormee = lignesMalFormees.get(index);
    if (malFormee) {
      rejeter(ligne, `Ligne ${ligne}`, null, [{ ligne, message: malFormee }]);
      return;
    }
    if (cellules.length !== entetes.length) {
      const message = `Nombre de colonnes incorrect : ${cellules.length} au lieu de ${entetes.length}`;
      rejeter(ligne, `Ligne ${ligne}`, null, [{ ligne, message }]);
      return;
    }

    const val = (c: string) => {
      const i = entetes.indexOf(c);
      return i === -1 ? "" : (cellules[i] ?? "").trim();
    };
    const erreursLigne: Probleme[] = [];
    const erreur = (colonne: string, message: string) =>
      erreursLigne.push({ ligne, colonne, message });

    const vides = new Set<string>(OBLIGATOIRES_NON_VIDES.filter((c) => val(c) === ""));
    vides.forEach((c) => erreur(c, "Valeur obligatoire manquante"));
    // Contrôle de format seulement quand la valeur est renseignée (sinon l'erreur est déjà notée).
    const renseigne = (c: string) => !vides.has(c);

    const id = parseIdentifiant(val("id_collaborateur"));
    if (renseigne("id_collaborateur")) {
      if (!id)
        erreur(
          "id_collaborateur",
          `Identifiant « ${val("id_collaborateur")} » invalide (entier positif attendu)`,
        );
      else if (idsAcceptes.has(id))
        erreur("id_collaborateur", `Identifiant « ${id} » déjà utilisé ${idsAcceptes.get(id)}`);
    }

    const email = val("email").toLowerCase();
    if (renseigne("email")) {
      if (!EMAIL_REGEX.test(email)) erreur("email", `Adresse e-mail invalide « ${val("email")} »`);
      else if (emailsAcceptes.has(email))
        erreur("email", `E-mail « ${email} » déjà utilisé ${emailsAcceptes.get(email)}`);
    }

    const dateNaissance = parseDate(val("date_naissance"));
    if (renseigne("date_naissance") && !dateNaissance) {
      erreur(
        "date_naissance",
        `Date invalide « ${val("date_naissance")} » (AAAA-MM-JJ ou JJ/MM/AAAA)`,
      );
    }
    const dateEmbauche = parseDate(val("date_embauche"));
    if (renseigne("date_embauche") && !dateEmbauche) {
      erreur(
        "date_embauche",
        `Date invalide « ${val("date_embauche")} » (AAAA-MM-JJ ou JJ/MM/AAAA)`,
      );
    }
    if (dateNaissance && dateEmbauche && dateEmbauche <= dateNaissance) {
      erreur("date_embauche", "La date d'embauche est avant la date de naissance");
    }

    const typeContrat = normaliserTypeContrat(val("type_contrat"));
    if (renseigne("type_contrat") && !typeContrat) {
      erreur(
        "type_contrat",
        `Contrat « ${val("type_contrat")} » inconnu (attendu : ${TYPES_CONTRAT.join(", ")})`,
      );
    }

    const salaire = parseNombre(val("salaire_brut_mensuel"));
    if (renseigne("salaire_brut_mensuel") && (salaire === null || salaire < 0)) {
      erreur("salaire_brut_mensuel", `Salaire invalide « ${val("salaire_brut_mensuel")} »`);
    }

    const taux = parseTauxTemps(val("taux_temps_travail"));
    if (renseigne("taux_temps_travail") && taux === null) {
      erreur(
        "taux_temps_travail",
        `Taux invalide « ${val("taux_temps_travail")} » (entre 1 et 100 %)`,
      );
    }

    const soldeCp = parseNombre(val("solde_cp"));
    if (renseigne("solde_cp") && (soldeCp === null || soldeCp < 0)) {
      erreur("solde_cp", `Solde CP invalide « ${val("solde_cp")} » (nombre positif attendu)`);
    }
    const soldeRtt = parseNombre(val("solde_rtt"));
    if (renseigne("solde_rtt") && (soldeRtt === null || soldeRtt < 0)) {
      erreur("solde_rtt", `Solde RTT invalide « ${val("solde_rtt")} » (nombre positif attendu)`);
    }

    const idManager = val("id_manager") === "" ? null : parseIdentifiant(val("id_manager"));
    if (val("id_manager") !== "" && !idManager) {
      erreur(
        "id_manager",
        `Identifiant de manager « ${val("id_manager")} » invalide (entier positif attendu)`,
      );
    }

    const profil = normaliserProfil(val("profil_acces"));
    if (renseigne("profil_acces") && !profil) {
      erreur(
        "profil_acces",
        `Profil « ${val("profil_acces")} » inconnu (attendu : ${PROFILS_ACCES.join(", ")})`,
      );
    }

    const dateFinContrat =
      val("date_fin_contrat") === "" ? null : parseDate(val("date_fin_contrat"));
    if (val("date_fin_contrat") !== "" && !dateFinContrat) {
      erreur(
        "date_fin_contrat",
        `Date invalide « ${val("date_fin_contrat")} » (AAAA-MM-JJ ou JJ/MM/AAAA)`,
      );
    }

    if (erreursLigne.length > 0) {
      const valeurs = Object.fromEntries(entetes.map((h, i) => [h, (cellules[i] ?? "").trim()]));
      const nomComplet = [val("prenom"), val("nom")].filter(Boolean).join(" ");
      const identite = nomComplet
        ? `${nomComplet}${val("id_collaborateur") ? ` (${val("id_collaborateur")})` : ""}`
        : `Ligne ${ligne}`;
      rejeter(ligne, identite, valeurs, erreursLigne);
      return;
    }

    if ((typeContrat === "CDD" || typeContrat === "Stage") && !dateFinContrat) {
      avertissements.push({
        ligne,
        colonne: "date_fin_contrat",
        message: `${typeContrat} sans date de fin de contrat`,
      });
    }

    const reference = `ligne ${ligne} (${val("prenom")} ${val("nom")})`;
    idsAcceptes.set(id!, reference);
    emailsAcceptes.set(email, reference);
    acceptes.push({
      ligne,
      collaborateur: {
        id: id!,
        nom: val("nom"),
        prenom: val("prenom"),
        email,
        dateNaissance: dateNaissance!,
        dateEmbauche: dateEmbauche!,
        typeContrat: typeContrat!,
        codeService: val("code_service").toUpperCase(),
        intitulePoste: val("intitule_poste"),
        niveauClassification: val("niveau_classification"),
        salaireBrutMensuel: salaire!,
        tauxTempsTravail: taux!,
        soldeCp: soldeCp!,
        soldeRtt: soldeRtt!,
        idManager,
        profilAcces: profil!,
        niveauFormation: val("niveau_formation") || null,
        competencesCles: val("competences_cles")
          .split("|")
          .map((c) => c.trim())
          .filter(Boolean),
        dateFinContrat,
      },
    });
  });

  // Une fois toutes les lignes lues : chaque manager doit exister parmi les lignes acceptées.
  // Sinon, le collaborateur est importé sans manager.
  acceptes.forEach(({ collaborateur: c, ligne }) => {
    if (!c.idManager) return;
    if (c.idManager === c.id) {
      avertissements.push({
        ligne,
        colonne: "id_manager",
        message: "Indiqué comme son propre manager : importé sans manager",
      });
      c.idManager = null;
    } else if (!idsAcceptes.has(c.idManager)) {
      avertissements.push({
        ligne,
        colonne: "id_manager",
        message: `Manager « ${c.idManager} » introuvable : importé sans manager`,
      });
      c.idManager = null;
    }
  });

  avertissements.sort((a, b) => a.ligne - b.ligne);
  return {
    collaborateurs: acceptes.map((a) => a.collaborateur),
    erreurs,
    avertissements,
    colonnesManquantes: [],
    totalLignes,
    lignesRejetees: rejets.length,
    rejets,
  };
}

/**
 * Correction à la main : renvoie le texte du fichier avec une ligne remplacée par de nouvelles valeurs
 * (par colonne, avec les noms de colonnes normalisés). Les autres lignes, le séparateur et la numérotation
 * ne changent pas : il suffit de relancer analyserCsv sur le résultat.
 */
export function remplacerLigne(
  texte: string,
  ligne: number,
  valeurs: Record<string, string>,
): string {
  const lecture = Papa.parse<string[]>(texte.replace(/^\uFEFF/, ""), {
    header: false,
    skipEmptyLines: false,
    delimitersToGuess: [";", ","],
  });
  const lignes = lecture.data;
  const entetes = (lignes[0] ?? []).map(normaliserEntete);
  if (ligne < 2 || ligne > lignes.length)
    throw new Error(`Ligne ${ligne} introuvable dans le fichier`);
  lignes[ligne - 1] = entetes.map((h) => valeurs[h] ?? "");
  return Papa.unparse(lignes, { delimiter: lecture.meta.delimiter, newline: "\n" });
}

/** Décode le contenu du fichier : UTF-8 si possible, sinon l'encodage d'Excel (Windows-1252). */
export function decoderTexte(octets: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(octets);
  } catch {
    return new TextDecoder("windows-1252").decode(octets);
  }
}

/** Lit le fichier choisi dans la page d'import. */
export async function lireFichierTexte(fichier: File): Promise<string> {
  return decoderTexte(new Uint8Array(await fichier.arrayBuffer()));
}
