// Mémoire de l'application : la liste des collaborateurs importés et l'historique des imports.
// Étape 1 : enregistrée dans le navigateur. Étape 2 : elle passera dans la base de données.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ajouterImport, supprimerDernierImport, type ImportEnregistre } from "./historique-imports";
import type { Collaborateur } from "./types";

// v2 : identifiants entiers et colonnes facultatives. Les données v1 ne sont pas relues.
const CLE_STOCKAGE = "sirh.collaborateurs.v2";
const ANCIENNE_CLE = "sirh.collaborateurs.v1";

interface Donnees {
  collaborateurs: Collaborateur[];
  dateImport: string | null;
  historique: ImportEnregistre[];
}

export interface InfosImport {
  fichier: string;
  rejetes?: number;
  corrigees?: number;
}

interface EtatCollaborateurs {
  collaborateurs: Collaborateur[];
  charge: boolean; // false tant que le navigateur n'a pas relu les données
  dateImport: string | null;
  historique: ImportEnregistre[]; // le plus récent d'abord
  parId: (id: string | null) => Collaborateur | undefined;
  /** Enregistre un import : la liste remplace l'actuelle, qui est gardée dans l'historique. */
  remplacer: (liste: Collaborateur[], infos: InfosImport) => void;
  /** Supprime le dernier import et rétablit la liste d'avant. Renvoie l'import supprimé. */
  supprimerDernier: () => ImportEnregistre | null;
}

const Contexte = createContext<EtatCollaborateurs | null>(null);

function enregistrer(d: Donnees) {
  try {
    window.localStorage.setItem(CLE_STOCKAGE, JSON.stringify(d));
  } catch {
    // Stockage indisponible ou plein : les données restent en mémoire pour cette visite.
  }
}

export function CollaborateursProvider({ children }: { children: ReactNode }) {
  const [donnees, setDonnees] = useState<Donnees>({
    collaborateurs: [],
    dateImport: null,
    historique: [],
  });
  const [charge, setCharge] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.removeItem(ANCIENNE_CLE);
      const brut = window.localStorage.getItem(CLE_STOCKAGE);
      if (brut) {
        const lu = JSON.parse(brut) as Partial<Donnees>;
        const collaborateurs = lu.collaborateurs ?? [];
        let historique = lu.historique ?? [];
        // Données importées avant l'historique : on les enregistre comme un import pour pouvoir le supprimer.
        if (collaborateurs.length > 0 && historique.length === 0) {
          historique = [
            {
              id: "I-precedent",
              date: lu.dateImport ?? new Date().toISOString(),
              fichier: "Import précédent (avant l'historique)",
              importes: collaborateurs.length,
              rejetes: 0,
              corrigees: 0,
              avant: [],
            },
          ];
        }
        setDonnees({ collaborateurs, dateImport: lu.dateImport ?? null, historique });
      }
    } catch {
      window.localStorage.removeItem(CLE_STOCKAGE);
    }
    setCharge(true);
  }, []);

  const valeur = useMemo<EtatCollaborateurs>(() => {
    const index = new Map(donnees.collaborateurs.map((c) => [c.id, c]));
    return {
      ...donnees,
      charge,
      parId: (id) => (id ? index.get(id) : undefined),
      remplacer: (liste, infos) => {
        const date = new Date().toISOString();
        const nouvelles: Donnees = {
          collaborateurs: liste,
          dateImport: date,
          historique: ajouterImport(donnees.historique, {
            id: `I${Date.now()}`,
            date,
            fichier: infos.fichier,
            importes: liste.length,
            rejetes: infos.rejetes ?? 0,
            corrigees: infos.corrigees ?? 0,
            avant: donnees.collaborateurs,
          }),
        };
        setDonnees(nouvelles);
        enregistrer(nouvelles);
      },
      supprimerDernier: () => {
        const r = supprimerDernierImport(donnees.historique);
        if (!r) return null;
        const nouvelles: Donnees = {
          collaborateurs: r.collaborateurs,
          dateImport: r.historique[0]?.date ?? null,
          historique: r.historique,
        };
        setDonnees(nouvelles);
        enregistrer(nouvelles);
        return r.supprime;
      },
    };
  }, [donnees, charge]);

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

export function useCollaborateurs() {
  const ctx = useContext(Contexte);
  if (!ctx) throw new Error("useCollaborateurs doit être utilisé dans CollaborateursProvider");
  return ctx;
}
