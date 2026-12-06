// Suivi mois par mois des compteurs CP, RTT et CET : acquis, reste à acquérir, pris, en attente
// (décision D21). Calcul indicatif des DROITS THÉORIQUES ; les soldes réels restent ceux des
// compteurs (compteurs.ts), seuls modifiés par les validations et les ajustements RH.
//
// Hypothèses documentées :
// - CP : 25 jours ouvrés par période complète (= 30 jours ouvrables, C. trav. art. L3141-3),
//   soit 25/12 j par mois ; période du 1er juin au 31 mai (L3141-10). Un temps partiel acquiert
//   autant de CP qu'un temps plein (égalité de traitement, L3123-5).
// - RTT : droit annuel fixé par l'accord d'entreprise ; hypothèse 10 jours par année civile,
//   proratisé au taux de temps de travail.
// - CET : pas d'acquisition mensuelle (il est alimenté par épargne) : seules les prises comptent.
// - Un mois compte s'il est entièrement couvert par le contrat : embauche au plus tard le 1er,
//   fin de contrat au plus tôt le dernier jour du mois.
import type { Collaborateur } from "../collaborateurs/types";
import { ajouterJours } from "./calendrier";
import type { Absence, TypeAbsence } from "./demandes";
import { dureeAbsence } from "./periode";

export const DROITS_ANNUELS = { cp: 25, rtt: 10 } as const;

export const COMPTEURS_SUIVIS = ["cp", "rtt", "cet"] as const;
export type CompteurSuivi = (typeof COMPTEURS_SUIVIS)[number];

export const LIBELLES_COMPTEUR: Record<CompteurSuivi, string> = {
  cp: "Congés payés (CP)",
  rtt: "RTT",
  cet: "Compte épargne-temps (CET)",
};

const TYPE_DU_COMPTEUR: Record<CompteurSuivi, TypeAbsence> = {
  cp: "CP",
  rtt: "RTT",
  cet: "CONGE_CET",
};

export interface Mois {
  annee: number;
  mois: number; // 1 à 12
}

export interface LigneSuivi extends Mois {
  compte: boolean; // mois couvert par le contrat
  acquisDuMois: number | null; // null pour le CET
  acquisCumules: number | null; // depuis le début de la période, fin de mois incluse
  aAcquerir: number | null; // d'ici la fin de la période
  pris: number; // absences VALIDEES, partie comprise dans le mois
  enAttente: number; // demandes EN_ATTENTE, partie comprise dans le mois
}

const deuxChiffres = (n: number) => String(n).padStart(2, "0");
const premierJour = (m: Mois) => `${m.annee}-${deuxChiffres(m.mois)}-01`;
const dernierJour = (m: Mois) =>
  ajouterJours(
    m.mois === 12 ? `${m.annee + 1}-01-01` : `${m.annee}-${deuxChiffres(m.mois + 1)}-01`,
    -1,
  );

/** Les 12 mois de la période d'acquisition qui contient ce mois (CP : juin → mai ; RTT et CET : année civile). */
export function moisDeLaPeriode(compteur: CompteurSuivi, { annee, mois }: Mois): Mois[] {
  if (compteur !== "cp") return Array.from({ length: 12 }, (_, i) => ({ annee, mois: i + 1 }));
  const debut = mois >= 6 ? annee : annee - 1;
  return Array.from({ length: 12 }, (_, i) => {
    const m = 6 + i;
    return m <= 12 ? { annee: debut, mois: m } : { annee: debut + 1, mois: m - 12 };
  });
}

/** Libellé de la période : « juin 2026 → mai 2027 » ou « 2026 ». */
export function libellePeriode(compteur: CompteurSuivi, m: Mois) {
  const p = moisDeLaPeriode(compteur, m);
  return compteur === "cp" ? `juin ${p[0]!.annee} → mai ${p[11]!.annee}` : String(m.annee);
}

export function moisCouvert(
  personne: Pick<Collaborateur, "dateEmbauche" | "dateFinContrat">,
  m: Mois,
) {
  return (
    personne.dateEmbauche <= premierJour(m) &&
    (!personne.dateFinContrat || personne.dateFinContrat >= dernierJour(m))
  );
}

/** Droit annuel en centièmes de jour, proratisé pour les RTT. */
function droitAnnuelCentiemes(
  compteur: "cp" | "rtt",
  personne: Pick<Collaborateur, "tauxTempsTravail">,
) {
  const taux = compteur === "rtt" ? personne.tauxTempsTravail / 100 : 1;
  return DROITS_ANNUELS[compteur] * 100 * taux;
}

export function suiviMensuel(
  personne: Pick<Collaborateur, "id" | "dateEmbauche" | "dateFinContrat" | "tauxTempsTravail">,
  absences: Absence[],
  compteur: CompteurSuivi,
  moisChoisi: Mois,
): LigneSuivi[] {
  const periode = moisDeLaPeriode(compteur, moisChoisi);
  const type = TYPE_DU_COMPTEUR[compteur];
  const siennes = absences.filter((a) => a.idCollaborateur === personne.id && a.type === type);
  const couverts = periode.map((m) => moisCouvert(personne, m));
  const totalCouverts = couverts.filter(Boolean).length;
  // Cumul calculé directement à partir du nombre de mois : pas d'arrondi qui s'accumule.
  const cumul = (nbMois: number) =>
    compteur === "cet"
      ? 0
      : Math.round((nbMois * droitAnnuelCentiemes(compteur, personne)) / 12) / 100;

  let nbMois = 0;
  return periode.map((m, i) => {
    const avant = cumul(nbMois);
    if (couverts[i]) nbMois++;
    const debut = premierJour(m);
    const fin = dernierJour(m);
    const jours = (statut: Absence["statut"]) =>
      siennes
        .filter((a) => a.statut === statut)
        .reduce((n, a) => n + Math.round(dureeAbsence(a, debut, fin) * 2), 0) / 2;
    const acquis = compteur === "cet";
    return {
      ...m,
      compte: couverts[i]!,
      acquisDuMois: acquis ? null : Math.round((cumul(nbMois) - avant) * 100) / 100,
      acquisCumules: acquis ? null : cumul(nbMois),
      aAcquerir: acquis ? null : Math.round((cumul(totalCouverts) - cumul(nbMois)) * 100) / 100,
      pris: jours("VALIDEE"),
      enAttente: jours("EN_ATTENTE"),
    };
  });
}
