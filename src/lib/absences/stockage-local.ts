// Mémoire TEMPORAIRE des absences et des compteurs, dans le navigateur, en attendant la base Lovable Cloud.
// Utilisée uniquement par la page /absences en mode développement : les données ne sont pas partagées
// entre utilisateurs et disparaissent si le navigateur est vidé.
import { useCallback, useEffect, useState } from "react";
import { PARAMETRES_PAR_DEFAUT, type ParametresCalendrier } from "./calendrier";
import { compteursInitiaux, type Compteurs } from "./compteurs";
import type { Delegation } from "./delegations";
import type { Absence, Soldes } from "./demandes";
import type { EntreeJournal } from "./journal-compteurs";
import type { EntreeHistoriqueHeures, FeuilleTemps } from "../temps/feuilles";
import { codesParDefaut, type CompteurPaie } from "../temps/paie";

const CLE = "sirh.gta.v1";

export interface DonneesGta {
  absences: Absence[];
  compteurs: Record<string, Compteurs>; // compteurs modifiés (validations, ajustements RH), par id_collaborateur
  delegations: Delegation[]; // délégations manuelles (D25)
  delegationsParDefaut: Record<string, string>; // idManager → délégataire automatique pendant ses absences
  journalCompteurs: EntreeJournal[]; // qui a modifié quel compteur (D27)
  notificationsLues: Record<string, string[]>; // par utilisateur : clés des notifications lues (D26)
  parametresCalendrier: ParametresCalendrier; // jours fériés et journée de solidarité (D23)
  feuillesTemps: FeuilleTemps[]; // feuilles de temps hebdomadaires (D34)
  historiqueHeures: EntreeHistoriqueHeures[]; // envois, validations, refus, modifications (RH seulement)
  codesPaie: Record<CompteurPaie, string>; // code rubrique de paie de chaque compteur (D35)
  typesTempsEffectif: string[]; // absences assimilées à du temps de travail effectif (vide = règle légale)
}

const VIDE: DonneesGta = {
  absences: [],
  compteurs: {},
  delegations: [],
  delegationsParDefaut: {},
  journalCompteurs: [],
  notificationsLues: {},
  parametresCalendrier: PARAMETRES_PAR_DEFAUT,
  feuillesTemps: [],
  historiqueHeures: [],
  codesPaie: codesParDefaut(),
  typesTempsEffectif: [],
};

function lire(): DonneesGta {
  try {
    const brut = window.localStorage.getItem(CLE);
    if (!brut) return VIDE;
    const lu = JSON.parse(brut) as Partial<DonneesGta> & { soldes?: Record<string, Soldes> };
    const compteurs = { ...(lu.compteurs ?? {}) };
    // Ancienne version : un simple total par personne, converti en compteurs détaillés.
    Object.entries(lu.soldes ?? {}).forEach(([id, s]) => {
      compteurs[id] ??= compteursInitiaux(s);
    });
    return {
      ...VIDE,
      ...lu,
      absences: lu.absences ?? [],
      compteurs,
      parametresCalendrier: { ...PARAMETRES_PAR_DEFAUT, ...lu.parametresCalendrier },
      codesPaie: { ...codesParDefaut(), ...lu.codesPaie },
    };
  } catch {
    return VIDE;
  }
}

export function useGtaLocale() {
  const [donnees, setDonnees] = useState<DonneesGta>(VIDE);
  const [charge, setCharge] = useState(false);

  useEffect(() => {
    setDonnees(lire());
    setCharge(true);
  }, []);

  const modifier = useCallback((changement: (d: DonneesGta) => DonneesGta) => {
    setDonnees((actuelles) => {
      const nouvelles = changement(actuelles);
      try {
        window.localStorage.setItem(CLE, JSON.stringify(nouvelles));
      } catch {
        // Stockage indisponible (navigation privée…) : les données restent en mémoire pour cette visite.
      }
      return nouvelles;
    });
  }, []);

  return { donnees, charge, modifier };
}
