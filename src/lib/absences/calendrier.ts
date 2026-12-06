// Calendrier français : dates au format AAAA-MM-JJ, jours fériés et jours ouvrés.
// Toutes les dates sont manipulées en UTC pour éviter les décalages de fuseau horaire.
//
// Calendrier PARAMÉTRABLE par les RH (décision D23) :
// - un jour férié légal peut être TRAVAILLÉ dans l'entreprise, sauf le 1er mai, seul jour férié
//   obligatoirement chômé (C. trav., art. L3133-4) ; les autres sont chômés selon l'accord ou l'usage ;
// - des jours chômés propres à l'entreprise peuvent être AJOUTÉS (pont, Alsace-Moselle…) ;
// - journée de solidarité (C. trav., art. L3133-7 à L3133-12), par année : fractionnée (PAR DÉFAUT :
//   7 heures réparties, sans effet sur le calendrier, ce qui garde tous les jours fériés hors du
//   décompte comme l'exige le CDC §5.3), lundi de Pentecôte travaillé, autre jour férié travaillé
//   (sauf 1er mai), ou jour de RTT retiré.
// Les paramètres sont gardés dans le module (definirParametresCalendrier) : la page les charge
// avant d'afficher quoi que ce soit, puis tous les calculs de durée les utilisent.

const versDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const versIso = (d: Date) => d.toISOString().slice(0, 10);

/** La chaîne est-elle une date AAAA-MM-JJ qui existe ? */
export function estDateValide(iso: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(iso) &&
    !Number.isNaN(versDate(iso).getTime()) &&
    versIso(versDate(iso)) === iso
  );
}

export function ajouterJours(iso: string, jours: number) {
  const d = versDate(iso);
  d.setUTCDate(d.getUTCDate() + jours);
  return versIso(d);
}

/** Lundi de la semaine qui contient cette date. */
export function lundiDeLaSemaine(iso: string) {
  const jour = versDate(iso).getUTCDay(); // 0 = dimanche
  return ajouterJours(iso, jour === 0 ? -6 : 1 - jour);
}

/** Date du dimanche de Pâques (algorithme de Meeus pour le calendrier grégorien). */
export function dimancheDePaques(annee: number) {
  const a = annee % 19;
  const b = Math.floor(annee / 100);
  const c = annee % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mois = Math.floor((h + l - 7 * m + 114) / 31);
  const jour = ((h + l - 7 * m + 114) % 31) + 1;
  return `${annee}-${String(mois).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;
}

const cacheFeries = new Map<number, Set<string>>();

/**
 * Les 11 jours fériés de France métropolitaine pour une année, triés.
 * Simplification : les jours fériés propres à l'Alsace-Moselle ne sont pas comptés.
 */
export function joursFeries(annee: number): string[] {
  const paques = dimancheDePaques(annee);
  const fixes = ["01-01", "05-01", "05-08", "07-14", "08-15", "11-01", "11-11", "12-25"].map(
    (md) => `${annee}-${md}`,
  );
  const mobiles = [
    ajouterJours(paques, 1), // lundi de Pâques
    ajouterJours(paques, 39), // Ascension
    ajouterJours(paques, 50), // lundi de Pentecôte
  ];
  return [...fixes, ...mobiles].sort();
}

export function estFerie(iso: string) {
  const annee = Number(iso.slice(0, 4));
  let feries = cacheFeries.get(annee);
  if (!feries) {
    feries = new Set(joursFeries(annee));
    cacheFeries.set(annee, feries);
  }
  return feries.has(iso);
}

/* ---------- Paramètres de l'entreprise ---------- */

export const MODES_SOLIDARITE = ["LUNDI_PENTECOTE", "AUTRE_FERIE", "RTT", "FRACTIONNEE"] as const;
export type ModeSolidarite = (typeof MODES_SOLIDARITE)[number];

export const LIBELLES_SOLIDARITE: Record<ModeSolidarite, string> = {
  LUNDI_PENTECOTE: "Lundi de Pentecôte travaillé",
  AUTRE_FERIE: "Autre jour férié travaillé",
  RTT: "Un jour de RTT retiré",
  FRACTIONNEE: "Fractionnée (7 heures réparties dans l'année)",
};

export interface Solidarite {
  mode: ModeSolidarite;
  date?: string | undefined; // jour férié travaillé, pour le mode AUTRE_FERIE
  appliqueeLe?: string | undefined; // mode RTT : date à laquelle les RTT ont été retirés (une seule fois)
}

export interface ParametresCalendrier {
  feriesTravailles: string[]; // jours fériés légaux travaillés dans l'entreprise (jamais le 1er mai)
  joursChomesAjoutes: { date: string; nom: string }[]; // jours chômés propres à l'entreprise
  solidarite: Record<string, Solidarite>; // par année ; absente = fractionnée (aucun férié travaillé)
}

export const PARAMETRES_PAR_DEFAUT: ParametresCalendrier = {
  feriesTravailles: [],
  joursChomesAjoutes: [],
  solidarite: {},
};

let parametres: ParametresCalendrier = PARAMETRES_PAR_DEFAUT;

export function definirParametresCalendrier(p: ParametresCalendrier) {
  parametres = p;
}

export function parametresCalendrier() {
  return parametres;
}

const premierMai = (iso: string) => iso.slice(5) === "05-01";

/** Journée de solidarité de l'année et, si c'est un jour férié travaillé, sa date. */
export function journeeSolidarite(annee: number): Solidarite & { jourTravaille: string | null } {
  const s = parametres.solidarite[String(annee)] ?? { mode: "FRACTIONNEE" };
  const jourTravaille =
    s.mode === "LUNDI_PENTECOTE"
      ? ajouterJours(dimancheDePaques(annee), 50)
      : s.mode === "AUTRE_FERIE" && s.date && !premierMai(s.date)
        ? s.date
        : null;
  return { ...s, jourTravaille };
}

/** Erreur dans les paramètres saisis par les RH, ou null. */
export function erreurParametres(p: ParametresCalendrier): string | null {
  if (p.feriesTravailles.some(premierMai))
    return "Le 1er mai est le seul jour férié obligatoirement chômé : il ne peut pas être travaillé";
  const nonFerie = p.feriesTravailles.find((d) => !estFerie(d));
  if (nonFerie) return `Le ${nonFerie} n'est pas un jour férié`;
  for (const j of p.joursChomesAjoutes) {
    if (!estDateValide(j.date)) return `Date invalide : ${j.date}`;
    if (!j.nom.trim()) return `Donnez un nom au jour chômé du ${j.date}`;
  }
  for (const [annee, s] of Object.entries(p.solidarite)) {
    if (s.mode !== "AUTRE_FERIE") continue;
    if (!s.date || !estFerie(s.date) || s.date.slice(0, 4) !== annee)
      return `Journée de solidarité ${annee} : choisissez un jour férié de ${annee}`;
    if (premierMai(s.date)) return "La journée de solidarité ne peut pas être le 1er mai";
  }
  return null;
}

/** Jour chômé dans l'entreprise : férié non travaillé, ou jour chômé ajouté. */
export function estChome(iso: string) {
  if (parametres.joursChomesAjoutes.some((j) => j.date === iso)) return true;
  if (!estFerie(iso)) return false;
  if (premierMai(iso)) return true;
  if (parametres.feriesTravailles.includes(iso)) return false;
  return journeeSolidarite(Number(iso.slice(0, 4))).jourTravaille !== iso;
}

/**
 * Nom du jour férié ou chômé, ou null. Un jour férié travaillé garde son nom, avec la mention
 * « travaillé » (ou « journée de solidarité »).
 */
export function nomFerie(iso: string): string | null {
  const ajoute = parametres.joursChomesAjoutes.find((j) => j.date === iso);
  if (ajoute) return `${ajoute.nom} (jour chômé de l'entreprise)`;
  const nom = nomFerieLegal(iso);
  if (!nom || estChome(iso)) return nom;
  return journeeSolidarite(Number(iso.slice(0, 4))).jourTravaille === iso
    ? `${nom} (journée de solidarité, travaillé)`
    : `${nom} (travaillé dans l'entreprise)`;
}

/** Nom du jour férié légal, ou null si la date n'est pas fériée. */
export function nomFerieLegal(iso: string): string | null {
  if (!estFerie(iso)) return null;
  const annee = Number(iso.slice(0, 4));
  const paques = dimancheDePaques(annee);
  const noms: Record<string, string> = {
    [`${annee}-01-01`]: "Jour de l'an",
    [ajouterJours(paques, 1)]: "Lundi de Pâques",
    [`${annee}-05-01`]: "Fête du Travail",
    [`${annee}-05-08`]: "Victoire 1945",
    [ajouterJours(paques, 39)]: "Ascension",
    [ajouterJours(paques, 50)]: "Lundi de Pentecôte",
    [`${annee}-07-14`]: "Fête nationale",
    [`${annee}-08-15`]: "Assomption",
    [`${annee}-11-01`]: "Toussaint",
    [`${annee}-11-11`]: "Armistice 1918",
    [`${annee}-12-25`]: "Noël",
  };
  return noms[iso] ?? "Jour férié";
}

/** Jour ouvré : du lundi au vendredi, hors jour chômé (férié non travaillé ou jour ajouté). */
export function estJourOuvre(iso: string) {
  const jour = versDate(iso).getUTCDay();
  return jour !== 0 && jour !== 6 && !estChome(iso);
}

/** Retrait de RTT pour la journée de solidarité : 1 jour à temps plein, au prorata sinon (L3133-10). */
export function retraitSolidarite(tauxTempsTravail: number) {
  return Math.round(tauxTempsTravail) / 100;
}

/** Date du jour en France (fuseau Europe/Paris), au format AAAA-MM-JJ. */
export function aujourdhuiParis(maintenant: Date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(maintenant);
}
