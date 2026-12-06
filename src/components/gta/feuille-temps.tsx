// Feuille de temps hebdomadaire (D34) : saisie des heures par le collaborateur, et carte de
// validation pour le manager. Les calculs sont dans src/lib/temps/ (testés).
import { AlertTriangle, ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ajouterJours, lundiDeLaSemaine, nomFerie } from "@/lib/absences/calendrier";
import { JOURS_SEMAINE } from "@/lib/absences/calendrier-annuel";
import type { Absence } from "@/lib/absences/demandes";
import { infoAbsence } from "@/lib/absences/types-absence";
import type { Collaborateur } from "@/lib/collaborateurs/types";
import { LIBELLES_STATUT_FEUILLE, nouvelleFeuille, type FeuilleTemps } from "@/lib/temps/feuilles";
import {
  calculerSemaine,
  dureeContractuelle,
  heuresParDefaut,
  JOUR_FERIE,
  joursDeLaSemaine,
  type CalculSemaine,
} from "@/lib/temps/heures";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const nombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const h = (n: number) => `${nombre.format(n)} h`;
const lire = (v: string) => Number(v.replace(",", ".")) || 0;

const TON: Record<FeuilleTemps["statut"], string> = {
  BROUILLON: "bg-muted text-foreground",
  EN_ATTENTE: "bg-warning/20 text-foreground",
  VALIDEE: "bg-success/20 text-foreground",
  REFUSEE: "bg-destructive/15 text-foreground",
};

function libelleAbsence(code: string | null) {
  if (!code) return null;
  return code === JOUR_FERIE ? "Férié" : infoAbsence(code).abreviation;
}

/** Résumé chiffré d'une semaine : travaillé, assimilé, tranches, alertes. */
export function ResumeSemaine({ calcul }: { calcul: CalculSemaine }) {
  const tranches = calcul.tempsPartiel
    ? [
        ["Compl. 10 %", calcul.hc10],
        ["Compl. 25 %", calcul.hc25],
      ]
    : [
        ["Sup. 25 %", calcul.hs25],
        ["Sup. 50 %", calcul.hs50],
      ];
  return (
    <div className="space-y-2">
      <dl className="grid grid-cols-2 gap-2 @lg:grid-cols-4">
        {[["Travaillé", calcul.travaille], [`Contrat`, calcul.contractuel], ...tranches].map(
          ([libelle, valeur]) => (
            <div key={libelle as string} className="rounded-lg bg-muted/50 p-2">
              <dt className="text-[0.7rem] text-muted-foreground">{libelle}</dt>
              <dd className="font-display text-xl tabular-nums">{h(valeur as number)}</dd>
            </div>
          ),
        )}
      </dl>
      {calcul.assimile > 0 && (
        <p className="text-xs text-muted-foreground">
          + {h(calcul.assimile)} d'absence comptées comme travail effectif (paramétrage RH).
        </p>
      )}
      {calcul.alertes.map((a) => (
        <p key={a} className="flex items-start gap-1.5 rounded-md bg-warning/15 p-2 text-xs">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {a}
        </p>
      ))}
    </div>
  );
}

/** Ligne des 7 jours : saisie (ou lecture) des heures, avec les absences de la semaine. */
function GrilleSemaine({
  lundi,
  heures,
  calcul,
  modifiable,
  onChange,
}: {
  lundi: string;
  heures: Record<string, number>;
  calcul: CalculSemaine;
  modifiable: boolean;
  onChange: (date: string, valeur: number) => void;
}) {
  return (
    <div className="grid grid-cols-7 gap-1">
      {joursDeLaSemaine(lundi).map((date, i) => {
        const jour = calcul.jours[i]!;
        const absence = libelleAbsence(jour.absence);
        return (
          <label key={date} className="flex min-w-0 flex-col items-center gap-1 text-center">
            <span className="text-[0.65rem] font-semibold text-muted-foreground uppercase">
              {JOURS_SEMAINE[i]} {Number(date.slice(8))}
            </span>
            <Input
              type="number"
              inputMode="decimal"
              step={0.25}
              min={0}
              max={24}
              disabled={!modifiable}
              aria-label={`Heures travaillées le ${fmtDate(date)}`}
              value={String(heures[date] ?? 0)}
              onChange={(e) => onChange(date, lire(e.target.value))}
              className={cn("h-9 w-full px-1 text-center tabular-nums", i >= 5 && "bg-muted")}
            />
            <span
              className="min-h-4 truncate text-[0.6rem] font-semibold text-muted-foreground"
              title={
                jour.absence === JOUR_FERIE
                  ? (nomFerie(date) ?? "")
                  : absence
                    ? infoAbsence(jour.absence!).libelle
                    : undefined
              }
            >
              {absence ?? ""}
            </span>
          </label>
        );
      })}
    </div>
  );
}

/** Feuille de temps de la personne affichée : saisie si c'est la sienne, lecture sinon. */
export function FeuilleDeTemps({
  personne,
  feuilles,
  absences,
  aujourdhui,
  typesTempsEffectif,
  estSaFeuille,
  onEnregistrer,
  onEnvoyer,
}: {
  personne: Collaborateur;
  feuilles: FeuilleTemps[]; // feuilles de la personne
  absences: Absence[]; // absences de la personne
  aujourdhui: string;
  typesTempsEffectif: readonly string[];
  estSaFeuille: boolean;
  onEnregistrer: (f: FeuilleTemps, heures: Record<string, number>, commentaire: string) => void;
  onEnvoyer: (f: FeuilleTemps, heures: Record<string, number>, commentaire: string) => void;
}) {
  // Par défaut : la semaine en cours (on déclare au fil de la semaine, puis on envoie).
  const [lundi, setLundi] = useState(lundiDeLaSemaine(aujourdhui));
  const existante = feuilles.find((f) => f.lundi === lundi);
  const prevues = useMemo(() => {
    const vide = calculerSemaine(lundi, {}, absences, personne.tauxTempsTravail, []);
    return heuresParDefaut(
      lundi,
      personne.tauxTempsTravail,
      (d) => vide.jours.find((j) => j.date === d)?.absence ?? null,
    );
  }, [lundi, absences, personne.tauxTempsTravail]);
  const [brouillon, setBrouillon] = useState<Record<string, Record<string, number>>>({});
  const [commentaire, setCommentaire] = useState("");
  const heures = brouillon[lundi] ?? existante?.heures ?? prevues;
  const feuille = existante ?? nouvelleFeuille(personne.id, lundi, heures);
  const calcul = calculerSemaine(
    lundi,
    heures,
    absences,
    personne.tauxTempsTravail,
    typesTempsEffectif,
  );
  const modifiable =
    estSaFeuille && (feuille.statut === "BROUILLON" || feuille.statut === "REFUSEE");
  const futur = lundi > aujourdhui;
  const recentes = [...feuilles].sort((a, b) => b.lundi.localeCompare(a.lundi)).slice(0, 6);

  return (
    <section className="surface @container space-y-4 p-4" aria-labelledby="titre-feuille">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="titre-feuille" className="font-display text-lg">
          Feuille de temps
        </h3>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            aria-label="Semaine précédente"
            onClick={() => setLundi(ajouterJours(lundi, -7))}
          >
            <ChevronLeft />
          </Button>
          <span className="px-1 text-sm font-medium whitespace-nowrap" aria-live="polite">
            Semaine du {fmtDate(lundi)}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            aria-label="Semaine suivante"
            onClick={() => setLundi(ajouterJours(lundi, 7))}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", TON[feuille.statut])}>
          {existante ? LIBELLES_STATUT_FEUILLE[feuille.statut] : "Non saisie"}
        </span>
        <span className="text-xs text-muted-foreground">
          Contrat : {h(dureeContractuelle(personne.tauxTempsTravail))} par semaine
          {personne.tauxTempsTravail < 100 ? " (temps partiel : heures complémentaires)" : ""}
        </span>
      </div>
      {feuille.motif && (
        <p
          className={cn(
            "rounded-md p-2 text-xs",
            feuille.statut === "REFUSEE" ? "bg-destructive/10" : "bg-muted",
          )}
        >
          {feuille.statut === "REFUSEE" ? "Refusée" : "Modifiée par le manager"} · motif :{" "}
          {feuille.motif}
        </p>
      )}

      <GrilleSemaine
        lundi={lundi}
        heures={heures}
        calcul={calcul}
        modifiable={modifiable}
        onChange={(date, v) => setBrouillon({ ...brouillon, [lundi]: { ...heures, [date]: v } })}
      />
      <ResumeSemaine calcul={calcul} />

      {modifiable && (
        <div className="space-y-2">
          <Input
            placeholder="Commentaire pour le manager (facultatif)"
            aria-label="Commentaire"
            value={commentaire}
            onChange={(e) => setCommentaire(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => onEnregistrer(feuille, heures, commentaire)}>
              Enregistrer
            </Button>
            <Button disabled={futur} onClick={() => onEnvoyer(feuille, heures, commentaire)}>
              Envoyer au manager
            </Button>
            {futur && (
              <p className="text-xs text-muted-foreground">
                Envoi possible à partir du {fmtDate(lundi)}.
              </p>
            )}
          </div>
        </div>
      )}
      {!estSaFeuille && !existante && (
        <p className="text-xs text-muted-foreground">Aucune feuille saisie pour cette semaine.</p>
      )}

      {recentes.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-xs text-muted-foreground">
            Semaines déjà saisies
          </summary>
          <ul className="mt-2 space-y-1">
            {recentes.map((f) => {
              const c = calculerSemaine(
                f.lundi,
                f.heures,
                absences,
                personne.tauxTempsTravail,
                typesTempsEffectif,
              );
              return (
                <li key={f.id}>
                  <button
                    type="button"
                    onClick={() => setLundi(f.lundi)}
                    className="flex w-full items-center justify-between gap-2 rounded px-1 text-left hover:bg-muted"
                  >
                    <span>Semaine du {fmtDate(f.lundi)}</span>
                    <span className="flex items-center gap-2 text-xs">
                      {h(c.travaille)}
                      {c.hs25 + c.hs50 + c.hc10 + c.hc25 > 0 && (
                        <span>· {h(c.hs25 + c.hs50 + c.hc10 + c.hc25)} en plus</span>
                      )}
                      <span className={cn("rounded-full px-1.5", TON[f.statut])}>
                        {LIBELLES_STATUT_FEUILLE[f.statut]}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </section>
  );
}

/** Carte de validation d'une feuille, pour le manager (ou son délégataire, ou un RH). */
export function FeuilleATraiter({
  feuille,
  personne,
  absences,
  typesTempsEffectif,
  nouvelle,
  onValider,
  onRefuser,
  onModifier,
}: {
  feuille: FeuilleTemps;
  personne: Collaborateur;
  absences: Absence[];
  typesTempsEffectif: readonly string[];
  nouvelle: boolean;
  onValider: () => void;
  onRefuser: (motif: string) => void;
  onModifier: (heures: Record<string, number>, motif: string) => void;
}) {
  const [mode, setMode] = useState<"lecture" | "refus" | "modification">("lecture");
  const [motif, setMotif] = useState("");
  const [heures, setHeures] = useState(feuille.heures);
  const calcul = calculerSemaine(
    feuille.lundi,
    heures,
    absences,
    personne.tauxTempsTravail,
    typesTempsEffectif,
  );
  return (
    <div
      className={cn(
        "@container space-y-2 rounded-lg border p-3",
        nouvelle ? "border-primary bg-primary/5" : "border-border",
      )}
    >
      <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
        {personne.prenom} {personne.nom}
        <span className="text-xs font-normal text-muted-foreground">
          semaine du {fmtDate(feuille.lundi)}
        </span>
        {nouvelle && (
          <span className="rounded-full bg-primary px-2 py-0.5 text-[0.65rem] text-primary-foreground">
            Nouvelle
          </span>
        )}
      </p>
      {feuille.commentaire && (
        <p className="text-xs text-muted-foreground">« {feuille.commentaire} »</p>
      )}
      <GrilleSemaine
        lundi={feuille.lundi}
        heures={heures}
        calcul={calcul}
        modifiable={mode === "modification"}
        onChange={(d, v) => setHeures({ ...heures, [d]: v })}
      />
      <ResumeSemaine calcul={calcul} />
      {mode === "lecture" ? (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={onValider}>
            Valider
          </Button>
          <Button size="sm" variant="outline" onClick={() => setMode("modification")}>
            <Pencil /> Modifier
          </Button>
          <Button size="sm" variant="outline" onClick={() => setMode("refus")}>
            Refuser
          </Button>
        </div>
      ) : (
        <div className="space-y-2 rounded-md bg-muted/40 p-2">
          <Input
            autoFocus
            placeholder={
              mode === "refus"
                ? "Motif du refus (obligatoire)"
                : "Motif de la modification (obligatoire)"
            }
            aria-label="Motif"
            value={motif}
            onChange={(e) => setMotif(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => (mode === "refus" ? onRefuser(motif) : onModifier(heures, motif))}
            >
              {mode === "refus" ? "Confirmer le refus" : "Enregistrer et valider"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setMode("lecture");
                setHeures(feuille.heures);
                setMotif("");
              }}
            >
              Annuler
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
