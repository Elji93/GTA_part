// Vue « semaine » du calendrier individuel (décision D28) : 7 jours du lundi au dimanche, avec le
// détail du matin et de l'après-midi. Un clic sur un jour le choisit (premier jour, puis dernier jour).
import { ajouterJours, estJourOuvre, nomFerie } from "@/lib/absences/calendrier";
import { JOURS_SEMAINE, type JourOccupe } from "@/lib/absences/calendrier-annuel";
import { LIBELLES_STATUT, type Absence } from "@/lib/absences/demandes";
import { estAbsence, infoAbsence } from "@/lib/absences/types-absence";
import { fmtLongDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { styleStatut } from "./style-statut";

export function VueSemaine({
  lundi,
  carte,
  aujourdhui,
  selection,
  onClicJour,
}: {
  lundi: string;
  carte: Map<string, JourOccupe>;
  aujourdhui: string;
  selection: { debut: string; fin: string } | null;
  onClicJour: (jour: string) => void;
}) {
  const jours = Array.from({ length: 7 }, (_, i) => ajouterJours(lundi, i));
  return (
    <ol className="grid gap-1.5 @md:grid-cols-7">
      {jours.map((jour, i) => {
        const ouvre = estJourOuvre(jour);
        const ferie = nomFerie(jour);
        const { matin, apresMidi } = carte.get(jour) ?? {};
        const selectionne = !!selection && selection.debut <= jour && jour <= selection.fin;
        return (
          <li key={jour}>
            <button
              type="button"
              onClick={() => onClicJour(jour)}
              aria-pressed={selectionne}
              aria-label={`${fmtLongDate(jour)}${ferie ? `, ${ferie}` : !ouvre ? ", week-end" : ""}`}
              className={cn(
                "flex h-full w-full flex-col gap-1 rounded-lg border border-border p-1.5 text-left text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                ouvre ? "bg-card" : "bg-muted text-muted-foreground",
                jour === aujourdhui && "ring-2 ring-foreground",
                selectionne && "ring-2 ring-foreground ring-offset-1",
              )}
            >
              <span className="flex items-baseline justify-between gap-1">
                <span className="text-xs font-semibold uppercase">{JOURS_SEMAINE[i]}</span>
                <span className="font-display text-xl">{Number(jour.slice(8))}</span>
              </span>
              {ferie && <span className="text-[0.7rem] font-medium text-destructive">{ferie}</span>}
              <DemiJournee libelle="Matin" absence={matin} />
              <DemiJournee libelle="Après-midi" absence={apresMidi} />
            </button>
          </li>
        );
      })}
    </ol>
  );
}

// Dans une colonne étroite (7 jours côte à côte), on affiche l'abréviation ; le libellé complet
// apparaît quand la place le permet, et toujours au survol et pour les lecteurs d'écran.
function DemiJournee({ libelle, absence }: { libelle: string; absence: Absence | undefined }) {
  const court = libelle === "Matin" ? "Matin" : "Ap.-midi";
  if (!absence)
    return (
      <span
        className="rounded-md border border-dashed border-border px-1 py-1 text-[0.65rem] text-muted-foreground"
        title={`${libelle} : libre`}
      >
        <span className="@4xl:hidden">{court}</span>
        <span className="hidden @4xl:inline">{libelle}</span> : —
      </span>
    );
  const info = infoAbsence(absence.type);
  const complet = `${libelle} : ${info.libelle} (${LIBELLES_STATUT[absence.statut].toLowerCase()})`;
  return (
    <span
      className="flex min-h-10 flex-col gap-0.5 rounded-md border border-border px-1 py-1 text-[0.65rem] text-foreground"
      title={complet}
    >
      <span className="text-muted-foreground" aria-hidden>
        <span className="@4xl:hidden">{court}</span>
        <span className="hidden @4xl:inline">{libelle}</span>
      </span>
      <span className="flex items-center gap-1 font-semibold" aria-hidden>
        <span
          className="size-3 shrink-0 rounded-sm"
          style={styleStatut(info.couleur, absence.statut, !estAbsence(absence.type))}
        />
        <span className="@4xl:hidden">{info.abreviation}</span>
        <span className="hidden @4xl:inline">{info.libelle}</span>
      </span>
      <span className="text-muted-foreground" aria-hidden>
        {LIBELLES_STATUT[absence.statut]}
      </span>
      <span className="sr-only">{complet}</span>
    </span>
  );
}
