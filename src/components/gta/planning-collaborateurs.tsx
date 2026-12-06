// Planning mensuel de plusieurs collaborateurs : une ligne par personne, une colonne par jour calendaire.
// Clic sur une case : saisir une absence pour cette personne (si on en a le droit).
// Clic sur un nom : ouvrir son calendrier annuel individuel.
import { LIBELLE_ROLE_COURT } from "@/lib/absences/planning";
import { useMemo } from "react";
import { estJourOuvre, nomFerie } from "@/lib/absences/calendrier";
import {
  carteDesAbsences,
  joursDuMois,
  joursValides,
  NOMS_MOIS,
} from "@/lib/absences/calendrier-annuel";
import { LIBELLES_STATUT, type Absence } from "@/lib/absences/demandes";
import { estAbsence, infoAbsence } from "@/lib/absences/types-absence";
import type { Collaborateur } from "@/lib/collaborateurs/types";
import { libelleService } from "@/lib/config";
import { fmtNombre } from "@/lib/format";
import { cn } from "@/lib/utils";
import { styleStatut } from "./style-statut";

const INITIALES_JOURS = ["D", "L", "M", "M", "J", "V", "S"]; // getUTCDay : 0 = dimanche

export function PlanningCollaborateurs({
  annee,
  mois,
  personnes,
  absences,
  aujourdhui,
  selection,
  peutSaisir,
  onClicCase,
  onClicNom,
}: {
  annee: number;
  mois: number; // 1 à 12
  personnes: Collaborateur[];
  absences: Absence[]; // absences que l'utilisateur a le droit de voir
  aujourdhui: string;
  selection: { idPersonne: string; debut: string; fin: string } | null;
  peutSaisir: (personne: Collaborateur) => boolean;
  onClicCase: (personne: Collaborateur, jour: string) => void;
  onClicNom: (personne: Collaborateur) => void;
}) {
  const jours = useMemo(() => joursDuMois(annee, mois), [annee, mois]);
  const parPersonne = useMemo(() => {
    const m = new Map<string, Absence[]>();
    absences.forEach((a) => m.set(a.idCollaborateur, [...(m.get(a.idCollaborateur) ?? []), a]));
    return m;
  }, [absences]);

  return (
    <div className="surface overflow-hidden">
      <div className="max-h-[70vh] overflow-auto">
        <table className="border-separate border-spacing-0 text-xs">
          <caption className="sr-only">
            Absences de {NOMS_MOIS[mois - 1]} {annee}, une ligne par collaborateur
          </caption>
          <thead className="sticky top-0 z-20 bg-card">
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-30 min-w-48 border-b border-border bg-card px-3 py-2 text-left font-semibold"
              >
                Collaborateur
              </th>
              {jours.map((j) => {
                const ferie = nomFerie(j);
                return (
                  <th
                    key={j}
                    scope="col"
                    title={ferie ?? undefined}
                    className={cn(
                      "w-7 min-w-7 border-b border-border px-0 py-1 text-center font-medium",
                      !estJourOuvre(j) && "bg-muted text-muted-foreground",
                      ferie && "text-destructive",
                      j === aujourdhui && "bg-accent/20",
                    )}
                  >
                    <span className="block text-[0.6rem]">
                      {INITIALES_JOURS[new Date(`${j}T00:00:00Z`).getUTCDay()]}
                    </span>
                    {Number(j.slice(8))}
                  </th>
                );
              })}
              <th
                scope="col"
                className="border-b border-border px-2 py-1 text-right font-semibold whitespace-nowrap"
              >
                Absences
                <span className="block text-[0.6rem] font-normal text-muted-foreground">
                  jours validés
                </span>
              </th>
              <th
                scope="col"
                className="border-b border-border px-2 py-1 text-right font-semibold whitespace-nowrap"
              >
                TT
                <span className="block text-[0.6rem] font-normal text-muted-foreground">
                  télétravail
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {personnes.map((p) => {
              const sesAbsences = parPersonne.get(p.id) ?? [];
              const carte = carteDesAbsences(sesAbsences, annee);
              // Le télétravail est compté à part : ce n'est pas une absence.
              const total = joursValides(sesAbsences, jours[0]!, jours.at(-1)!);
              const saisissable = peutSaisir(p);
              return (
                <tr key={p.id} className="group">
                  <th
                    scope="row"
                    className="sticky left-0 z-10 border-b border-border bg-card px-3 py-1 text-left font-normal group-hover:bg-muted"
                  >
                    <button
                      type="button"
                      onClick={() => onClicNom(p)}
                      className="text-left font-medium hover:underline focus-visible:underline focus-visible:outline-none"
                      title="Ouvrir son calendrier annuel"
                    >
                      {p.prenom} {p.nom}
                    </button>
                    {p.profilAcces !== "COLLABORATEUR" && (
                      <span className="ml-1.5 rounded-full bg-secondary px-1.5 py-0.5 align-middle text-[0.6rem] font-semibold text-secondary-foreground">
                        {LIBELLE_ROLE_COURT[p.profilAcces]}
                      </span>
                    )}
                    <span className="block text-[0.65rem] text-muted-foreground">
                      {libelleService(p.codeService)} · {p.intitulePoste}
                    </span>
                  </th>
                  {jours.map((j) => {
                    const { matin, apresMidi } = carte.get(j) ?? {};
                    const principale = matin ?? apresMidi;
                    const selectionne =
                      selection?.idPersonne === p.id && selection.debut <= j && j <= selection.fin;
                    const libelle = `${p.prenom} ${p.nom}, ${Number(j.slice(8))} ${NOMS_MOIS[mois - 1]?.toLowerCase()}${
                      principale
                        ? `, ${infoAbsence(principale.type).libelle} (${LIBELLES_STATUT[principale.statut].toLowerCase()})`
                        : ""
                    }`;
                    return (
                      <td
                        key={j}
                        className={cn(
                          "border-b border-border p-0.5",
                          !estJourOuvre(j) && "bg-muted",
                        )}
                      >
                        <button
                          type="button"
                          disabled={!saisissable && !principale}
                          onClick={() => onClicCase(p, j)}
                          title={libelle}
                          aria-label={libelle}
                          aria-pressed={selectionne}
                          className={cn(
                            "relative block h-7 w-6 overflow-hidden rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                            saisissable && "hover:ring-1 hover:ring-foreground/40",
                            !saisissable && !principale && "cursor-default",
                            selectionne && "ring-2 ring-foreground",
                          )}
                        >
                          {matin && (
                            <span
                              className={cn(
                                "absolute inset-x-0 top-0 h-1/2",
                                !estJourOuvre(j) && "opacity-50",
                              )}
                              style={styleStatut(
                                infoAbsence(matin.type).couleur,
                                matin.statut,
                                !estAbsence(matin.type),
                              )}
                            />
                          )}
                          {apresMidi && (
                            <span
                              className={cn(
                                "absolute inset-x-0 bottom-0 h-1/2",
                                !estJourOuvre(j) && "opacity-50",
                              )}
                              style={styleStatut(
                                infoAbsence(apresMidi.type).couleur,
                                apresMidi.statut,
                                !estAbsence(apresMidi.type),
                              )}
                            />
                          )}
                        </button>
                      </td>
                    );
                  })}
                  <td className="border-b border-border px-2 text-right tabular-nums">
                    {total.absence > 0 ? fmtNombre(total.absence) : "—"}
                  </td>
                  <td className="border-b border-border px-2 text-right text-muted-foreground tabular-nums">
                    {total.teletravail > 0 ? fmtNombre(total.teletravail) : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
