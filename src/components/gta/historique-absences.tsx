// Historique des absences des 12 derniers mois de la personne affichée (CDC §5.3).
// Les calculs sont dans src/lib/absences/historique.ts (testés).
import { joursValides } from "@/lib/absences/calendrier-annuel";
import { LIBELLES_STATUT, VALIDATION_AUTOMATIQUE, type Absence } from "@/lib/absences/demandes";
import { debutHistorique, historique12Mois } from "@/lib/absences/historique";
import { infoAbsence } from "@/lib/absences/types-absence";
import type { Collaborateur } from "@/lib/collaborateurs/types";
import { fmtDate } from "@/lib/format";
import { PastilleType } from "./choix-type-absence";

const deuxDecimales = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

export function HistoriqueAbsences({
  personne,
  absences,
  aujourdhui,
  nomDe,
}: {
  personne: Collaborateur;
  absences: Absence[];
  aujourdhui: string;
  nomDe: (id: string) => string;
}) {
  const lignes = historique12Mois(absences, personne.id, aujourdhui);
  const debut = debutHistorique(aujourdhui);
  const totaux = joursValides(lignes, debut, aujourdhui);
  return (
    <section className="surface space-y-3 p-4" aria-labelledby="titre-historique">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="titre-historique" className="font-display text-lg">
          Historique des 12 derniers mois
        </h3>
        <p className="text-xs text-muted-foreground">
          {personne.prenom} {personne.nom} · du {fmtDate(debut)} au {fmtDate(aujourdhui)}
        </p>
      </div>
      <p className="text-sm">
        <strong>{deuxDecimales.format(totaux.absence)} j</strong> d'absences validées ·{" "}
        {deuxDecimales.format(totaux.teletravail)} j de télétravail (non compté comme absence)
      </p>
      {lignes.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucune absence sur cette période.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="py-1 pr-2 font-medium">Type</th>
                <th className="pr-2 font-medium">Période</th>
                <th className="pr-2 text-right font-medium">Durée</th>
                <th className="pr-2 font-medium">Statut</th>
                <th className="font-medium">Décision</th>
              </tr>
            </thead>
            <tbody>
              {lignes.map((a) => (
                <tr key={a.id} className="border-t border-border align-top">
                  <td className="py-1.5 pr-2">
                    <span className="flex items-center gap-1.5">
                      <PastilleType code={a.type} />
                      {infoAbsence(a.type).libelle}
                    </span>
                  </td>
                  <td className="pr-2 whitespace-nowrap">
                    {fmtDate(a.dateDebut)}
                    {a.momentDebut === "APRES_MIDI" ? " (ap.-midi)" : ""} → {fmtDate(a.dateFin)}
                    {a.momentFin === "MIDI" ? " (matin)" : ""}
                  </td>
                  <td className="pr-2 text-right tabular-nums">
                    {deuxDecimales.format(a.duree)} j
                  </td>
                  <td className="pr-2">{LIBELLES_STATUT[a.statut]}</td>
                  <td className="text-xs text-muted-foreground">
                    {a.decidePar === VALIDATION_AUTOMATIQUE
                      ? "Automatique"
                      : a.decidePar
                        ? `${nomDe(a.decidePar)}${a.decideLe ? `, le ${fmtDate(a.decideLe.slice(0, 10))}` : ""}`
                        : "—"}
                    {a.motif && <span className="block">Motif : {a.motif}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
