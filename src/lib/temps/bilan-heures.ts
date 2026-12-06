// Heures supplémentaires et complémentaires dans le tableau de bord RH (D36) : par période,
// par service, par personne, et suivi du contingent annuel de 220 heures.
import type { Collaborateur } from "../collaborateurs/types";
import type { Absence } from "../absences/demandes";
import { CONTINGENT_ANNUEL } from "./heures";
import { dimancheDe, type FeuilleTemps } from "./feuilles";
import { contingentAnnuel, heuresDeLaFeuille } from "./paie";

const arrondi = (n: number) => Math.round(n * 100) / 100;

export interface LigneHeures {
  personne: Collaborateur;
  hs25: number;
  hs50: number;
  hc10: number;
  hc25: number;
  total: number;
}

export function bilanHeures(
  personnes: Collaborateur[],
  absences: Absence[],
  feuilles: FeuilleTemps[],
  debut: string,
  fin: string,
  typesTempsEffectif: readonly string[],
) {
  const parPersonne: LigneHeures[] = [];
  for (const p of personnes) {
    const siennes = absences.filter((a) => a.idCollaborateur === p.id);
    const l = { personne: p, hs25: 0, hs50: 0, hc10: 0, hc25: 0, total: 0 };
    feuilles
      .filter(
        (f) =>
          f.idCollaborateur === p.id &&
          f.statut === "VALIDEE" &&
          dimancheDe(f) >= debut &&
          dimancheDe(f) <= fin,
      )
      .forEach((f) => {
        const h = heuresDeLaFeuille(f, siennes, p.tauxTempsTravail, typesTempsEffectif);
        l.hs25 += h.HS25;
        l.hs50 += h.HS50;
        l.hc10 += h.HC10;
        l.hc25 += h.HC25;
      });
    l.total = arrondi(l.hs25 + l.hs50 + l.hc10 + l.hc25);
    if (l.total > 0)
      parPersonne.push({
        ...l,
        hs25: arrondi(l.hs25),
        hs50: arrondi(l.hs50),
        hc10: arrondi(l.hc10),
        hc25: arrondi(l.hc25),
      });
  }
  const somme = (c: keyof Omit<LigneHeures, "personne">) =>
    arrondi(parPersonne.reduce((n, l) => n + l[c], 0));
  const services = new Map<string, number>();
  parPersonne.forEach((l) =>
    services.set(
      l.personne.codeService,
      arrondi((services.get(l.personne.codeService) ?? 0) + l.total),
    ),
  );
  const ids = new Set(personnes.map((p) => p.id));
  return {
    hs25: somme("hs25"),
    hs50: somme("hs50"),
    hc10: somme("hc10"),
    hc25: somme("hc25"),
    total: somme("total"),
    personnesConcernees: parPersonne.length,
    enAttente: feuilles.filter((f) => f.statut === "EN_ATTENTE" && ids.has(f.idCollaborateur))
      .length,
    parService: [...services.entries()]
      .map(([service, total]) => ({ service, total }))
      .sort((a, b) => b.total - a.total),
    parPersonne: parPersonne.sort((a, b) => b.total - a.total),
  };
}

/** Personnes proches (80 % et plus) ou au-delà du contingent annuel de 220 h. */
export function alertesContingent(
  annee: number,
  personnes: Collaborateur[],
  absences: Absence[],
  feuilles: FeuilleTemps[],
  typesTempsEffectif: readonly string[],
) {
  return personnes
    .map((p) => ({
      personne: p,
      ...contingentAnnuel(
        annee,
        p.id,
        p.tauxTempsTravail,
        absences.filter((a) => a.idCollaborateur === p.id),
        feuilles,
        typesTempsEffectif,
      ),
    }))
    .filter((c) => c.total >= CONTINGENT_ANNUEL * 0.8)
    .sort((a, b) => b.total - a.total);
}
