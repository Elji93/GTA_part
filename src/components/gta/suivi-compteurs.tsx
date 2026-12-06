// Suivi mensuel des compteurs CP, RTT et CET d'une personne (décision D21) : filtres par compteur
// et par mois. Les calculs sont dans src/lib/absences/suivi-mensuel.ts (testés).
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { NOMS_MOIS } from "@/lib/absences/calendrier-annuel";
import type { Absence } from "@/lib/absences/demandes";
import {
  COMPTEURS_SUIVIS,
  DROITS_ANNUELS,
  LIBELLES_COMPTEUR,
  libellePeriode,
  suiviMensuel,
  type CompteurSuivi,
  type LigneSuivi,
  type Mois,
} from "@/lib/absences/suivi-mensuel";
import type { Collaborateur } from "@/lib/collaborateurs/types";
import { cn } from "@/lib/utils";

const TOUTE_LA_PERIODE = "tous";
const deuxDecimales = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const j = (n: number | null) => (n === null ? "—" : `${deuxDecimales.format(n)} j`);
const cleMois = (m: Mois) => `${m.annee}-${String(m.mois).padStart(2, "0")}`;
const nomMois = (m: Mois) => `${NOMS_MOIS[m.mois - 1]} ${m.annee}`;

export function SuiviCompteurs({
  personne,
  absences,
  aujourdhui,
  compteurInitial = "cp",
}: {
  personne: Collaborateur;
  absences: Absence[];
  aujourdhui: string;
  compteurInitial?: CompteurSuivi;
}) {
  const [compteur, setCompteur] = useState<CompteurSuivi>(compteurInitial);
  const [reference, setReference] = useState<Mois>({
    annee: Number(aujourdhui.slice(0, 4)),
    mois: Number(aujourdhui.slice(5, 7)),
  });
  const [moisFiltre, setMoisFiltre] = useState(cleMois(reference));

  const lignes = useMemo(
    () => suiviMensuel(personne, absences, compteur, reference),
    [personne, absences, compteur, reference],
  );
  const affichees =
    moisFiltre === TOUTE_LA_PERIODE ? lignes : lignes.filter((l) => cleMois(l) === moisFiltre);
  const ligneChoisie = moisFiltre === TOUTE_LA_PERIODE ? lignes.at(-1) : affichees[0];
  const totalPris = lignes.reduce((n, l) => n + l.pris, 0);
  const totalAttente = lignes.reduce((n, l) => n + l.enAttente, 0);
  // Sur toute la période, « reste à acquérir » se lit à partir du mois en cours.
  const moisCourant = aujourdhui.slice(0, 7);
  const derniere = lignes.at(-1)!;
  const resteDepuisAujourdhui =
    derniere.aAcquerir === null
      ? null
      : (lignes.find((l) => cleMois(l) === moisCourant)?.aAcquerir ??
        (cleMois(derniere) < moisCourant ? 0 : derniere.acquisCumules));

  function changerPeriode(sens: -1 | 1) {
    const r = { annee: reference.annee + sens, mois: reference.mois };
    setReference(r);
    if (moisFiltre !== TOUTE_LA_PERIODE) setMoisFiltre(cleMois(r));
  }

  function changerCompteur(c: CompteurSuivi) {
    setCompteur(c);
    // Le mois choisi reste choisi : seule la période (juin → mai ou année civile) change.
    if (moisFiltre !== TOUTE_LA_PERIODE) {
      const [annee, mois] = moisFiltre.split("-").map(Number);
      setReference({ annee: annee!, mois: mois! });
    }
  }

  const acquisition = compteur !== "cet";

  // Conçu pour la colonne de droite (environ 20 rem) : tableau compact, en-têtes abrégés.
  return (
    <section className="surface @container space-y-3 p-4" aria-labelledby="titre-suivi">
      <div>
        <h3 id="titre-suivi" className="font-display text-lg leading-tight">
          Suivi mensuel des compteurs
        </h3>
        <p className="text-xs text-muted-foreground">
          {personne.prenom} {personne.nom}
        </p>
      </div>

      {/* Filtres : compteur, période, mois */}
      <div className="space-y-2">
        <div
          className="flex w-full rounded-md border border-input p-0.5"
          role="group"
          aria-label="Compteur"
        >
          {COMPTEURS_SUIVIS.map((c) => (
            <Button
              key={c}
              size="sm"
              className="flex-1"
              variant={compteur === c ? "default" : "ghost"}
              aria-pressed={compteur === c}
              onClick={() => changerCompteur(c)}
            >
              {c.toUpperCase()}
            </Button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-1">
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            onClick={() => changerPeriode(-1)}
            aria-label="Période précédente"
          >
            <ChevronLeft />
          </Button>
          <span className="text-sm font-medium whitespace-nowrap" aria-live="polite">
            {libellePeriode(compteur, reference)}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            onClick={() => changerPeriode(1)}
            aria-label="Période suivante"
          >
            <ChevronRight />
          </Button>
        </div>
        <select
          className="h-9 w-full rounded-md border border-input bg-card px-2 text-sm"
          value={moisFiltre}
          onChange={(e) => setMoisFiltre(e.target.value)}
          aria-label="Mois"
        >
          <option value={TOUTE_LA_PERIODE}>Toute la période</option>
          {lignes.map((l) => (
            <option key={cleMois(l)} value={cleMois(l)}>
              {nomMois(l)}
            </option>
          ))}
        </select>
      </div>

      {/* Résumé du mois choisi (ou de toute la période) */}
      {ligneChoisie && (
        <dl className="grid grid-cols-2 gap-2 @xl:grid-cols-4">
          <Chiffre
            libelle={
              moisFiltre === TOUTE_LA_PERIODE ? "Droit sur la période" : "Acquis fin de mois"
            }
            valeur={j(ligneChoisie.acquisCumules)}
          />
          <Chiffre
            libelle={
              moisFiltre === TOUTE_LA_PERIODE ? "Reste à acquérir (à ce jour)" : "Reste à acquérir"
            }
            valeur={j(
              moisFiltre === TOUTE_LA_PERIODE ? resteDepuisAujourdhui : ligneChoisie.aAcquerir,
            )}
          />
          <Chiffre
            libelle={moisFiltre === TOUTE_LA_PERIODE ? "Pris sur la période" : "Pris dans le mois"}
            valeur={j(moisFiltre === TOUTE_LA_PERIODE ? totalPris : ligneChoisie.pris)}
          />
          <Chiffre
            libelle="En attente"
            valeur={j(moisFiltre === TOUTE_LA_PERIODE ? totalAttente : ligneChoisie.enAttente)}
          />
        </dl>
      )}

      <table className="w-full table-fixed text-xs">
        <caption className="caption-bottom pt-1 text-left text-[0.68rem] text-muted-foreground">
          En jours ouvrés · ● mois en cours · grisé : hors contrat
        </caption>
        <thead className="text-muted-foreground">
          <tr>
            <th className="w-[26%] py-1 text-left font-medium">Mois</th>
            <EnTete court="Acquis" long="Acquis du mois" />
            <EnTete court="Cumul" long="Acquis cumulés depuis le début de la période" />
            <EnTete court="Reste" long="Reste à acquérir d'ici la fin de la période" />
            <EnTete court="Pris" long="Pris (absences validées)" />
            <EnTete court="Att." long="En attente de validation" />
          </tr>
        </thead>
        <tbody>
          {affichees.map((l) => (
            <LigneTableau key={cleMois(l)} l={l} actuel={cleMois(l) === moisCourant} />
          ))}
        </tbody>
      </table>

      <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer">Comment c'est calculé</summary>
        <p className="mt-1">
          {acquisition
            ? compteur === "cp"
              ? `Droits théoriques : ${DROITS_ANNUELS.cp} jours ouvrés par période complète (juin → mai), soit 2,08 j par mois couvert par le contrat, à temps plein comme à temps partiel (C. trav., art. L3141-3 et L3123-5).`
              : `Droits théoriques : ${DROITS_ANNUELS.rtt} jours par an selon l'accord d'entreprise (hypothèse), au prorata du temps de travail (${personne.tauxTempsTravail} %).`
            : "Le CET n'est pas acquis chaque mois : il est alimenté par des jours épargnés. Seules les prises sont suivies."}{" "}
          Les soldes réels restent ceux des compteurs ; « Pris » compte les absences validées, pour
          leur partie comprise dans le mois. {LIBELLES_COMPTEUR[compteur]}.
        </p>
      </details>
    </section>
  );
}

function EnTete({ court, long }: { court: string; long: string }) {
  return (
    <th className="py-1 text-right font-medium" scope="col">
      <abbr title={long} className="no-underline">
        {court}
      </abbr>
      <span className="sr-only"> ({long})</span>
    </th>
  );
}

function Chiffre({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <div className="rounded-lg bg-muted/50 p-2">
      <dt className="text-[0.7rem] leading-tight text-muted-foreground">{libelle}</dt>
      <dd className="font-display text-lg tabular-nums">{valeur}</dd>
    </div>
  );
}

const nombre = (n: number | null) => (n === null ? "—" : deuxDecimales.format(n));
const MOIS_COURTS = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc.",
];
const moisCourt = (m: Mois) => `${MOIS_COURTS[m.mois - 1]} ${String(m.annee).slice(2)}`;

function LigneTableau({ l, actuel }: { l: LigneSuivi; actuel: boolean }) {
  return (
    <tr
      className={cn(
        "border-t border-border",
        actuel && "bg-muted/60 font-semibold",
        !l.compte && "text-muted-foreground",
      )}
      title={
        actuel
          ? "Mois en cours"
          : !l.compte
            ? "Mois non couvert entièrement par le contrat"
            : undefined
      }
    >
      <td className="py-1.5 whitespace-nowrap">
        {actuel && <span aria-hidden>● </span>}
        <span aria-hidden>{moisCourt(l)}</span>
        <span className="sr-only">
          {nomMois(l)}
          {actuel ? " (mois en cours)" : ""}
          {!l.compte ? " (hors contrat)" : ""}
        </span>
      </td>
      <td className="text-right tabular-nums">{nombre(l.acquisDuMois)}</td>
      <td className="text-right tabular-nums">{nombre(l.acquisCumules)}</td>
      <td className="text-right tabular-nums">{nombre(l.aAcquerir)}</td>
      <td className="text-right tabular-nums">{nombre(l.pris)}</td>
      <td className="text-right tabular-nums">{nombre(l.enAttente)}</td>
    </tr>
  );
}
