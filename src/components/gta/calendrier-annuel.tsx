// Calendrier annuel de la GTA : tous les jours calendaires de l'année, avec un code couleur par type d'absence.
// Chaque case est un bouton (clic ou touche Entrée) ; le matin occupe la moitié haute, l'après-midi la moitié basse.
import { estJourOuvre, nomFerie } from "@/lib/absences/calendrier";
import {
  JOURS_SEMAINE,
  moisDeLAnnee,
  type JourOccupe,
  type MoisCalendrier,
} from "@/lib/absences/calendrier-annuel";
import { LIBELLES_STATUT, type Absence } from "@/lib/absences/demandes";
import {
  couleurTexte,
  estAbsence,
  infoAbsence,
  typesParCategorie,
} from "@/lib/absences/types-absence";
import { fmtLongDate } from "@/lib/format";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { styleStatut } from "./style-statut";

function description(a: Absence) {
  return `${infoAbsence(a.type).libelle} (${LIBELLES_STATUT[a.statut].toLowerCase()})`;
}

export function CalendrierAnnuel({
  annee,
  carte,
  aujourdhui,
  selection,
  onClicJour,
}: {
  annee: number;
  carte: Map<string, JourOccupe>;
  aujourdhui: string;
  selection: { debut: string; fin: string } | null;
  onClicJour: (jour: string) => void;
}) {
  return (
    <div className="grid gap-4 @md:grid-cols-2 @4xl:grid-cols-3">
      {moisDeLAnnee(annee).map((m) => (
        <GrilleMois
          key={m.mois}
          mois={m}
          carte={carte}
          aujourdhui={aujourdhui}
          selection={selection}
          onClicJour={onClicJour}
        />
      ))}
    </div>
  );
}

/** Un mois en grille du lundi au dimanche. `grand` : vue « mois », cases plus hautes avec le libellé. */
export function GrilleMois({
  mois: m,
  carte,
  aujourdhui,
  selection,
  onClicJour,
  grand = false,
}: {
  mois: MoisCalendrier;
  carte: Map<string, JourOccupe>;
  aujourdhui: string;
  selection: { debut: string; fin: string } | null;
  onClicJour: (jour: string) => void;
  grand?: boolean;
}) {
  return (
    <section className="surface p-3" aria-label={`${m.libelle} ${m.annee}`}>
      {!grand && <h3 className="mb-2 px-1 font-display text-lg">{m.libelle}</h3>}
      <div className={cn("grid grid-cols-7 text-center", grand ? "gap-1.5" : "gap-1")}>
        {JOURS_SEMAINE.map((j) => (
          <span
            key={j}
            className="text-[0.65rem] font-semibold text-muted-foreground uppercase"
            aria-hidden
          >
            {j}
          </span>
        ))}
        {m.cases.map((jour, i) =>
          jour ? (
            <CaseJour
              key={jour}
              jour={jour}
              occupe={carte.get(jour)}
              aujourdhui={aujourdhui}
              selectionne={!!selection && selection.debut <= jour && jour <= selection.fin}
              onClic={() => onClicJour(jour)}
              grand={grand}
            />
          ) : (
            <span key={`vide-${i}`} aria-hidden />
          ),
        )}
      </div>
    </section>
  );
}

function CaseJour({
  jour,
  occupe,
  aujourdhui,
  selectionne,
  onClic,
  grand = false,
}: {
  jour: string;
  occupe: JourOccupe | undefined;
  aujourdhui: string;
  selectionne: boolean;
  onClic: () => void;
  grand?: boolean;
}) {
  const ouvre = estJourOuvre(jour);
  const ferie = nomFerie(jour);
  const { matin, apresMidi } = occupe ?? {};
  const principale = matin ?? apresMidi;
  const memeAbsence = matin && apresMidi && matin.id === apresMidi.id;

  const morceaux = [`${fmtLongDate(jour)}`];
  if (ferie) morceaux.push(`jour férié : ${ferie}`);
  else if (!ouvre) morceaux.push("week-end");
  if (memeAbsence) morceaux.push(description(matin));
  else {
    if (matin) morceaux.push(`matin : ${description(matin)}`);
    if (apresMidi) morceaux.push(`après-midi : ${description(apresMidi)}`);
  }
  const libelle = morceaux.join(", ");

  const texte = principale ? couleurTexte(infoAbsence(principale.type).couleur) : undefined;
  // Texte blanc/noir sur un fond plein ; le télétravail (teinte claire) garde la couleur du type.
  const pleine = principale && principale.statut !== "BROUILLON" && estAbsence(principale.type);

  return (
    <button
      type="button"
      onClick={onClic}
      title={libelle}
      aria-label={libelle}
      aria-pressed={selectionne}
      className={cn(
        "relative flex flex-col items-start justify-between overflow-hidden rounded-md p-0.5 leading-none tabular-nums transition-shadow focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        grand ? "min-h-16 p-1 text-sm" : "aspect-square min-h-9 text-[0.7rem]",
        !ouvre && "bg-muted text-muted-foreground",
        ouvre && "bg-card ring-1 ring-border ring-inset",
        jour === aujourdhui && "ring-2 ring-foreground",
        selectionne && "ring-2 ring-foreground ring-offset-1",
      )}
    >
      {/* Moitié haute : matin. Moitié basse : après-midi. */}
      {matin && (
        <span
          className={cn("absolute inset-x-0 top-0 h-1/2", !ouvre && "opacity-50")}
          style={styleStatut(
            infoAbsence(matin.type).couleur,
            matin.statut,
            !estAbsence(matin.type),
          )}
          aria-hidden
        />
      )}
      {apresMidi && (
        <span
          className={cn("absolute inset-x-0 bottom-0 h-1/2", !ouvre && "opacity-50")}
          style={styleStatut(
            infoAbsence(apresMidi.type).couleur,
            apresMidi.statut,
            !estAbsence(apresMidi.type),
          )}
          aria-hidden
        />
      )}
      <span
        className={cn("relative font-medium", ferie && !principale && "text-destructive")}
        style={pleine ? { color: texte } : undefined}
        aria-hidden
      >
        {Number(jour.slice(8))}
      </span>
      {principale && (
        <span
          className={cn(
            "relative self-end rounded-sm px-0.5 font-bold",
            grand ? "text-xs" : "text-[0.55rem]",
          )}
          style={pleine ? { color: texte } : { color: infoAbsence(principale.type).couleur }}
          aria-hidden
        >
          {infoAbsence(principale.type).abreviation}
        </span>
      )}
      {ferie && !principale && (
        <span className="relative self-end text-[0.55rem] font-bold text-destructive" aria-hidden>
          F
        </span>
      )}
    </button>
  );
}

/** Légende : couleur et abréviation de chaque type, puis signification des statuts et des cases grisées. */
export function LegendeAbsences() {
  return (
    <div className="space-y-4 text-sm">
      <div className="grid items-start gap-2 @lg:grid-cols-2 @4xl:grid-cols-3">
        {typesParCategorie().map((groupe) => (
          <details key={groupe.categorie} className="group rounded-lg border border-border bg-card">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 [&::-webkit-details-marker]:hidden">
              <ChevronRight
                className="size-4 shrink-0 transition-transform group-open:rotate-90"
                aria-hidden
              />
              <span className="flex-1 font-medium">{groupe.libelle}</span>
              <span className="flex gap-0.5" aria-hidden>
                {groupe.types.map((t) => (
                  <span
                    key={t.code}
                    className="size-2.5 rounded-full"
                    style={{ background: t.couleur }}
                  />
                ))}
              </span>
            </summary>
            <ul className="space-y-1 px-3 pb-3">
              {groupe.types.map((t) => (
                <li key={t.code} className="flex items-center gap-2">
                  <span
                    className="inline-flex h-5 w-9 shrink-0 items-center justify-center rounded text-[0.6rem] font-bold"
                    style={
                      estAbsence(t.code)
                        ? { background: t.couleur, color: couleurTexte(t.couleur) }
                        : { ...styleStatut(t.couleur, "VALIDEE", true), color: t.couleur }
                    }
                    aria-hidden
                  >
                    {t.abreviation}
                  </span>
                  <span>{t.libelle}</span>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
        {(["VALIDEE", "EN_ATTENTE", "BROUILLON"] as const).map((statut) => (
          <li key={statut} className="flex items-center gap-1.5">
            <span
              className="inline-block size-4 rounded-sm"
              style={styleStatut("#2E7D32", statut)}
              aria-hidden
            />
            {LIBELLES_STATUT[statut]}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span className="inline-block size-4 rounded-sm bg-muted" aria-hidden /> Week-end ou jour
          férié (F)
        </li>
        <li className="flex items-center gap-1.5">
          <span className="inline-block size-4 rounded-sm ring-2 ring-foreground" aria-hidden />{" "}
          Aujourd'hui
        </li>
        <li>Moitié haute : matin · moitié basse : après-midi</li>
        <li>TT (télétravail) : jour travaillé, jamais compté comme une absence</li>
      </ul>
    </div>
  );
}
