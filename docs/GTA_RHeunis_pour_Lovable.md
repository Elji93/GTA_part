# Code GTA de RHéunis à intégrer dans Lovable

Préparé le 06/12/2026 dans Claude Code. À joindre au **prompt 14 A** (cadrage, comme référence) puis au **prompt 14 B** (intégration) du fichier `Prompts_Lovable_GTA.md`.

**Ce fichier ne remplace rien.** Il contient :
- **Partie A** : 43 fichiers **nouveaux**, absents du projet sur GitHub, à créer tels quels (sauf conflit signalé).
- **Partie B** : 12 fichiers **existants** modifiés. Pour chacun : le but de la modification, puis les changements sous forme de *diff* par rapport à la version GitHub du 02/12 (lignes « - » retirées, « + » ajoutées). Ils doivent être **fusionnés** avec la version actuelle de Lovable, jamais collés à la place. **Attention :** l'import, la liste et la fiche collaborateur (socle) ont déjà été réalisés par l'équipe dans Lovable ; leurs changements ne s'appliquent qu'après décision lors du cadrage (prompt 14 A).
- Non fournis volontairement : `src/routeTree.gen.ts` (généré automatiquement), `package.json`, `bun.lock`, `AGENTS.md`, `roadmap.md`, `drizzle.config.ts` (inchangés par rapport à GitHub), `src/lib/leave.ts` (gardé tel quel).

Toutes les données sont fictives. Aucun compte réel ni mot de passe n'y figure.

Tests attendus après intégration : **170 tests GTA réussis**, en plus des tests propres au travail de l'équipe.

## Sommaire

### Partie A — fichiers nouveaux

- `src/components/gta/administration-rh.tsx`
- `src/components/gta/bilan-rh.tsx`
- `src/components/gta/calendrier-annuel.tsx`
- `src/components/gta/choix-type-absence.tsx`
- `src/components/gta/gestion-delegations.tsx`
- `src/components/gta/historique-absences.tsx`
- `src/components/gta/notifications.tsx`
- `src/components/gta/planning-collaborateurs.tsx`
- `src/components/gta/style-statut.ts`
- `src/components/gta/suivi-compteurs.tsx`
- `src/components/gta/vue-semaine.tsx`
- `src/lib/absences/bilan.test.ts`
- `src/lib/absences/bilan.ts`
- `src/lib/absences/calendrier-annuel.ts`
- `src/lib/absences/calendrier.ts`
- `src/lib/absences/compteurs.test.ts`
- `src/lib/absences/compteurs.ts`
- `src/lib/absences/delegations-notifications.test.ts`
- `src/lib/absences/delegations.ts`
- `src/lib/absences/demandes.test.ts`
- `src/lib/absences/demandes.ts`
- `src/lib/absences/historique.test.ts`
- `src/lib/absences/historique.ts`
- `src/lib/absences/journal-compteurs.ts`
- `src/lib/absences/jours-feries.test.ts`
- `src/lib/absences/motifs-refus.ts`
- `src/lib/absences/notifications.ts`
- `src/lib/absences/periode.test.ts`
- `src/lib/absences/periode.ts`
- `src/lib/absences/solidarite.ts`
- `src/lib/absences/stockage-local.ts`
- `src/lib/absences/suivi-mensuel.test.ts`
- `src/lib/absences/suivi-mensuel.ts`
- `src/lib/absences/types-absence.test.ts`
- `src/lib/absences/types-absence.ts`
- `src/lib/collaborateurs/historique-imports.test.ts`
- `src/lib/collaborateurs/historique-imports.ts`
- `src/lib/droits.test.ts`
- `src/lib/droits.ts`
- `src/routes/absences.tsx`
- `src/routes/simulation.tsx`
- `src/test/fixtures/collaborateurs-cdc.csv`
- `src/test/recette-gta.test.ts`

### Partie B — fichiers existants à fusionner

- `README.md`
- `src/lib/config.ts`
- `src/lib/collaborateurs/types.ts`
- `src/lib/collaborateurs/import-csv.ts`
- `src/lib/collaborateurs/import-csv.test.ts`
- `src/lib/collaborateurs/store.tsx`
- `src/routes/import.tsx`
- `src/routes/collaborateurs.tsx`
- `src/components/hr/app-shell.tsx`
- `src/routes/__root.tsx`
- `src/styles.css`
- `public/exemple-collaborateurs.csv`

---

# Partie A — fichiers nouveaux

## `src/components/gta/administration-rh.tsx`

`````tsx
// Administration RH de la GTA (réservée à RH_ADMIN) :
// - calendrier des jours fériés paramétrable et journée de solidarité (décision D23) ;
// - journal des compteurs : qui a modifié quel compteur, quand, avant / après (décision D27).
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  erreurParametres,
  joursFeries,
  LIBELLES_SOLIDARITE,
  MODES_SOLIDARITE,
  nomFerieLegal,
  type ModeSolidarite,
  type ParametresCalendrier,
} from "@/lib/absences/calendrier";
import type { NomCompteur } from "@/lib/absences/compteurs";
import {
  filtrerJournal,
  LIBELLES_ORIGINE,
  type EntreeJournal,
} from "@/lib/absences/journal-compteurs";
import type { Collaborateur } from "@/lib/collaborateurs/types";
import { fmtDate } from "@/lib/format";

const deuxDecimales = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const fmtNombre = (n: number) => deuxDecimales.format(n);
import { cn } from "@/lib/utils";

const TOUS = "";
const LIBELLE_PERIODE = { N_2: "N-2", N_1: "N-1", N: "N" } as const;

export function ParametresJoursFeries({
  parametres,
  anneeInitiale,
  onEnregistrer,
  onRetirerRtt,
}: {
  parametres: ParametresCalendrier;
  anneeInitiale: number;
  onEnregistrer: (p: ParametresCalendrier) => void;
  onRetirerRtt: (annee: number) => void;
}) {
  const [annee, setAnnee] = useState(anneeInitiale);
  const [brouillon, setBrouillon] = useState(parametres);
  const [nouvelleDate, setNouvelleDate] = useState("");
  const [nouveauNom, setNouveauNom] = useState("");
  const cle = String(annee);
  const solidarite = brouillon.solidarite[cle] ?? { mode: "FRACTIONNEE" as ModeSolidarite };
  const feries = joursFeries(annee);
  const pentecote = feries.find((d) => nomFerieLegal(d) === "Lundi de Pentecôte")!;
  const jourSolidarite =
    solidarite.mode === "LUNDI_PENTECOTE"
      ? pentecote
      : solidarite.mode === "AUTRE_FERIE"
        ? (solidarite.date ?? null)
        : null;
  const modifie = JSON.stringify(brouillon) !== JSON.stringify(parametres);

  const changerSolidarite = (mode: ModeSolidarite, date?: string) =>
    setBrouillon({
      ...brouillon,
      solidarite: {
        ...brouillon.solidarite,
        [cle]: {
          ...solidarite,
          mode,
          date: mode === "AUTRE_FERIE" ? (date ?? solidarite.date) : undefined,
        },
      },
    });

  function enregistrer() {
    const erreur = erreurParametres(brouillon);
    if (erreur) {
      toast.error(erreur);
      return;
    }
    onEnregistrer(brouillon);
    toast.success("Calendrier des jours fériés enregistré");
  }

  return (
    <section className="surface space-y-4 p-4" aria-labelledby="titre-feries">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="titre-feries" className="font-display text-lg">
          Jours fériés et journée de solidarité
        </h3>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setAnnee((a) => a - 1)}
            aria-label="Année précédente"
          >
            <ChevronLeft />
          </Button>
          <span className="w-16 text-center font-display text-xl" aria-live="polite">
            {annee}
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setAnnee((a) => a + 1)}
            aria-label="Année suivante"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 @3xl:grid-cols-2">
        <fieldset className="space-y-1">
          <legend className="mb-1 text-sm font-medium">
            Jours fériés légaux : chômés dans l'entreprise ?
          </legend>
          {feries.map((d) => {
            const travaille = brouillon.feriesTravailles.includes(d);
            const solid = d === jourSolidarite;
            const mai = d.slice(5) === "05-01";
            return (
              <label
                key={d}
                className={cn("flex items-center gap-2 text-sm", solid && "text-muted-foreground")}
              >
                <input
                  type="checkbox"
                  className="accent-primary"
                  checked={!travaille && !solid}
                  disabled={mai || solid}
                  onChange={(e) =>
                    setBrouillon({
                      ...brouillon,
                      feriesTravailles: e.target.checked
                        ? brouillon.feriesTravailles.filter((x) => x !== d)
                        : [...brouillon.feriesTravailles, d],
                    })
                  }
                />
                <span className="w-24 shrink-0 tabular-nums whitespace-nowrap">{fmtDate(d)}</span>
                <span>
                  {nomFerieLegal(d)}
                  {mai && " (toujours chômé)"}
                  {solid && " (journée de solidarité, travaillé)"}
                </span>
              </label>
            );
          })}
          <p className="pt-1 text-xs text-muted-foreground">
            Seul le 1er mai est obligatoirement chômé (C. trav., art. L3133-4) ; les autres jours
            fériés le sont selon l'accord collectif ou l'usage de l'entreprise.
          </p>
        </fieldset>

        <div className="space-y-4">
          <fieldset className="space-y-1">
            <legend className="mb-1 text-sm font-medium">Journée de solidarité {annee}</legend>
            {MODES_SOLIDARITE.map((m) => (
              <label key={m} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name={`solidarite-${annee}`}
                  className="accent-primary"
                  checked={solidarite.mode === m}
                  onChange={() => changerSolidarite(m)}
                />
                {LIBELLES_SOLIDARITE[m]}
                {m === "LUNDI_PENTECOTE" && ` (${fmtDate(pentecote)})`}
                {m === "FRACTIONNEE" && " — par défaut, conforme au CDC"}
              </label>
            ))}
            {solidarite.mode === "AUTRE_FERIE" && (
              <select
                className="h-8 w-full rounded-md border border-input bg-card px-2 text-sm"
                aria-label="Jour férié travaillé"
                value={solidarite.date ?? ""}
                onChange={(e) => changerSolidarite("AUTRE_FERIE", e.target.value)}
              >
                <option value="">Choisir le jour férié…</option>
                {feries
                  .filter((d) => d.slice(5) !== "05-01")
                  .map((d) => (
                    <option key={d} value={d}>
                      {fmtDate(d)} · {nomFerieLegal(d)}
                    </option>
                  ))}
              </select>
            )}
            {solidarite.mode === "RTT" && (
              <div className="space-y-1 rounded-md bg-muted/50 p-2 text-xs">
                {solidarite.appliqueeLe ? (
                  <p>
                    RTT déjà retirés le {fmtDate(solidarite.appliqueeLe.slice(0, 10))} (une seule
                    fois par année).
                  </p>
                ) : (
                  <>
                    <p>
                      1 jour de RTT retiré à temps plein, au prorata du temps de travail sinon (C.
                      trav., art. L3133-10). Chaque retrait est inscrit au journal des compteurs.
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={modifie}
                      onClick={() => onRetirerRtt(annee)}
                    >
                      Retirer la journée de solidarité des RTT {annee}
                    </Button>
                    {modifie && <p>Enregistrez d'abord le mode choisi.</p>}
                  </>
                )}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              C. trav., art. L3133-7 à L3133-12 : 7 heures de travail non rémunérées par an pour un
              temps plein, fixées par accord ou, à défaut, par l'employeur après avis du CSE.
            </p>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-medium">
              Jours chômés propres à l'entreprise
            </legend>
            {brouillon.joursChomesAjoutes.filter((j) => j.date.startsWith(cle)).length === 0 && (
              <p className="text-xs text-muted-foreground">Aucun pour {annee}.</p>
            )}
            {brouillon.joursChomesAjoutes
              .filter((j) => j.date.startsWith(cle))
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((j) => (
                <div key={j.date} className="flex items-center justify-between gap-2 text-sm">
                  <span>
                    {fmtDate(j.date)} · {j.nom}
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    aria-label={`Retirer ${j.nom}`}
                    onClick={() =>
                      setBrouillon({
                        ...brouillon,
                        joursChomesAjoutes: brouillon.joursChomesAjoutes.filter(
                          (x) => x.date !== j.date,
                        ),
                      })
                    }
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
            <div className="flex flex-wrap gap-2">
              <Input
                type="date"
                className="h-8 w-40"
                aria-label="Date du jour chômé"
                value={nouvelleDate}
                onChange={(e) => setNouvelleDate(e.target.value)}
              />
              <Input
                className="h-8 min-w-0 flex-1"
                placeholder="Nom (ex. pont de l'Ascension)"
                aria-label="Nom du jour chômé"
                value={nouveauNom}
                onChange={(e) => setNouveauNom(e.target.value)}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  if (!nouvelleDate || !nouveauNom.trim()) {
                    toast.error("Indiquez la date et le nom du jour chômé");
                    return;
                  }
                  setBrouillon({
                    ...brouillon,
                    joursChomesAjoutes: [
                      ...brouillon.joursChomesAjoutes.filter((x) => x.date !== nouvelleDate),
                      { date: nouvelleDate, nom: nouveauNom.trim() },
                    ],
                  });
                  setNouvelleDate("");
                  setNouveauNom("");
                }}
              >
                Ajouter
              </Button>
            </div>
          </fieldset>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={enregistrer} disabled={!modifie}>
          Enregistrer le calendrier
        </Button>
        {modifie && (
          <Button variant="ghost" onClick={() => setBrouillon(parametres)}>
            Annuler les changements
          </Button>
        )}
        <p className="text-xs text-muted-foreground">
          Les durées des nouvelles demandes en tiennent compte ; celles déjà envoyées gardent leur
          durée.
        </p>
      </div>
    </section>
  );
}

export function JournalCompteurs({
  journal,
  collaborateurs,
}: {
  journal: EntreeJournal[];
  collaborateurs: Collaborateur[];
}) {
  const [idCollaborateur, setIdCollaborateur] = useState(TOUS);
  const [compteur, setCompteur] = useState<NomCompteur | "">(TOUS);
  const parId = new Map(collaborateurs.map((c) => [c.id, c]));
  const nom = (id: string) => {
    const c = parId.get(id);
    return c ? `${c.prenom} ${c.nom}` : id;
  };
  const lignes = filtrerJournal(journal, {
    idCollaborateur: idCollaborateur || undefined,
    compteur: compteur || undefined,
  });
  const concernes = [...new Set(journal.map((e) => e.idCollaborateur))].sort((a, b) =>
    nom(a).localeCompare(nom(b)),
  );

  return (
    <section className="surface space-y-3 p-4" aria-labelledby="titre-journal">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="titre-journal" className="font-display text-lg">
          Journal des compteurs
        </h3>
        <div className="flex flex-wrap gap-2">
          <select
            className="h-8 rounded-md border border-input bg-card px-2 text-sm"
            aria-label="Collaborateur"
            value={idCollaborateur}
            onChange={(e) => setIdCollaborateur(e.target.value)}
          >
            <option value={TOUS}>Tous les collaborateurs</option>
            {concernes.map((id) => (
              <option key={id} value={id}>
                {nom(id)}
              </option>
            ))}
          </select>
          <select
            className="h-8 rounded-md border border-input bg-card px-2 text-sm"
            aria-label="Compteur"
            value={compteur}
            onChange={(e) => setCompteur(e.target.value as NomCompteur | "")}
          >
            <option value={TOUS}>Tous les compteurs</option>
            <option value="cp">CP</option>
            <option value="rtt">RTT</option>
            <option value="cet">CET</option>
          </select>
        </div>
      </div>
      {lignes.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Aucune modification enregistrée. Les validations d'absences, les ajustements RH et la
          journée de solidarité y apparaîtront.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="text-left text-muted-foreground">
              <tr>
                <th className="py-1 pr-2 font-medium">Quand</th>
                <th className="pr-2 font-medium">Collaborateur</th>
                <th className="pr-2 font-medium">Compteur</th>
                <th className="pr-2 text-right font-medium">Avant</th>
                <th className="pr-2 text-right font-medium">Après</th>
                <th className="pr-2 text-right font-medium">Écart</th>
                <th className="pr-2 font-medium">Origine</th>
                <th className="font-medium">Par</th>
              </tr>
            </thead>
            <tbody>
              {lignes.map((e) => {
                const ecart = Math.round((e.apres - e.avant) * 100) / 100;
                return (
                  <tr
                    key={e.id}
                    className="border-t border-border align-top"
                    title={e.reference || undefined}
                  >
                    <td className="py-1.5 pr-2 whitespace-nowrap">
                      {fmtDate(e.le.slice(0, 10))} {e.le.slice(11, 16)}
                    </td>
                    <td className="pr-2">{nom(e.idCollaborateur)}</td>
                    <td className="pr-2 whitespace-nowrap">
                      {e.compteur.toUpperCase()}
                      {e.periode ? ` ${LIBELLE_PERIODE[e.periode]}` : ""}
                    </td>
                    <td className="pr-2 text-right tabular-nums">{fmtNombre(e.avant)}</td>
                    <td className="pr-2 text-right tabular-nums">{fmtNombre(e.apres)}</td>
                    <td
                      className={cn(
                        "pr-2 text-right tabular-nums",
                        ecart < 0 ? "text-destructive" : "text-success",
                      )}
                    >
                      {ecart > 0 ? "+" : ""}
                      {fmtNombre(ecart)}
                    </td>
                    <td className="pr-2">
                      {LIBELLES_ORIGINE[e.origine]}
                      {e.reference && (
                        <span className="block text-muted-foreground">{e.reference}</span>
                      )}
                    </td>
                    <td>{e.par === "AUTOMATIQUE" ? "Automatique" : nom(e.par)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
`````

## `src/components/gta/bilan-rh.tsx`

`````tsx
// Tableau de bord GTA des administrateurs RH (décision D18) : bilans et analyses des absences.
// Affiché uniquement pour RH_ADMIN (la page vérifie estAdministrateur).
// Les calculs sont dans src/lib/absences/bilan.ts (testés) ; ce fichier ne fait qu'afficher.
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  bilanGta,
  evolutionMensuelle,
  periodeDeLAnnee,
  periodeDuMois,
  type CpAPoser,
} from "@/lib/absences/bilan";
import { NOMS_MOIS } from "@/lib/absences/calendrier-annuel";
import type { Compteurs } from "@/lib/absences/compteurs";
import type { Absence } from "@/lib/absences/demandes";
import { infoAbsence } from "@/lib/absences/types-absence";
import type { Collaborateur } from "@/lib/collaborateurs/types";
import { libelleService } from "@/lib/config";
import { fmtNombre } from "@/lib/format";
import { cn } from "@/lib/utils";

// Deux séries validées (validate_palette.js) : absence = couleur du module, télétravail = sarcelle.
const COULEUR_ABSENCE = "var(--gta)";
const COULEUR_TELETRAVAIL = "#0D9488";
const TOUS = "tous";

const taux = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const fmtTaux = (t: number | null) => (t === null ? "—" : `${taux.format(t)} %`);
const jours = (n: number) => `${fmtNombre(n)} j`;

export function BilanRh({
  personnes,
  absences,
  compteursDe,
  aujourdhui,
  onOuvrirPersonne,
}: {
  personnes: Collaborateur[];
  absences: Absence[];
  compteursDe: (c: Collaborateur) => Compteurs;
  aujourdhui: string;
  onOuvrirPersonne: (c: Collaborateur) => void;
}) {
  const [mode, setMode] = useState<"mois" | "annee">("mois");
  const [annee, setAnnee] = useState(Number(aujourdhui.slice(0, 4)));
  const [mois, setMois] = useState(Number(aujourdhui.slice(5, 7)));
  const [service, setService] = useState(TOUS);

  const services = useMemo(
    () => [...new Set(personnes.map((p) => p.codeService))].sort((a, b) => a.localeCompare(b)),
    [personnes],
  );
  const perimetre = useMemo(
    () => (service === TOUS ? personnes : personnes.filter((p) => p.codeService === service)),
    [personnes, service],
  );
  const periode = mode === "mois" ? periodeDuMois(annee, mois) : periodeDeLAnnee(annee);
  const bilan = useMemo(
    () => bilanGta(perimetre, absences, compteursDe, periode),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [perimetre, absences, compteursDe, periode.debut, periode.fin],
  );
  const evolution = useMemo(
    () => evolutionMensuelle(perimetre, absences, annee),
    [perimetre, absences, annee],
  );

  function decaler(sens: -1 | 1) {
    if (mode === "annee") return setAnnee((a) => a + sens);
    const m = mois + sens;
    if (m < 1) {
      setMois(12);
      setAnnee((a) => a - 1);
    } else if (m > 12) {
      setMois(1);
      setAnnee((a) => a + 1);
    } else setMois(m);
  }

  const titrePeriode = mode === "mois" ? `${NOMS_MOIS[mois - 1]} ${annee}` : String(annee);

  return (
    <div className="space-y-5">
      {/* Filtres : une seule ligne au-dessus des indicateurs */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          className="flex rounded-md border border-input p-0.5"
          role="group"
          aria-label="Période"
        >
          {(["mois", "annee"] as const).map((m) => (
            <Button
              key={m}
              size="sm"
              variant={mode === m ? "default" : "ghost"}
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
            >
              {m === "mois" ? "Mois" : "Année"}
            </Button>
          ))}
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={() => decaler(-1)}
          aria-label="Période précédente"
        >
          <ChevronLeft />
        </Button>
        <span
          className="min-w-40 text-center font-display text-2xl whitespace-nowrap"
          aria-live="polite"
        >
          {titrePeriode}
        </span>
        <Button
          variant="outline"
          size="icon"
          onClick={() => decaler(1)}
          aria-label="Période suivante"
        >
          <ChevronRight />
        </Button>
        <select
          className="ml-auto h-9 rounded-md border border-input bg-card px-2 text-sm"
          value={service}
          onChange={(e) => setService(e.target.value)}
          aria-label="Service"
        >
          <option value={TOUS}>Tous les services</option>
          {services.map((s) => (
            <option key={s} value={s}>
              {libelleService(s)}
            </option>
          ))}
        </select>
      </div>

      <p className="text-xs text-muted-foreground">
        {bilan.effectif} personne(s) · {fmtNombre(bilan.joursOuvres)} jours ouvrés · absences
        validées uniquement, pour leur partie comprise dans la période. Le télétravail est un jour
        travaillé : il est compté à part.
      </p>

      {/* Indicateurs clés */}
      <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-4">
        <Tuile
          libelle="Taux d'absentéisme"
          valeur={fmtTaux(bilan.tauxAbsenteisme)}
          detail={`${jours(bilan.joursAbsence)} d'absence ÷ (${bilan.effectif} × ${fmtNombre(bilan.joursOuvres)} j ouvrés) · ${bilan.personnesAbsentes} personne(s) absente(s), ${bilan.nombreAbsences} absence(s)`}
        />
        <Tuile
          libelle="Dont santé (maladie, AT, MP)"
          valeur={fmtTaux(bilan.tauxMaladie)}
          detail={`${jours(bilan.joursMaladie)} d'arrêt sur la période`}
        />
        <Tuile
          libelle="Télétravail"
          valeur={jours(bilan.joursTeletravail)}
          detail={`${fmtTaux(bilan.tauxTeletravail)} des jours ouvrés · non compté comme absence`}
        />
        <Tuile
          libelle="Demandes en attente"
          valeur={String(bilan.enAttente.nombre)}
          detail={`${jours(bilan.enAttente.jours)} demandés, à valider par les managers`}
        />
      </div>

      <div className="grid gap-4 @3xl:grid-cols-2">
        <section className="surface space-y-3 p-4" aria-labelledby="titre-evolution">
          <h3 id="titre-evolution" className="font-display text-lg">
            Évolution mensuelle {annee}
          </h3>
          <GraphiqueMensuel lignes={evolution} moisActif={mode === "mois" ? mois : null} />
        </section>

        <section className="surface space-y-3 p-4" aria-labelledby="titre-types">
          <h3 id="titre-types" className="font-display text-lg">
            Absences par type · {titrePeriode}
          </h3>
          {bilan.parType.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucune absence validée sur la période.</p>
          ) : (
            <ul className="space-y-2">
              {bilan.parType.map((t) => {
                const info = infoAbsence(t.code);
                const max = bilan.parType[0]!.jours;
                return (
                  <li
                    key={t.code}
                    className="grid grid-cols-[minmax(0,11rem)_1fr_4.5rem] items-center gap-2 text-sm"
                  >
                    <span className="truncate" title={info.libelle}>
                      {info.libelle}
                    </span>
                    <span className="h-3 rounded-r bg-muted/60" aria-hidden>
                      <span
                        className="block h-3 rounded-r"
                        style={{
                          width: `${(t.jours / max) * 100}%`,
                          backgroundColor: info.couleur,
                        }}
                        title={`${info.libelle} : ${jours(t.jours)}, ${t.nombre} absence(s)`}
                      />
                    </span>
                    <span className="text-right tabular-nums">{jours(t.jours)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="surface space-y-3 p-4" aria-labelledby="titre-services">
        <h3 id="titre-services" className="font-display text-lg">
          Par service · {titrePeriode}
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="py-1 pr-2 font-medium">Service</th>
                <th className="px-2 text-right font-medium">Effectif</th>
                <th className="px-2 text-right font-medium">Jours d'absence</th>
                <th className="w-2/5 px-2 font-medium">Taux d'absentéisme</th>
                <th className="pl-2 text-right font-medium">Télétravail</th>
              </tr>
            </thead>
            <tbody>
              {bilan.parService.map((s) => {
                const max = Math.max(...bilan.parService.map((x) => x.taux ?? 0), 0.1);
                return (
                  <tr key={s.service} className="border-t border-border">
                    <td className="py-1.5 pr-2">{libelleService(s.service)}</td>
                    <td className="px-2 text-right tabular-nums">{s.effectif}</td>
                    <td className="px-2 text-right tabular-nums">{fmtNombre(s.joursAbsence)}</td>
                    <td className="px-2">
                      <span className="flex items-center gap-2">
                        <span className="h-2.5 flex-1 rounded-r bg-muted/60" aria-hidden>
                          <span
                            className="block h-2.5 rounded-r"
                            style={{
                              width: `${((s.taux ?? 0) / max) * 100}%`,
                              backgroundColor: COULEUR_ABSENCE,
                            }}
                          />
                        </span>
                        <span className="w-14 text-right tabular-nums">{fmtTaux(s.taux)}</span>
                      </span>
                    </td>
                    <td className="pl-2 text-right tabular-nums">{jours(s.joursTeletravail)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-4 @3xl:grid-cols-2">
        <section className="surface space-y-2 p-4" aria-labelledby="titre-soldes">
          <h3 id="titre-soldes" className="font-display text-lg">
            Soldes moyens actuels
          </h3>
          {bilan.soldesMoyens ? (
            <dl className="grid grid-cols-3 gap-3 text-center">
              {(
                [
                  ["CP", bilan.soldesMoyens.cp],
                  ["RTT", bilan.soldesMoyens.rtt],
                  ["CET", bilan.soldesMoyens.cet],
                ] as const
              ).map(([nom, v]) => (
                <div key={nom} className="rounded-lg bg-muted/50 p-2">
                  <dt className="text-xs text-muted-foreground">{nom}</dt>
                  <dd className="font-display text-2xl tabular-nums">
                    {v.toLocaleString("fr-FR", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">—</p>
          )}
          <p className="text-xs text-muted-foreground">
            Moyenne par personne sur {bilan.effectif} personne(s), à la date du jour.
          </p>
        </section>

        <section className="surface space-y-2 p-4" aria-labelledby="titre-cp">
          <h3 id="titre-cp" className="font-display text-lg">
            CP anciens à poser avant le 31 mai
          </h3>
          <p className="text-xs text-muted-foreground">
            Jours N-2 (reliquat) et N-1 (acquis) restants : les 10 soldes les plus élevés.
          </p>
          <ListeCp lignes={bilan.cpAPoser} onOuvrir={onOuvrirPersonne} />
        </section>
      </div>
    </div>
  );
}

function Tuile({ libelle, valeur, detail }: { libelle: string; valeur: string; detail: string }) {
  return (
    <div className="surface p-4">
      <p className="text-sm text-muted-foreground">{libelle}</p>
      <p className="mt-1 font-display text-3xl tabular-nums">{valeur}</p>
      <p className="text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}

function ListeCp({
  lignes,
  onOuvrir,
}: {
  lignes: CpAPoser[];
  onOuvrir: (c: Collaborateur) => void;
}) {
  if (lignes.length === 0)
    return <p className="text-sm text-muted-foreground">Aucun CP ancien restant.</p>;
  return (
    <ol className="divide-y divide-border text-sm">
      {lignes.map(({ personne, jours: j }) => (
        <li key={personne.id} className="flex items-center justify-between gap-2 py-1.5">
          <button
            type="button"
            className="min-w-0 truncate text-left hover:underline"
            onClick={() => onOuvrir(personne)}
          >
            {personne.prenom} {personne.nom}
            <span className="ml-1 text-xs text-muted-foreground">
              · {libelleService(personne.codeService)}
            </span>
          </button>
          <span className="tabular-nums">{jours(j)}</span>
        </li>
      ))}
    </ol>
  );
}

/** Colonnes groupées : absence et télétravail, une seule échelle (jours). */
function GraphiqueMensuel({
  lignes,
  moisActif,
}: {
  lignes: { mois: number; absence: number; teletravail: number }[];
  moisActif: number | null;
}) {
  const max = Math.max(1, ...lignes.flatMap((l) => [l.absence, l.teletravail]));
  const total = lignes.reduce((n, l) => n + l.absence + l.teletravail, 0);
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-4 text-xs" aria-hidden>
        <Legende couleur={COULEUR_ABSENCE} libelle="Jours d'absence" />
        <Legende couleur={COULEUR_TELETRAVAIL} libelle="Jours de télétravail" />
        <span className="ml-auto text-muted-foreground">max {jours(max)}</span>
      </div>
      {total === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Aucune absence ni télétravail validé cette année.
        </p>
      ) : (
        <div className="flex h-40 items-end gap-1 border-b border-border" aria-hidden>
          {lignes.map((l) => (
            <div
              key={l.mois}
              className={cn(
                "flex h-full flex-1 items-end justify-center gap-0.5 rounded-t px-0.5",
                moisActif === l.mois && "bg-muted",
              )}
              title={`${NOMS_MOIS[l.mois - 1]} : ${jours(l.absence)} d'absence, ${jours(l.teletravail)} de télétravail`}
            >
              {(
                [
                  [l.absence, COULEUR_ABSENCE],
                  [l.teletravail, COULEUR_TELETRAVAIL],
                ] as const
              ).map(([v, couleur], i) => (
                <span
                  key={i}
                  className="w-1/2 max-w-3 rounded-t"
                  style={{ height: `${(v / max) * 100}%`, backgroundColor: couleur }}
                />
              ))}
            </div>
          ))}
        </div>
      )}
      <div className="flex gap-1 text-center text-[0.65rem] text-muted-foreground" aria-hidden>
        {lignes.map((l) => (
          <span key={l.mois} className="flex-1">
            {NOMS_MOIS[l.mois - 1]!.slice(0, 3)}
          </span>
        ))}
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-xs text-muted-foreground">
          Voir les données en tableau
        </summary>
        <table className="mt-2 w-full text-xs">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="font-medium">Mois</th>
              <th className="text-right font-medium">Absence</th>
              <th className="text-right font-medium">Télétravail</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={l.mois} className="border-t border-border">
                <td>{NOMS_MOIS[l.mois - 1]}</td>
                <td className="text-right tabular-nums">{jours(l.absence)}</td>
                <td className="text-right tabular-nums">{jours(l.teletravail)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

function Legende({ couleur, libelle }: { couleur: string; libelle: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="size-2.5 rounded-sm" style={{ backgroundColor: couleur }} />
      {libelle}
    </span>
  );
}
`````

## `src/components/gta/calendrier-annuel.tsx`

`````tsx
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
`````

## `src/components/gta/choix-type-absence.tsx`

`````tsx
// Choix du type d'absence : une catégorie dépliable par groupe (Congés et repos, Maladie…),
// avec la couleur et l'abréviation de chaque type. Navigation au clavier : Tab, Entrée, flèches.
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import type { TypeAbsence } from "@/lib/absences/demandes";
import {
  couleurTexte,
  estAbsence,
  infoAbsence,
  typesParCategorie,
  type CategorieAbsence,
} from "@/lib/absences/types-absence";
import { styleStatut } from "./style-statut";
import { cn } from "@/lib/utils";

export function PastilleType({ code, className }: { code: string; className?: string }) {
  const info = infoAbsence(code);
  return (
    <span
      className={cn(
        "inline-flex h-5 w-9 shrink-0 items-center justify-center rounded text-[0.6rem] font-bold",
        className,
      )}
      style={
        estAbsence(code)
          ? { background: info.couleur, color: couleurTexte(info.couleur) }
          : { ...styleStatut(info.couleur, "VALIDEE", true), color: info.couleur }
      }
      aria-hidden
    >
      {info.abreviation}
    </span>
  );
}

export function ChoixTypeAbsence({
  valeur,
  onChange,
}: {
  valeur: TypeAbsence;
  onChange: (type: TypeAbsence) => void;
}) {
  const groupes = typesParCategorie();
  const categorieChoisie = infoAbsence(valeur).categorie;
  const [ouvertes, setOuvertes] = useState<Set<CategorieAbsence>>(new Set([categorieChoisie]));

  function basculer(categorie: CategorieAbsence, ouverte: boolean) {
    setOuvertes((s) => {
      const copie = new Set(s);
      if (ouverte) copie.add(categorie);
      else copie.delete(categorie);
      return copie;
    });
  }

  return (
    <fieldset className="space-y-1.5">
      <legend className="mb-1 text-sm">Type (absence ou télétravail)</legend>
      {groupes.map((g) => {
        const contientChoix = g.categorie === categorieChoisie;
        return (
          <details
            key={g.categorie}
            open={ouvertes.has(g.categorie)}
            onToggle={(e) => basculer(g.categorie, e.currentTarget.open)}
            className="group rounded-lg border border-border bg-card"
          >
            <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
              <ChevronRight
                className="size-4 shrink-0 transition-transform group-open:rotate-90"
                aria-hidden
              />
              <span className="flex-1">{g.libelle}</span>
              {contientChoix && !ouvertes.has(g.categorie) && <PastilleType code={valeur} />}
              <span className="text-xs font-normal text-muted-foreground">{g.types.length}</span>
            </summary>
            <div className="space-y-0.5 px-2 pb-2">
              {g.types.map((t) => (
                <label
                  key={t.code}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted",
                    valeur === t.code && "bg-muted font-medium",
                  )}
                >
                  <input
                    type="radio"
                    name="type-absence"
                    value={t.code}
                    checked={valeur === t.code}
                    aria-label={t.libelle}
                    onChange={() => onChange(t.code as TypeAbsence)}
                    className="accent-primary"
                  />
                  <PastilleType code={t.code} />
                  <span>{t.libelle}</span>
                </label>
              ))}
            </div>
          </details>
        );
      })}
    </fieldset>
  );
}
`````

## `src/components/gta/gestion-delegations.tsx`

`````tsx
// Délégation des validations (décision D25) : délégataire par défaut (automatique pendant les
// absences validées du manager) et délégations manuelles avec dates. Visible par les managers
// (pour eux-mêmes) et par les administrateurs (pour n'importe quel manager).
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  erreurDelegation,
  peutRecevoirDelegation,
  type Delegation,
  type DelegationActive,
} from "@/lib/absences/delegations";
import type { Absence } from "@/lib/absences/demandes";
import { estAbsence } from "@/lib/absences/types-absence";
import type { Collaborateur } from "@/lib/collaborateurs/types";
import { estAdministrateur, type Utilisateur } from "@/lib/droits";
import { fmtDate } from "@/lib/format";

const nomDe = (c: Collaborateur | undefined) => (c ? `${c.prenom} ${c.nom}` : "—");

export function GestionDelegations({
  utilisateur,
  collaborateurs,
  absences,
  delegations,
  parDefaut,
  actives,
  aujourdhui,
  onAjouter,
  onSupprimer,
  onParDefaut,
}: {
  utilisateur: Utilisateur;
  collaborateurs: Collaborateur[];
  absences: Absence[];
  delegations: Delegation[];
  parDefaut: Record<string, string>;
  actives: DelegationActive[];
  aujourdhui: string;
  onAjouter: (d: Delegation) => void;
  onSupprimer: (id: string) => void;
  onParDefaut: (idManager: string, idDelegataire: string) => void;
}) {
  const parId = new Map(collaborateurs.map((c) => [c.id, c]));
  const managers = collaborateurs
    .filter((c) => c.profilAcces === "MANAGER")
    .sort((a, b) => a.nom.localeCompare(b.nom));
  const admin = estAdministrateur(utilisateur);
  const [idManager, setIdManager] = useState(admin ? (managers[0]?.id ?? "") : utilisateur.id);
  // Prochaine absence validée du manager : sert à préremplir les dates.
  const prochaine = absences
    .filter(
      (a) =>
        a.idCollaborateur === idManager &&
        a.statut === "VALIDEE" &&
        estAbsence(a.type) &&
        a.dateFin >= aujourdhui,
    )
    .sort((a, b) => a.dateDebut.localeCompare(b.dateDebut))[0];
  const [idDelegataire, setIdDelegataire] = useState("");
  const [debut, setDebut] = useState(prochaine?.dateDebut ?? aujourdhui);
  const [fin, setFin] = useState(prochaine?.dateFin ?? aujourdhui);

  const recoivent = collaborateurs
    .filter((c) => c.id !== idManager && peutRecevoirDelegation(c))
    .sort((a, b) => a.nom.localeCompare(b.nom));
  const sesDelegations = delegations
    .filter((d) => d.idManager === idManager && d.fin >= aujourdhui)
    .sort((a, b) => a.debut.localeCompare(b.debut));
  const pourMoi = actives.filter((a) => a.idDelegataire === utilisateur.id);

  if (!admin && utilisateur.profil !== "MANAGER" && pourMoi.length === 0) return null;

  function ajouter() {
    const d: Delegation = {
      id: `D${Date.now()}`,
      idManager,
      idDelegataire,
      debut,
      fin,
      creePar: utilisateur.id,
      creeLe: new Date().toISOString(),
    };
    const erreur = erreurDelegation(d, parId);
    if (erreur) {
      toast.error(erreur);
      return;
    }
    onAjouter(d);
    toast.success(
      `Validations de ${nomDe(parId.get(idManager))} confiées à ${nomDe(parId.get(idDelegataire))} du ${fmtDate(debut)} au ${fmtDate(fin)}`,
    );
  }

  return (
    <section className="surface space-y-3 p-4" aria-labelledby="titre-delegations">
      <p id="titre-delegations" className="eyebrow">
        Délégation des validations
      </p>

      {pourMoi.length > 0 && (
        <div className="rounded-md border border-primary/50 bg-primary/10 p-2 text-xs">
          {pourMoi.map((a) => (
            <p key={a.idManager}>
              Vous validez pour <strong>{nomDe(parId.get(a.idManager))}</strong>{" "}
              {a.origine === "MANUELLE" ? `jusqu'au ${fmtDate(a.jusquAu!)}` : "(absence en cours)"}.
            </p>
          ))}
        </div>
      )}

      {(admin || utilisateur.profil === "MANAGER") && (
        <>
          {admin && (
            <label className="block text-xs">
              Manager
              <select
                className="mt-1 h-8 w-full rounded-md border border-input bg-card px-2 text-sm"
                value={idManager}
                onChange={(e) => setIdManager(e.target.value)}
              >
                {managers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {nomDe(m)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {actives
            .filter((a) => a.idManager === idManager)
            .map((a) => (
              <p key={a.idDelegataire} className="text-xs">
                Aujourd'hui, <strong>{nomDe(parId.get(a.idDelegataire))}</strong> valide à la place
                de {admin ? nomDe(parId.get(idManager)) : "vous"} (
                {a.origine === "MANUELLE" ? "délégation" : "automatique, pendant l'absence"}).
              </p>
            ))}

          <label className="block text-xs">
            Délégataire par défaut, automatique pendant les absences validées
            <select
              className="mt-1 h-8 w-full rounded-md border border-input bg-card px-2 text-sm"
              value={parDefaut[idManager] ?? ""}
              onChange={(e) => onParDefaut(idManager, e.target.value)}
            >
              <option value="">Aucun</option>
              {recoivent.map((c) => (
                <option key={c.id} value={c.id}>
                  {nomDe(c)} · {c.profilAcces}
                </option>
              ))}
            </select>
          </label>

          <fieldset className="space-y-2 rounded-md bg-muted/40 p-2">
            <legend className="text-xs font-medium">Nouvelle délégation, pour une période</legend>
            <select
              className="h-8 w-full rounded-md border border-input bg-card px-2 text-sm"
              value={idDelegataire}
              onChange={(e) => setIdDelegataire(e.target.value)}
              aria-label="Délégataire"
            >
              <option value="">Confier à…</option>
              {recoivent.map((c) => (
                <option key={c.id} value={c.id}>
                  {nomDe(c)} · {c.profilAcces}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="date"
                className="h-8"
                aria-label="Début"
                value={debut}
                onChange={(e) => setDebut(e.target.value)}
              />
              <Input
                type="date"
                className="h-8"
                aria-label="Fin"
                value={fin}
                onChange={(e) => setFin(e.target.value)}
              />
            </div>
            {prochaine && (
              <p className="text-[0.7rem] text-muted-foreground">
                Dates préremplies avec la prochaine absence validée ({fmtDate(prochaine.dateDebut)}{" "}
                → {fmtDate(prochaine.dateFin)}).
              </p>
            )}
            <Button size="sm" onClick={ajouter}>
              {admin ? "Confier ses validations" : "Confier mes validations"}
            </Button>
          </fieldset>

          {sesDelegations.length > 0 && (
            <ul className="space-y-1 text-xs">
              {sesDelegations.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2">
                  <span>
                    {nomDe(parId.get(d.idDelegataire))} · {fmtDate(d.debut)} → {fmtDate(d.fin)}
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    aria-label="Supprimer la délégation"
                    onClick={() => onSupprimer(d.id)}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
`````

## `src/components/gta/historique-absences.tsx`

`````tsx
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
`````

## `src/components/gta/notifications.tsx`

`````tsx
// Cloche des notifications de la GTA (décision D26), avec la liste des notifications non lues.
// Les notifications flottantes (à l'ouverture et au changement de compte) sont lancées par la page.
import { Bell, Check, CheckCircle2, Clock, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Notification } from "@/lib/absences/notifications";
import { cn } from "@/lib/utils";

const ICONES = {
  VALIDEE: CheckCircle2,
  REFUSEE: XCircle,
  ANNULEE: XCircle,
  A_TRAITER: Clock,
} as const;

export function ClocheNotifications({
  notifications,
  onLire,
  onToutLire,
}: {
  notifications: Notification[];
  onLire: (cle: string) => void;
  onToutLire: () => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const zone = useRef<HTMLDivElement>(null);
  const n = notifications.length;

  useEffect(() => {
    if (!ouvert) return;
    const fermer = (e: MouseEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent ? e.key === "Escape" : !zone.current?.contains(e.target as Node)
      )
        setOuvert(false);
    };
    document.addEventListener("mousedown", fermer);
    document.addEventListener("keydown", fermer);
    return () => {
      document.removeEventListener("mousedown", fermer);
      document.removeEventListener("keydown", fermer);
    };
  }, [ouvert]);

  return (
    <div className="relative" ref={zone}>
      <Button
        variant="outline"
        className="relative"
        aria-expanded={ouvert}
        aria-label={n ? `Notifications : ${n} non lue(s)` : "Notifications : aucune nouvelle"}
        onClick={() => setOuvert((o) => !o)}
      >
        <Bell className={cn(n > 0 && "animate-pulse")} />
        Notifications
        {n > 0 && (
          <span className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-destructive text-xs font-bold text-white">
            {n > 9 ? "9+" : n}
          </span>
        )}
      </Button>
      {ouvert && (
        <div
          className="absolute right-0 z-30 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card p-3 shadow-lg"
          role="dialog"
          aria-label="Notifications"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="font-display text-lg">Notifications</p>
            {n > 0 && (
              <Button size="sm" variant="ghost" onClick={onToutLire}>
                Tout marquer comme lu
              </Button>
            )}
          </div>
          {n === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              Aucune nouvelle notification.
            </p>
          ) : (
            <ul className="max-h-96 space-y-2 overflow-y-auto">
              {notifications.map((x) => {
                const Icone = ICONES[x.genre];
                return (
                  <li
                    key={x.cle}
                    className={cn(
                      "flex items-start gap-2 rounded-lg border p-2 text-sm",
                      x.genre === "REFUSEE" || x.genre === "ANNULEE"
                        ? "border-destructive/40 bg-destructive/5"
                        : x.genre === "VALIDEE"
                          ? "border-success/40 bg-success/5"
                          : "border-warning/50 bg-warning/10",
                    )}
                  >
                    <Icone className="mt-0.5 size-4 shrink-0" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{x.titre}</span>
                      <span className="block text-xs text-muted-foreground">{x.detail}</span>
                    </span>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-7"
                      aria-label="Marquer comme lu"
                      onClick={() => onLire(x.cle)}
                    >
                      <Check />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
`````

## `src/components/gta/planning-collaborateurs.tsx`

`````tsx
// Planning mensuel de plusieurs collaborateurs : une ligne par personne, une colonne par jour calendaire.
// Clic sur une case : saisir une absence pour cette personne (si on en a le droit).
// Clic sur un nom : ouvrir son calendrier annuel individuel.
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
`````

## `src/components/gta/style-statut.ts`

`````ts
import type { CSSProperties } from "react";
import type { StatutAbsence } from "@/lib/absences/demandes";

/**
 * Style d'une absence selon son statut : plein (validée), hachuré (en attente), pointillé (brouillon).
 * Le télétravail a un style à part : teinte claire avec contour.
 */
export function styleStatut(
  couleur: string,
  statut: StatutAbsence,
  travail = false,
): CSSProperties {
  // Télétravail (jour travaillé) : teinte claire et contour, pour ne pas ressembler à une absence.
  if (travail) {
    const contour = {
      outline: `2px ${statut === "BROUILLON" ? "dashed" : "solid"} ${couleur}`,
      outlineOffset: "-2px",
    };
    if (statut === "EN_ATTENTE") {
      return {
        background: `repeating-linear-gradient(135deg, ${couleur}40 0 4px, transparent 4px 8px)`,
        ...contour,
      };
    }
    return { background: `${couleur}${statut === "VALIDEE" ? "33" : "14"}`, ...contour };
  }
  if (statut === "VALIDEE") return { background: couleur };
  if (statut === "EN_ATTENTE") {
    return {
      background: `repeating-linear-gradient(135deg, ${couleur} 0 4px, ${couleur}80 4px 8px)`,
    };
  }
  return { background: `${couleur}26`, outline: `2px dashed ${couleur}`, outlineOffset: "-2px" };
}
`````

## `src/components/gta/suivi-compteurs.tsx`

`````tsx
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
}: {
  personne: Collaborateur;
  absences: Absence[];
  aujourdhui: string;
}) {
  const [compteur, setCompteur] = useState<CompteurSuivi>("cp");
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
`````

## `src/components/gta/vue-semaine.tsx`

`````tsx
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
`````

## `src/lib/absences/bilan.test.ts`

`````ts
import { describe, expect, it } from "vitest";
import type { Collaborateur } from "../collaborateurs/types";
import {
  bilanGta,
  evolutionMensuelle,
  joursOuvres,
  periodeDeLAnnee,
  periodeDuMois,
  pourcentage,
} from "./bilan";
import { compteursInitiaux } from "./compteurs";
import type { Absence, StatutAbsence, TypeAbsence } from "./demandes";

const personne = (id: string, service: string, soldeCp: number, soldeRtt: number) =>
  ({
    id,
    nom: `NOM${id}`,
    prenom: "P",
    codeService: service,
    soldeCp,
    soldeRtt,
    idManager: null,
  }) as Collaborateur;

const personnes = [
  personne("1", "IT", 10, 2),
  personne("2", "IT", 5.5, 1),
  personne("3", "COMPTA", 0, 0.25),
];

let n = 0;
const absence = (
  idCollaborateur: string,
  type: TypeAbsence,
  dateDebut: string,
  dateFin: string,
  statut: StatutAbsence = "VALIDEE",
): Absence => ({
  id: `A${++n}`,
  idCollaborateur,
  type,
  dateDebut,
  momentDebut: "MATIN",
  dateFin,
  momentFin: "SOIR",
  commentaire: "",
  statut,
  duree: 0,
  motif: null,
  decidePar: null,
  decideLe: null,
});

const absences = [
  absence("1", "CP", "2027-01-18", "2027-01-20"), // 3 j
  absence("2", "MALADIE", "2027-01-25", "2027-01-26"), // 2 j
  absence("3", "CP", "2027-01-29", "2027-02-02"), // 1 j en janvier, 2 j en février
  absence("1", "TELETRAVAIL", "2027-01-21", "2027-01-22"), // 2 j, pas une absence
  { ...absence("3", "RTT", "2027-01-27", "2027-01-27", "EN_ATTENTE"), duree: 1 },
  absence("2", "CP", "2027-01-11", "2027-01-12", "REFUSEE"), // ignorée
  absence("99", "CP", "2027-01-11", "2027-01-12"), // personne hors du périmètre : ignorée
];

const compteursDe = (c: Collaborateur) => compteursInitiaux(c);

describe("bilan GTA du tableau de bord RH", () => {
  it("compte les jours ouvrés de la période, jours fériés exclus", () => {
    expect(periodeDuMois(2027, 1)).toEqual({ debut: "2027-01-01", fin: "2027-01-31" });
    expect(periodeDuMois(2027, 12)).toEqual({ debut: "2027-12-01", fin: "2027-12-31" });
    expect(joursOuvres(periodeDuMois(2027, 1))).toBe(20); // 1er janvier férié
    expect(joursOuvres(periodeDuMois(2027, 2))).toBe(20);
    expect(pourcentage(1, 0)).toBeNull();
    expect(pourcentage(9, 98 * 254)).toBe(0.04); // un petit taux reste visible
  });

  it("calcule l'absentéisme sur les absences validées, sans le télétravail", () => {
    const b = bilanGta(personnes, absences, compteursDe, periodeDuMois(2027, 1));
    expect(b).toMatchObject({
      effectif: 3,
      joursOuvres: 20,
      joursAbsence: 6,
      joursMaladie: 2,
      joursTeletravail: 2,
      tauxAbsenteisme: 10, // 6 ÷ (3 × 20)
      tauxMaladie: 3.33,
      tauxTeletravail: 3.33,
      nombreAbsences: 3,
      personnesAbsentes: 3,
      enAttente: { nombre: 1, jours: 1 },
    });
    expect(b.parType).toEqual([
      { code: "CP", jours: 4, nombre: 2 },
      { code: "MALADIE", jours: 2, nombre: 1 },
    ]);
    expect(b.parService).toEqual([
      { service: "IT", effectif: 2, joursAbsence: 5, joursTeletravail: 2, taux: 12.5 },
      { service: "COMPTA", effectif: 1, joursAbsence: 1, joursTeletravail: 0, taux: 5 },
    ]);
  });

  it("ne garde que la partie d'une absence comprise dans la période (29/01 → 02/02)", () => {
    const fevrier = bilanGta(personnes, absences, compteursDe, periodeDuMois(2027, 2));
    expect(fevrier.joursAbsence).toBe(2);
    expect(fevrier.tauxAbsenteisme).toBe(3.33);
    expect(evolutionMensuelle(personnes, absences, 2027).slice(0, 3)).toEqual([
      { mois: 1, absence: 6, teletravail: 2 },
      { mois: 2, absence: 2, teletravail: 0 },
      { mois: 3, absence: 0, teletravail: 0 },
    ]);
    expect(bilanGta(personnes, absences, compteursDe, periodeDeLAnnee(2027)).joursAbsence).toBe(8);
  });

  it("donne les soldes moyens exacts et les CP anciens à poser", () => {
    const b = bilanGta(personnes, absences, compteursDe, periodeDuMois(2027, 1));
    expect(b.soldesMoyens).toEqual({ cp: 5.17, rtt: 1.08, cet: 0 });
    expect(b.cpAPoser.map((l) => [l.personne.id, l.jours])).toEqual([
      ["1", 10],
      ["2", 5.5],
    ]);
  });

  it("reste lisible pour une liste vide", () => {
    const b = bilanGta([], absences, compteursDe, periodeDuMois(2027, 1));
    expect(b).toMatchObject({ effectif: 0, joursAbsence: 0, tauxAbsenteisme: null });
    expect(b.soldesMoyens).toBeNull();
  });
});
`````

## `src/lib/absences/bilan.ts`

`````ts
// Bilan GTA pour le tableau de bord des administrateurs RH (décision D18).
// Réservé aux RH_ADMIN : l'appelant vérifie estAdministrateur (src/lib/droits.ts).
//
// Règles de calcul :
// - seules les absences VALIDEES comptent, pour leur seule partie comprise dans la période ;
// - le télétravail n'est jamais une absence (D14) : il est compté à part ;
// - taux d'absentéisme = jours d'absence ÷ (effectif × jours ouvrés de la période) ;
// - les jours sont additionnés en demi-journées entières et les soldes en centièmes :
//   aucune erreur d'arrondi.
import type { Collaborateur } from "../collaborateurs/types";
import { ajouterJours } from "./calendrier";
import { soldesTotaux, type Compteurs } from "./compteurs";
import type { Absence, TypeAbsence } from "./demandes";
import { dureeAbsence } from "./periode";
import { estAbsence, infoAbsence } from "./types-absence";

export interface PeriodeBilan {
  debut: string; // AAAA-MM-JJ, inclus
  fin: string; // AAAA-MM-JJ, inclus
}

export function periodeDuMois(annee: number, mois: number): PeriodeBilan {
  const debut = `${annee}-${String(mois).padStart(2, "0")}-01`;
  const suivant =
    mois === 12 ? `${annee + 1}-01-01` : `${annee}-${String(mois + 1).padStart(2, "0")}-01`;
  return { debut, fin: ajouterJours(suivant, -1) };
}

export function periodeDeLAnnee(annee: number): PeriodeBilan {
  return { debut: `${annee}-01-01`, fin: `${annee}-12-31` };
}

/** Jours ouvrés (lundi-vendredi hors jours fériés) de la période. */
export function joursOuvres({ debut, fin }: PeriodeBilan) {
  return dureeAbsence({ dateDebut: debut, momentDebut: "MATIN", dateFin: fin, momentFin: "SOIR" });
}

/** Pourcentage à deux décimales (un petit taux ne s'affiche pas « 0 % ») ; null si le dénominateur est nul. */
export function pourcentage(numerateur: number, denominateur: number) {
  if (denominateur <= 0) return null;
  return Math.round((numerateur / denominateur) * 10000) / 100;
}

const demiJournees = (a: Absence, p: PeriodeBilan) =>
  Math.round(dureeAbsence(a, p.debut, p.fin) * 2);

export interface LigneType {
  code: TypeAbsence;
  jours: number;
  nombre: number; // nombre d'absences touchant la période
}

export interface LigneService {
  service: string;
  effectif: number;
  joursAbsence: number;
  joursTeletravail: number;
  taux: number | null;
}

export interface LigneMois {
  mois: number; // 1 à 12
  absence: number;
  teletravail: number;
}

export interface CpAPoser {
  personne: Collaborateur;
  jours: number; // N-2 + N-1
}

export interface BilanGta {
  effectif: number;
  joursOuvres: number;
  joursAbsence: number;
  joursMaladie: number; // catégorie « Santé » : maladie, accident du travail, maladie professionnelle
  joursTeletravail: number;
  tauxAbsenteisme: number | null;
  tauxMaladie: number | null;
  tauxTeletravail: number | null;
  nombreAbsences: number;
  personnesAbsentes: number;
  parType: LigneType[]; // absences seulement, du plus grand nombre de jours au plus petit
  parService: LigneService[]; // du taux le plus élevé au plus faible
  enAttente: { nombre: number; jours: number };
  soldesMoyens: { cp: number; rtt: number; cet: number } | null;
  cpAPoser: CpAPoser[]; // les 10 plus gros reliquats N-2 + N-1, à poser avant le 31 mai
}

export function bilanGta(
  personnes: Collaborateur[],
  absences: Absence[],
  compteursDe: (c: Collaborateur) => Compteurs,
  periode: PeriodeBilan,
): BilanGta {
  const ids = new Set(personnes.map((p) => p.id));
  const serviceDe = new Map(personnes.map((p) => [p.id, p.codeService]));
  const ouvres = joursOuvres(periode);
  const effectif = personnes.length;
  const capacite = effectif * ouvres;

  let absence = 0;
  let maladie = 0;
  let teletravail = 0;
  let nombreAbsences = 0;
  const absents = new Set<string>();
  const parType = new Map<TypeAbsence, { demi: number; nombre: number }>();
  const parService = new Map<string, { absence: number; teletravail: number }>();

  absences
    .filter((a) => a.statut === "VALIDEE" && ids.has(a.idCollaborateur))
    .forEach((a) => {
      const demi = demiJournees(a, periode);
      if (demi === 0) return;
      const service = serviceDe.get(a.idCollaborateur) ?? "";
      const ligneService = parService.get(service) ?? { absence: 0, teletravail: 0 };
      if (!estAbsence(a.type)) {
        teletravail += demi;
        ligneService.teletravail += demi;
      } else {
        absence += demi;
        ligneService.absence += demi;
        nombreAbsences++;
        absents.add(a.idCollaborateur);
        if (infoAbsence(a.type).categorie === "SANTE") maladie += demi;
        const t = parType.get(a.type) ?? { demi: 0, nombre: 0 };
        parType.set(a.type, { demi: t.demi + demi, nombre: t.nombre + 1 });
      }
      parService.set(service, ligneService);
    });

  const effectifs = new Map<string, number>();
  personnes.forEach((p) => effectifs.set(p.codeService, (effectifs.get(p.codeService) ?? 0) + 1));

  const enAttente = absences.filter((a) => a.statut === "EN_ATTENTE" && ids.has(a.idCollaborateur));

  const centiemes = (n: number) => Math.round(n * 100);
  const moyenne = (total: number) => Math.round(total / effectif) / 100;
  let cp = 0;
  let rtt = 0;
  let cet = 0;
  const cpAPoser: CpAPoser[] = [];
  personnes.forEach((p) => {
    const c = compteursDe(p);
    const s = soldesTotaux(c);
    cp += centiemes(s.soldeCp);
    rtt += centiemes(s.soldeRtt);
    cet += centiemes(s.soldeCet);
    const anciens = (centiemes(c.cp.N_2) + centiemes(c.cp.N_1)) / 100;
    if (anciens > 0) cpAPoser.push({ personne: p, jours: anciens });
  });

  return {
    effectif,
    joursOuvres: ouvres,
    joursAbsence: absence / 2,
    joursMaladie: maladie / 2,
    joursTeletravail: teletravail / 2,
    tauxAbsenteisme: pourcentage(absence / 2, capacite),
    tauxMaladie: pourcentage(maladie / 2, capacite),
    tauxTeletravail: pourcentage(teletravail / 2, capacite),
    nombreAbsences,
    personnesAbsentes: absents.size,
    parType: [...parType.entries()]
      .map(([code, t]) => ({ code, jours: t.demi / 2, nombre: t.nombre }))
      .sort((a, b) => b.jours - a.jours || a.code.localeCompare(b.code)),
    parService: [...effectifs.entries()]
      .map(([service, n]) => {
        const l = parService.get(service) ?? { absence: 0, teletravail: 0 };
        return {
          service,
          effectif: n,
          joursAbsence: l.absence / 2,
          joursTeletravail: l.teletravail / 2,
          taux: pourcentage(l.absence / 2, n * ouvres),
        };
      })
      .sort((a, b) => (b.taux ?? 0) - (a.taux ?? 0) || a.service.localeCompare(b.service)),
    enAttente: {
      nombre: enAttente.length,
      jours: enAttente.reduce((n, a) => n + Math.round(a.duree * 2), 0) / 2,
    },
    soldesMoyens: effectif === 0 ? null : { cp: moyenne(cp), rtt: moyenne(rtt), cet: moyenne(cet) },
    cpAPoser: cpAPoser
      .sort((a, b) => b.jours - a.jours || a.personne.nom.localeCompare(b.personne.nom))
      .slice(0, 10),
  };
}

/** Jours d'absence et de télétravail validés, mois par mois, pour une année. */
export function evolutionMensuelle(
  personnes: Collaborateur[],
  absences: Absence[],
  annee: number,
): LigneMois[] {
  const ids = new Set(personnes.map((p) => p.id));
  const validees = absences.filter((a) => a.statut === "VALIDEE" && ids.has(a.idCollaborateur));
  return Array.from({ length: 12 }, (_, i) => {
    const periode = periodeDuMois(annee, i + 1);
    let absence = 0;
    let teletravail = 0;
    validees.forEach((a) => {
      const demi = demiJournees(a, periode);
      if (estAbsence(a.type)) absence += demi;
      else teletravail += demi;
    });
    return { mois: i + 1, absence: absence / 2, teletravail: teletravail / 2 };
  });
}
`````

## `src/lib/absences/calendrier-annuel.ts`

`````ts
// Calculs du calendrier annuel de la GTA : grille des 12 mois et absences de chaque demi-journée.
import { ajouterJours } from "./calendrier";
import type { Absence, StatutAbsence } from "./demandes";
import { couvreDemiJournee, dureeAbsence } from "./periode";
import { estAbsence } from "./types-absence";

export const NOMS_MOIS = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];
export const JOURS_SEMAINE = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

export interface MoisCalendrier {
  annee: number;
  mois: number; // 1 à 12
  libelle: string;
  /** Cases de la grille, du lundi au dimanche : une date AAAA-MM-JJ, ou null pour une case vide. */
  cases: (string | null)[];
}

/** Les 12 mois d'une année, chacun en grille commençant un lundi. */
export function moisDeLAnnee(annee: number): MoisCalendrier[] {
  return NOMS_MOIS.map((libelle, i) => {
    const mois = i + 1;
    const premier = `${annee}-${String(mois).padStart(2, "0")}-01`;
    const jourSemaine = (new Date(`${premier}T00:00:00Z`).getUTCDay() + 6) % 7; // 0 = lundi
    const cases: (string | null)[] = Array.from({ length: jourSemaine }, () => null);
    for (
      let jour = premier;
      jour.slice(0, 7) === premier.slice(0, 7);
      jour = ajouterJours(jour, 1)
    ) {
      cases.push(jour);
    }
    while (cases.length % 7 !== 0) cases.push(null);
    return { annee, mois, libelle, cases };
  });
}

/** Tous les jours calendaires d'un mois (mois de 1 à 12), au format AAAA-MM-JJ. */
export function joursDuMois(annee: number, mois: number) {
  const premier = `${annee}-${String(mois).padStart(2, "0")}-01`;
  const jours: string[] = [];
  for (let j = premier; j.slice(0, 7) === premier.slice(0, 7); j = ajouterJours(j, 1))
    jours.push(j);
  return jours;
}

/** Statuts affichés dans le calendrier (les absences refusées ou annulées n'y apparaissent pas). */
const PRIORITE: Partial<Record<StatutAbsence, number>> = {
  VALIDEE: 3,
  EN_ATTENTE: 2,
  BROUILLON: 1,
};

/** Absences d'une journée : une pour le matin, une pour l'après-midi (ou aucune). */
export interface JourOccupe {
  matin?: Absence;
  apresMidi?: Absence;
}

/**
 * Pour une année, associe chaque date à l'absence de son matin et de son après-midi.
 * Si deux absences se superposent (par exemple un brouillon et une absence validée),
 * la plus avancée l'emporte : validée, puis en attente, puis brouillon.
 */
export function carteDesAbsences(absences: Absence[], annee: number): Map<string, JourOccupe> {
  const carte = new Map<string, JourOccupe>();
  const debutAnnee = `${annee}-01-01`;
  const finAnnee = `${annee}-12-31`;
  const garder = (actuelle: Absence | undefined, nouvelle: Absence) =>
    !actuelle || (PRIORITE[nouvelle.statut] ?? 0) > (PRIORITE[actuelle.statut] ?? 0)
      ? nouvelle
      : actuelle;

  absences
    .filter((a) => PRIORITE[a.statut] !== undefined)
    .forEach((a) => {
      const debut = a.dateDebut > debutAnnee ? a.dateDebut : debutAnnee;
      const fin = a.dateFin < finAnnee ? a.dateFin : finAnnee;
      for (let jour = debut; jour <= fin; jour = ajouterJours(jour, 1)) {
        const occupe = carte.get(jour) ?? {};
        if (couvreDemiJournee(a, jour, 0)) occupe.matin = garder(occupe.matin, a);
        if (couvreDemiJournee(a, jour, 1)) occupe.apresMidi = garder(occupe.apresMidi, a);
        carte.set(jour, occupe);
      }
    });
  return carte;
}

/**
 * Jours validés sur une période (bornes incluses), en séparant les absences du télétravail,
 * qui est un jour travaillé et ne doit jamais être compté comme une absence.
 */
export function joursValides(absences: Absence[], debut: string, fin: string) {
  let absence = 0;
  let teletravail = 0;
  absences
    .filter((a) => a.statut === "VALIDEE")
    .forEach((a) => {
      const jours = Math.round(dureeAbsence(a, debut, fin) * 2);
      if (estAbsence(a.type)) absence += jours;
      else teletravail += jours;
    });
  return { absence: absence / 2, teletravail: teletravail / 2 };
}
`````

## `src/lib/absences/calendrier.ts`

`````ts
// Calendrier français : dates au format AAAA-MM-JJ, jours fériés et jours ouvrés.
// Toutes les dates sont manipulées en UTC pour éviter les décalages de fuseau horaire.
//
// Calendrier PARAMÉTRABLE par les RH (décision D23) :
// - un jour férié légal peut être TRAVAILLÉ dans l'entreprise, sauf le 1er mai, seul jour férié
//   obligatoirement chômé (C. trav., art. L3133-4) ; les autres sont chômés selon l'accord ou l'usage ;
// - des jours chômés propres à l'entreprise peuvent être AJOUTÉS (pont, Alsace-Moselle…) ;
// - journée de solidarité (C. trav., art. L3133-7 à L3133-12), par année : fractionnée (PAR DÉFAUT :
//   7 heures réparties, sans effet sur le calendrier, ce qui garde tous les jours fériés hors du
//   décompte comme l'exige le CDC §5.3), lundi de Pentecôte travaillé, autre jour férié travaillé
//   (sauf 1er mai), ou jour de RTT retiré.
// Les paramètres sont gardés dans le module (definirParametresCalendrier) : la page les charge
// avant d'afficher quoi que ce soit, puis tous les calculs de durée les utilisent.

const versDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const versIso = (d: Date) => d.toISOString().slice(0, 10);

/** La chaîne est-elle une date AAAA-MM-JJ qui existe ? */
export function estDateValide(iso: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(iso) &&
    !Number.isNaN(versDate(iso).getTime()) &&
    versIso(versDate(iso)) === iso
  );
}

export function ajouterJours(iso: string, jours: number) {
  const d = versDate(iso);
  d.setUTCDate(d.getUTCDate() + jours);
  return versIso(d);
}

/** Lundi de la semaine qui contient cette date. */
export function lundiDeLaSemaine(iso: string) {
  const jour = versDate(iso).getUTCDay(); // 0 = dimanche
  return ajouterJours(iso, jour === 0 ? -6 : 1 - jour);
}

/** Date du dimanche de Pâques (algorithme de Meeus pour le calendrier grégorien). */
export function dimancheDePaques(annee: number) {
  const a = annee % 19;
  const b = Math.floor(annee / 100);
  const c = annee % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mois = Math.floor((h + l - 7 * m + 114) / 31);
  const jour = ((h + l - 7 * m + 114) % 31) + 1;
  return `${annee}-${String(mois).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;
}

const cacheFeries = new Map<number, Set<string>>();

/**
 * Les 11 jours fériés de France métropolitaine pour une année, triés.
 * Simplification : les jours fériés propres à l'Alsace-Moselle ne sont pas comptés.
 */
export function joursFeries(annee: number): string[] {
  const paques = dimancheDePaques(annee);
  const fixes = ["01-01", "05-01", "05-08", "07-14", "08-15", "11-01", "11-11", "12-25"].map(
    (md) => `${annee}-${md}`,
  );
  const mobiles = [
    ajouterJours(paques, 1), // lundi de Pâques
    ajouterJours(paques, 39), // Ascension
    ajouterJours(paques, 50), // lundi de Pentecôte
  ];
  return [...fixes, ...mobiles].sort();
}

export function estFerie(iso: string) {
  const annee = Number(iso.slice(0, 4));
  let feries = cacheFeries.get(annee);
  if (!feries) {
    feries = new Set(joursFeries(annee));
    cacheFeries.set(annee, feries);
  }
  return feries.has(iso);
}

/* ---------- Paramètres de l'entreprise ---------- */

export const MODES_SOLIDARITE = ["LUNDI_PENTECOTE", "AUTRE_FERIE", "RTT", "FRACTIONNEE"] as const;
export type ModeSolidarite = (typeof MODES_SOLIDARITE)[number];

export const LIBELLES_SOLIDARITE: Record<ModeSolidarite, string> = {
  LUNDI_PENTECOTE: "Lundi de Pentecôte travaillé",
  AUTRE_FERIE: "Autre jour férié travaillé",
  RTT: "Un jour de RTT retiré",
  FRACTIONNEE: "Fractionnée (7 heures réparties dans l'année)",
};

export interface Solidarite {
  mode: ModeSolidarite;
  date?: string | undefined; // jour férié travaillé, pour le mode AUTRE_FERIE
  appliqueeLe?: string | undefined; // mode RTT : date à laquelle les RTT ont été retirés (une seule fois)
}

export interface ParametresCalendrier {
  feriesTravailles: string[]; // jours fériés légaux travaillés dans l'entreprise (jamais le 1er mai)
  joursChomesAjoutes: { date: string; nom: string }[]; // jours chômés propres à l'entreprise
  solidarite: Record<string, Solidarite>; // par année ; absente = fractionnée (aucun férié travaillé)
}

export const PARAMETRES_PAR_DEFAUT: ParametresCalendrier = {
  feriesTravailles: [],
  joursChomesAjoutes: [],
  solidarite: {},
};

let parametres: ParametresCalendrier = PARAMETRES_PAR_DEFAUT;

export function definirParametresCalendrier(p: ParametresCalendrier) {
  parametres = p;
}

export function parametresCalendrier() {
  return parametres;
}

const premierMai = (iso: string) => iso.slice(5) === "05-01";

/** Journée de solidarité de l'année et, si c'est un jour férié travaillé, sa date. */
export function journeeSolidarite(annee: number): Solidarite & { jourTravaille: string | null } {
  const s = parametres.solidarite[String(annee)] ?? { mode: "FRACTIONNEE" };
  const jourTravaille =
    s.mode === "LUNDI_PENTECOTE"
      ? ajouterJours(dimancheDePaques(annee), 50)
      : s.mode === "AUTRE_FERIE" && s.date && !premierMai(s.date)
        ? s.date
        : null;
  return { ...s, jourTravaille };
}

/** Erreur dans les paramètres saisis par les RH, ou null. */
export function erreurParametres(p: ParametresCalendrier): string | null {
  if (p.feriesTravailles.some(premierMai))
    return "Le 1er mai est le seul jour férié obligatoirement chômé : il ne peut pas être travaillé";
  const nonFerie = p.feriesTravailles.find((d) => !estFerie(d));
  if (nonFerie) return `Le ${nonFerie} n'est pas un jour férié`;
  for (const j of p.joursChomesAjoutes) {
    if (!estDateValide(j.date)) return `Date invalide : ${j.date}`;
    if (!j.nom.trim()) return `Donnez un nom au jour chômé du ${j.date}`;
  }
  for (const [annee, s] of Object.entries(p.solidarite)) {
    if (s.mode !== "AUTRE_FERIE") continue;
    if (!s.date || !estFerie(s.date) || s.date.slice(0, 4) !== annee)
      return `Journée de solidarité ${annee} : choisissez un jour férié de ${annee}`;
    if (premierMai(s.date)) return "La journée de solidarité ne peut pas être le 1er mai";
  }
  return null;
}

/** Jour chômé dans l'entreprise : férié non travaillé, ou jour chômé ajouté. */
export function estChome(iso: string) {
  if (parametres.joursChomesAjoutes.some((j) => j.date === iso)) return true;
  if (!estFerie(iso)) return false;
  if (premierMai(iso)) return true;
  if (parametres.feriesTravailles.includes(iso)) return false;
  return journeeSolidarite(Number(iso.slice(0, 4))).jourTravaille !== iso;
}

/**
 * Nom du jour férié ou chômé, ou null. Un jour férié travaillé garde son nom, avec la mention
 * « travaillé » (ou « journée de solidarité »).
 */
export function nomFerie(iso: string): string | null {
  const ajoute = parametres.joursChomesAjoutes.find((j) => j.date === iso);
  if (ajoute) return `${ajoute.nom} (jour chômé de l'entreprise)`;
  const nom = nomFerieLegal(iso);
  if (!nom || estChome(iso)) return nom;
  return journeeSolidarite(Number(iso.slice(0, 4))).jourTravaille === iso
    ? `${nom} (journée de solidarité, travaillé)`
    : `${nom} (travaillé dans l'entreprise)`;
}

/** Nom du jour férié légal, ou null si la date n'est pas fériée. */
export function nomFerieLegal(iso: string): string | null {
  if (!estFerie(iso)) return null;
  const annee = Number(iso.slice(0, 4));
  const paques = dimancheDePaques(annee);
  const noms: Record<string, string> = {
    [`${annee}-01-01`]: "Jour de l'an",
    [ajouterJours(paques, 1)]: "Lundi de Pâques",
    [`${annee}-05-01`]: "Fête du Travail",
    [`${annee}-05-08`]: "Victoire 1945",
    [ajouterJours(paques, 39)]: "Ascension",
    [ajouterJours(paques, 50)]: "Lundi de Pentecôte",
    [`${annee}-07-14`]: "Fête nationale",
    [`${annee}-08-15`]: "Assomption",
    [`${annee}-11-01`]: "Toussaint",
    [`${annee}-11-11`]: "Armistice 1918",
    [`${annee}-12-25`]: "Noël",
  };
  return noms[iso] ?? "Jour férié";
}

/** Jour ouvré : du lundi au vendredi, hors jour chômé (férié non travaillé ou jour ajouté). */
export function estJourOuvre(iso: string) {
  const jour = versDate(iso).getUTCDay();
  return jour !== 0 && jour !== 6 && !estChome(iso);
}

/** Retrait de RTT pour la journée de solidarité : 1 jour à temps plein, au prorata sinon (L3133-10). */
export function retraitSolidarite(tauxTempsTravail: number) {
  return Math.round(tauxTempsTravail) / 100;
}

/** Date du jour en France (fuseau Europe/Paris), au format AAAA-MM-JJ. */
export function aujourdhuiParis(maintenant: Date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(maintenant);
}
`````

## `src/lib/absences/compteurs.test.ts`

`````ts
import { describe, expect, it } from "vitest";
import {
  compteursInitiaux,
  imputer,
  libellesPeriodes,
  restituer,
  soldesTotaux,
  type Compteurs,
} from "./compteurs";
import {
  appliquerComplement,
  creerBrouillon,
  decouperPeriode,
  envoyerAvecComplement,
  proposerComplement,
  type Absence,
  type NouvelleDemande,
} from "./demandes";

describe("compteurs N-2, N-1, N et CET", () => {
  it("place le solde CP du CSV en N-1 et le solde RTT en N", () => {
    expect(compteursInitiaux({ soldeCp: 16.2, soldeRtt: 5.2 })).toEqual({
      cp: { N_2: 0, N_1: 16.2, N: 0 },
      rtt: { N_2: 0, N_1: 0, N: 5.2 },
      cet: 0,
    });
  });

  const c: Compteurs = { cp: { N_2: 1, N_1: 2, N: 4 }, rtt: { N_2: 0, N_1: 0.5, N: 3 }, cet: 5 };

  it("additionne les périodes pour les totaux", () => {
    expect(soldesTotaux(c)).toEqual({ soldeCp: 7, soldeRtt: 3.5, soldeCet: 5 });
  });

  it("prend d'abord les jours les plus anciens : N-2, puis N-1, puis N", () => {
    const r = imputer(c, "cp", 2.5)!;
    expect(r.compteurs.cp).toEqual({ N_2: 0, N_1: 0.5, N: 4 });
    expect(r.imputation).toEqual({ compteur: "cp", N_2: 1, N_1: 1.5 });
  });

  it("refuse si le total ne suffit pas, sans rien modifier", () => {
    expect(imputer(c, "rtt", 4)).toBeNull();
    expect(imputer(c, "cet", 5.5)).toBeNull();
  });

  it("rend les jours sur les mêmes périodes après une annulation", () => {
    const r = imputer(c, "cp", 2.5)!;
    expect(restituer(r.compteurs, r.imputation)).toEqual(c);
    const cet = imputer(c, "cet", 2)!;
    expect(cet.compteurs.cet).toBe(3);
    expect(restituer(cet.compteurs, cet.imputation)).toEqual(c);
  });

  it("calcule sans erreur d'arrondi", () => {
    const r = imputer({ ...c, cp: { N_2: 0.1, N_1: 0.2, N: 0 } }, "cp", 0.3)!;
    expect(r.compteurs.cp).toEqual({ N_2: 0, N_1: 0, N: 0 });
  });

  it("nomme les périodes : CP de juin à mai, RTT par année civile", () => {
    expect(libellesPeriodes("2026-12-02").cp.N).toBe("N · en cours 2026-2027");
    expect(libellesPeriodes("2026-12-02").cp.N_1).toBe("N-1 · acquis 2025-2026");
    expect(libellesPeriodes("2027-03-15").cp.N).toBe("N · en cours 2026-2027");
    expect(libellesPeriodes("2027-06-01").cp.N).toBe("N · en cours 2027-2028");
    expect(libellesPeriodes("2026-12-02").rtt.N_1).toBe("N-1 · 2025");
  });
});

describe("complément RTT ↔ CP quand un solde ne suffit pas", () => {
  const demande = (surcharges: Partial<NouvelleDemande> = {}): Absence => {
    const r = creerBrouillon({
      id: "A1",
      idCollaborateur: "1052",
      type: "RTT",
      dateDebut: "2027-01-18", // lundi
      momentDebut: "MATIN",
      dateFin: "2027-01-20", // mercredi
      momentFin: "SOIR",
      commentaire: "",
      ...surcharges,
    });
    if (!r.ok) throw new Error(r.erreur);
    return r.valeur;
  };

  it("propose de compléter des RTT insuffisants avec des CP", () => {
    expect(proposerComplement(demande(), { soldeCp: 10, soldeRtt: 1 }, [])).toEqual({
      typeInitial: "RTT",
      typeComplement: "CP",
      joursInitial: 1,
      joursComplement: 2,
      disponibleInitial: 1,
      disponibleComplement: 10,
    });
  });

  it("et inversement, des CP insuffisants avec des RTT", () => {
    const p = proposerComplement(demande({ type: "CP" }), { soldeCp: 0.5, soldeRtt: 4 }, []);
    expect(p).toMatchObject({ typeComplement: "RTT", joursInitial: 0.5, joursComplement: 2.5 });
  });

  it("ne propose rien si le solde suffit, si les deux réunis ne suffisent pas, ou pour un autre type", () => {
    expect(proposerComplement(demande(), { soldeCp: 0, soldeRtt: 3 }, [])).toBeNull();
    expect(proposerComplement(demande(), { soldeCp: 1, soldeRtt: 1 }, [])).toBeNull();
    expect(
      proposerComplement(demande({ type: "MALADIE" }), { soldeCp: 0, soldeRtt: 0 }, []),
    ).toBeNull();
  });

  it("utilise les RTT par demi-journées entières (0,7 j disponible → 0,5 j de RTT)", () => {
    const p = proposerComplement(demande(), { soldeCp: 10, soldeRtt: 0.7 }, [])!;
    expect([p.joursInitial, p.joursComplement]).toEqual([0.5, 2.5]);
    const [rtt, cp] = appliquerComplement(demande(), p);
    expect(rtt).toMatchObject({
      type: "RTT",
      dateDebut: "2027-01-18",
      dateFin: "2027-01-18",
      momentFin: "MIDI",
      duree: 0.5,
    });
    expect(cp).toMatchObject({
      type: "CP",
      dateDebut: "2027-01-18",
      momentDebut: "APRES_MIDI",
      dateFin: "2027-01-20",
      duree: 2.5,
    });
  });

  it("met toute la période sur l'autre compteur s'il ne reste aucun RTT", () => {
    const p = proposerComplement(demande(), { soldeCp: 10, soldeRtt: 0 }, [])!;
    const parties = appliquerComplement(demande(), p);
    expect(parties).toHaveLength(1);
    expect(parties[0]).toMatchObject({ type: "CP", duree: 3, id: "A1" });
  });

  it("coupe une période en sautant le week-end", () => {
    const periode = {
      dateDebut: "2027-01-21",
      momentDebut: "MATIN" as const,
      dateFin: "2027-01-26",
      momentFin: "SOIR" as const,
    };
    expect(decouperPeriode(periode, 2)).toEqual([
      { dateDebut: "2027-01-21", momentDebut: "MATIN", dateFin: "2027-01-22", momentFin: "SOIR" },
      { dateDebut: "2027-01-25", momentDebut: "MATIN", dateFin: "2027-01-26", momentFin: "SOIR" },
    ]);
  });

  it("envoie les deux parties « En attente », pour la même durée totale", () => {
    const d = demande();
    const p = proposerComplement(d, { soldeCp: 10, soldeRtt: 1 }, [])!;
    const r = envoyerAvecComplement(d, p, {
      soldes: { soldeCp: 10, soldeRtt: 1 },
      autresAbsences: [],
    });
    expect(r.ok && r.valeur.map((a) => [a.type, a.statut, a.duree])).toEqual([
      ["RTT", "EN_ATTENTE", 1],
      ["CP", "EN_ATTENTE", 2],
    ]);
    expect(r.ok && r.valeur[1]?.commentaire).toContain("Complément Congés payés");
  });
});
`````

## `src/lib/absences/compteurs.ts`

`````ts
// Compteurs de congés détaillés par période : N-2, N-1, N, et compte épargne-temps (CET).
//
// - CP : période de référence du 1er juin au 31 mai (C. trav., art. L3141-10).
//   N = période en cours d'acquisition ; N-1 = jours acquis, à prendre ; N-2 = reliquat reporté.
// - RTT : par année civile (N = année en cours).
// - CET : jours épargnés, si un accord d'entreprise l'a mis en place (facultatif dans le privé).
//   Source : https://www.service-public.gouv.fr/particuliers/vosdroits/F1907
//
// Le CSV ne donne qu'un total par compteur. Hypothèse documentée : solde_cp est placé en N-1
// (jours acquis à prendre), solde_rtt en N (année en cours), N-2 et CET à 0. Un RH peut ajuster.
// Une prise de jours utilise d'abord les plus anciens : N-2, puis N-1, puis N.
import type { Collaborateur } from "../collaborateurs/types";

export const PERIODES = ["N_2", "N_1", "N"] as const;
export type PeriodeCompteur = (typeof PERIODES)[number];
export type Compteur = Record<PeriodeCompteur, number>;

export interface Compteurs {
  cp: Compteur;
  rtt: Compteur;
  cet: number;
}

export type NomCompteur = "cp" | "rtt" | "cet";

/** Jours pris sur chaque période, gardés sur l'absence validée pour pouvoir les rendre à l'identique. */
export type Imputation = { compteur: NomCompteur } & Partial<Compteur> & { cet?: number };

const centiemes = (n: number) => Math.round(n * 100);
const jours = (c: number) => c / 100;

export function compteursInitiaux(c: Pick<Collaborateur, "soldeCp" | "soldeRtt">): Compteurs {
  return {
    cp: { N_2: 0, N_1: c.soldeCp, N: 0 },
    rtt: { N_2: 0, N_1: 0, N: c.soldeRtt },
    cet: 0,
  };
}

export function total(compteur: Compteur) {
  return jours(PERIODES.reduce((n, p) => n + centiemes(compteur[p]), 0));
}

/** Totaux utilisés par les règles de demande (solde disponible, contrôle à la validation). */
export function soldesTotaux(c: Compteurs) {
  return { soldeCp: total(c.cp), soldeRtt: total(c.rtt), soldeCet: c.cet };
}

/** Prend des jours sur un compteur, en commençant par les plus anciens. Null si le total ne suffit pas. */
export function imputer(
  c: Compteurs,
  nom: NomCompteur,
  duree: number,
): { compteurs: Compteurs; imputation: Imputation } | null {
  let reste = centiemes(duree);
  if (nom === "cet") {
    if (centiemes(c.cet) < reste) return null;
    return {
      compteurs: { ...c, cet: jours(centiemes(c.cet) - reste) },
      imputation: { compteur: "cet", cet: duree },
    };
  }
  const compteur = c[nom];
  if (centiemes(total(compteur)) < reste) return null;
  const nouveau = { ...compteur };
  const imputation: Imputation = { compteur: nom };
  for (const p of PERIODES) {
    const pris = Math.min(reste, centiemes(nouveau[p]));
    if (pris > 0) {
      nouveau[p] = jours(centiemes(nouveau[p]) - pris);
      imputation[p] = jours(pris);
      reste -= pris;
    }
  }
  return { compteurs: { ...c, [nom]: nouveau }, imputation };
}

/** Rend les jours d'une absence annulée, sur les mêmes périodes que celles utilisées. */
export function restituer(c: Compteurs, imputation: Imputation): Compteurs {
  if (imputation.compteur === "cet")
    return { ...c, cet: jours(centiemes(c.cet) + centiemes(imputation.cet ?? 0)) };
  const nouveau = { ...c[imputation.compteur] };
  PERIODES.forEach((p) => {
    nouveau[p] = jours(centiemes(nouveau[p]) + centiemes(imputation[p] ?? 0));
  });
  return { ...c, [imputation.compteur]: nouveau };
}

/** Libellés des périodes, avec leurs dates, pour la date du jour (AAAA-MM-JJ). */
export function libellesPeriodes(aujourdhui: string) {
  const annee = Number(aujourdhui.slice(0, 4));
  const debutCp = Number(aujourdhui.slice(5, 7)) >= 6 ? annee : annee - 1; // période CP en cours : juin → mai
  const cp = (decalage: number) => `${debutCp - decalage}-${debutCp - decalage + 1}`;
  return {
    cp: {
      N_2: `N-2 · reliquat ${cp(2)}`,
      N_1: `N-1 · acquis ${cp(1)}`,
      N: `N · en cours ${cp(0)}`,
    } satisfies Record<PeriodeCompteur, string>,
    rtt: {
      N_2: `N-2 · ${annee - 2}`,
      N_1: `N-1 · ${annee - 1}`,
      N: `N · ${annee}`,
    } satisfies Record<PeriodeCompteur, string>,
  };
}
`````

## `src/lib/absences/delegations-notifications.test.ts`

`````ts
import { describe, expect, it } from "vitest";
import type { Collaborateur } from "../collaborateurs/types";
import type { Utilisateur } from "../droits";
import { compteursInitiaux, imputer } from "./compteurs";
import {
  delegationsActives,
  delegationUtilisee,
  erreurDelegation,
  peutTraiterAvecDelegation,
  type Delegation,
} from "./delegations";
import { demandesATraiter, VALIDATION_AUTOMATIQUE, type Absence } from "./demandes";
import { changementsCompteurs, filtrerJournal } from "./journal-compteurs";
import { cleNotification, notificationsDe } from "./notifications";

const personne = (
  id: string,
  idManager: string | null,
  profilAcces: Collaborateur["profilAcces"],
) => ({ id, idManager, profilAcces, prenom: "P", nom: `N${id}` }) as Collaborateur;

// Alice (1043) manage Manon (1052) ; Olivier (1046) est un autre manager ; Isabelle (1091) est RH.
const alice = personne("1043", "1094", "MANAGER");
const manon = personne("1052", "1043", "COLLABORATEUR");
const olivier = personne("1046", "1094", "MANAGER");
const isabelle = personne("1091", null, "RH_ADMIN");
const personnes = new Map([alice, manon, olivier, isabelle].map((p) => [p.id, p]));
const u = (p: Collaborateur): Utilisateur => ({ id: p.id, profil: p.profilAcces });

const absence = (
  idCollaborateur: string,
  dateDebut: string,
  dateFin: string,
  statut: Absence["statut"],
  type: Absence["type"] = "CP",
  surcharges: Partial<Absence> = {},
): Absence => ({
  id: `${idCollaborateur}-${dateDebut}-${type}`,
  idCollaborateur,
  type,
  dateDebut,
  momentDebut: "MATIN",
  dateFin,
  momentFin: "SOIR",
  commentaire: "",
  statut,
  duree: 1,
  motif: null,
  decidePar: null,
  decideLe: null,
  ...surcharges,
});

const manuelle: Delegation = {
  id: "D1",
  idManager: "1043",
  idDelegataire: "1046",
  debut: "2027-02-01",
  fin: "2027-02-12",
  creePar: "1043",
  creeLe: "2027-01-20T10:00:00Z",
};

describe("délégation des validations", () => {
  it("contrôle la délégation : un manager confie à un autre manager ou à un RH", () => {
    expect(erreurDelegation(manuelle, personnes)).toBeNull();
    expect(erreurDelegation({ ...manuelle, idDelegataire: "1052" }, personnes)).toMatch(/manager/);
    expect(erreurDelegation({ ...manuelle, idDelegataire: "1043" }, personnes)).toMatch(/autre/);
    expect(erreurDelegation({ ...manuelle, fin: "2027-01-01" }, personnes)).toMatch(/fin/);
    expect(erreurDelegation({ ...manuelle, idManager: "1052" }, personnes)).toMatch(/manager/);
  });

  it("une délégation manuelle donne le droit de valider l'équipe directe pendant la période", () => {
    const pendant = delegationsActives([manuelle], {}, [], "2027-02-05");
    expect(peutTraiterAvecDelegation(u(olivier), manon, pendant)).toBe(true);
    expect(delegationUtilisee(u(olivier), manon, pendant)).toMatchObject({ origine: "MANUELLE" });
    expect(
      peutTraiterAvecDelegation(
        u(olivier),
        manon,
        delegationsActives([manuelle], {}, [], "2027-02-13"),
      ),
    ).toBe(false);
    // Alice garde ses droits pendant la délégation.
    expect(peutTraiterAvecDelegation(u(alice), manon, pendant)).toBe(true);
  });

  it("le délégataire par défaut prend la main seulement les jours d'absence validée du manager", () => {
    const absences = [
      absence("1043", "2027-03-08", "2027-03-12", "VALIDEE"),
      absence("1043", "2027-03-15", "2027-03-15", "VALIDEE", "TELETRAVAIL"),
      absence("1043", "2027-03-22", "2027-03-22", "EN_ATTENTE"),
    ];
    const defaut = { "1043": "1046" };
    expect(delegationsActives([], defaut, absences, "2027-03-10")).toEqual([
      { idManager: "1043", idDelegataire: "1046", origine: "AUTOMATIQUE", jusquAu: null },
    ]);
    expect(delegationsActives([], defaut, absences, "2027-03-15")).toEqual([]); // télétravail : il travaille
    expect(delegationsActives([], defaut, absences, "2027-03-22")).toEqual([]); // pas encore validée
  });

  it("le délégataire voit les demandes à traiter, mais jamais la sienne", () => {
    const demandes = [absence("1052", "2027-02-08", "2027-02-08", "EN_ATTENTE")];
    const actives = delegationsActives([manuelle], {}, [], "2027-02-05");
    const regle = (x: Utilisateur, d: Collaborateur) => peutTraiterAvecDelegation(x, d, actives);
    expect(demandesATraiter(u(olivier), demandes, personnes, regle)).toHaveLength(1);
    expect(demandesATraiter(u(olivier), demandes, personnes)).toHaveLength(0);
    expect(peutTraiterAvecDelegation(u(olivier), olivier, actives)).toBe(false);
  });
});

describe("notifications dans l'application", () => {
  const noms = new Map([...personnes].map(([id, p]) => [id, p]));

  it("prévient le demandeur d'une décision, avec le motif, jusqu'à ce qu'elle soit lue", () => {
    const refusee = absence("1052", "2027-02-08", "2027-02-09", "REFUSEE", "CP", {
      decidePar: "1043",
      decideLe: "2027-01-21T09:00:00Z",
      motif: "Période de forte activité",
    });
    const notes = notificationsDe("1052", [refusee], [], noms, new Set());
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatchObject({ genre: "REFUSEE", titre: "Demande refusée : Congés payés" });
    expect(notes[0]!.detail).toContain("Période de forte activité");
    expect(
      notificationsDe("1052", [refusee], [], noms, new Set([cleNotification(refusee)])),
    ).toEqual([]);
  });

  it("ne notifie pas ses propres actions ni le télétravail validé automatiquement", () => {
    const tt = absence("1052", "2027-02-10", "2027-02-10", "VALIDEE", "TELETRAVAIL", {
      decidePar: VALIDATION_AUTOMATIQUE,
    });
    const annuleeParMoi = absence("1052", "2027-02-11", "2027-02-11", "ANNULEE", "CP", {
      decidePar: "1052",
    });
    expect(notificationsDe("1052", [tt, annuleeParMoi], [], noms, new Set())).toEqual([]);
  });

  it("prévient le valideur des demandes en attente ; une nouvelle décision renotifie", () => {
    const enAttente = absence("1052", "2027-02-08", "2027-02-08", "EN_ATTENTE");
    expect(notificationsDe("1043", [enAttente], [enAttente], noms, new Set())[0]).toMatchObject({
      genre: "A_TRAITER",
    });
    const lue = new Set([cleNotification(enAttente)]);
    const validee = { ...enAttente, statut: "VALIDEE" as const, decidePar: "1043", decideLe: "x" };
    expect(notificationsDe("1052", [validee], [], noms, lue)).toHaveLength(1);
  });
});

describe("journal des compteurs", () => {
  it("garde une ligne par période modifiée, avec la valeur avant et après", () => {
    const avant = compteursInitiaux({ soldeCp: 16.2, soldeRtt: 5.2 });
    const apres = imputer(avant, "cp", 3)!.compteurs;
    const lignes = changementsCompteurs(avant, apres, {
      le: "2027-01-21T09:00:00Z",
      par: "1043",
      idCollaborateur: "1052",
      origine: "VALIDATION",
      reference: "Congés payés du 2027-01-18 au 2027-01-20",
    });
    expect(lignes).toHaveLength(1);
    expect(lignes[0]).toMatchObject({
      compteur: "cp",
      periode: "N_1",
      avant: 16.2,
      apres: 13.2,
      par: "1043",
    });
  });

  it("note aussi le CET et filtre par personne et par compteur, le plus récent d'abord", () => {
    const avant = compteursInitiaux({ soldeCp: 1, soldeRtt: 1 });
    const contexte = { par: "1091", origine: "AJUSTEMENT_RH" as const, reference: "" };
    const l1 = changementsCompteurs(
      avant,
      { ...avant, cet: 5 },
      { ...contexte, le: "2027-01-01T00:00:00Z", idCollaborateur: "1052" },
    );
    const l2 = changementsCompteurs(
      avant,
      { ...avant, rtt: { ...avant.rtt, N: 3 } },
      { ...contexte, le: "2027-01-02T00:00:00Z", idCollaborateur: "1041" },
    );
    expect(l1[0]).toMatchObject({ compteur: "cet", periode: null, avant: 0, apres: 5 });
    const journal = [...l1, ...l2];
    expect(filtrerJournal(journal, {}).map((e) => e.idCollaborateur)).toEqual(["1041", "1052"]);
    expect(filtrerJournal(journal, { compteur: "cet" })).toHaveLength(1);
    expect(filtrerJournal(journal, { idCollaborateur: "1041" })[0]!.compteur).toBe("rtt");
  });
});
`````

## `src/lib/absences/delegations.ts`

`````ts
// Délégation des validations d'un manager pendant ses absences (décision D25). Deux mécanismes :
// - délégation MANUELLE : le manager (ou un administrateur) choisit un autre manager et une période ;
// - délégataire PAR DÉFAUT : choisi une fois ; il prend la main automatiquement chaque jour où le
//   manager a une absence validée (congés, maladie…, mais pas le télétravail : il travaille).
// Le délégataire traite les demandes de l'équipe DIRECTE du manager, comme lui. Il ne traite jamais
// sa propre demande. Le manager garde aussi ses droits pendant la délégation.
import type { Collaborateur } from "../collaborateurs/types";
import { estAdministrateur, estSonManager, peutTraiterDemande, type Utilisateur } from "../droits";
import { estDateValide } from "./calendrier";
import type { Absence } from "./demandes";
import { estAbsence } from "./types-absence";

type Personne = Pick<Collaborateur, "id" | "idManager" | "profilAcces">;

export interface Delegation {
  id: string;
  idManager: string; // celui qui confie ses validations
  idDelegataire: string; // celui qui les reçoit
  debut: string; // AAAA-MM-JJ, inclus
  fin: string; // AAAA-MM-JJ, inclus
  creePar: string;
  creeLe: string; // date et heure ISO
}

/** Délégation en vigueur un jour donné, manuelle ou automatique. */
export interface DelegationActive {
  idManager: string;
  idDelegataire: string;
  origine: "MANUELLE" | "AUTOMATIQUE";
  jusquAu: string | null; // fin de la délégation manuelle ; null pour l'automatique (jour par jour)
}

/** Peut-on recevoir des validations ? Un autre manager, ou un administrateur. */
export function peutRecevoirDelegation(personne: Personne) {
  return personne.profilAcces === "MANAGER" || personne.profilAcces === "RH_ADMIN";
}

/** Le manager lui-même, ou un administrateur, gère les délégations d'un manager. */
export function peutGererDelegation(utilisateur: Utilisateur, idManager: string) {
  return estAdministrateur(utilisateur) || utilisateur.id === idManager;
}

export function erreurDelegation(
  d: Pick<Delegation, "idManager" | "idDelegataire" | "debut" | "fin">,
  personnes: Map<string, Personne>,
): string | null {
  const manager = personnes.get(d.idManager);
  const delegataire = personnes.get(d.idDelegataire);
  if (!manager || manager.profilAcces !== "MANAGER")
    return "Seul un manager peut confier ses validations";
  if (!delegataire) return "Choisissez la personne qui validera à votre place";
  if (delegataire.id === manager.id) return "Choisissez une autre personne que vous-même";
  if (!peutRecevoirDelegation(delegataire))
    return "Les validations ne peuvent être confiées qu'à un autre manager ou à un RH";
  if (!estDateValide(d.debut) || !estDateValide(d.fin)) return "Dates invalides";
  if (d.fin < d.debut) return "La date de fin doit être après la date de début";
  return null;
}

/** Absence validée (hors télétravail) qui couvre ce jour : le manager est absent. */
function estAbsentCeJour(idManager: string, absences: Absence[], jour: string) {
  return absences.some(
    (a) =>
      a.idCollaborateur === idManager &&
      a.statut === "VALIDEE" &&
      estAbsence(a.type) &&
      a.dateDebut <= jour &&
      jour <= a.dateFin,
  );
}

export function delegationsActives(
  manuelles: Delegation[],
  parDefaut: Record<string, string>, // idManager → idDelegataire
  absences: Absence[],
  jour: string,
): DelegationActive[] {
  const actives: DelegationActive[] = manuelles
    .filter((d) => d.debut <= jour && jour <= d.fin)
    .map((d) => ({
      idManager: d.idManager,
      idDelegataire: d.idDelegataire,
      origine: "MANUELLE",
      jusquAu: d.fin,
    }));
  Object.entries(parDefaut).forEach(([idManager, idDelegataire]) => {
    if (
      idDelegataire &&
      estAbsentCeJour(idManager, absences, jour) &&
      !actives.some((a) => a.idManager === idManager && a.idDelegataire === idDelegataire)
    )
      actives.push({ idManager, idDelegataire, origine: "AUTOMATIQUE", jusquAu: null });
  });
  return actives;
}

/**
 * Peut-il traiter cette demande ? Règles normales (droits.ts), ou délégation en vigueur :
 * le demandeur est dans l'équipe directe d'un manager qui a délégué à cet utilisateur.
 */
export function peutTraiterAvecDelegation(
  utilisateur: Utilisateur,
  demandeur: Pick<Collaborateur, "id" | "idManager">,
  actives: DelegationActive[],
) {
  if (peutTraiterDemande(utilisateur, demandeur)) return true;
  if (utilisateur.id === demandeur.id) return false;
  return actives.some(
    (d) =>
      d.idDelegataire === utilisateur.id &&
      estSonManager({ id: d.idManager, profil: "MANAGER" }, demandeur),
  );
}

/** Délégation qui donne ce droit (pour l'afficher : « par délégation de … »), ou null. */
export function delegationUtilisee(
  utilisateur: Utilisateur,
  demandeur: Pick<Collaborateur, "id" | "idManager">,
  actives: DelegationActive[],
) {
  if (peutTraiterDemande(utilisateur, demandeur)) return null;
  return (
    actives.find(
      (d) => d.idDelegataire === utilisateur.id && d.idManager === demandeur.idManager,
    ) ?? null
  );
}
`````

## `src/lib/absences/demandes.test.ts`

`````ts
import { describe, expect, it } from "vitest";
import {
  annulerParDemandeur,
  annulerValidee,
  creerBrouillon,
  envoyer,
  refuser,
  saisirPourUnCollaborateur,
  soldeDisponible,
  valider,
  type Absence,
  type NouvelleDemande,
} from "./demandes";

const nouvelle = (surcharges: Partial<NouvelleDemande> = {}): NouvelleDemande => ({
  id: "A1",
  idCollaborateur: "1052",
  type: "CP",
  dateDebut: "2027-01-18",
  momentDebut: "MATIN",
  dateFin: "2027-01-20",
  momentFin: "SOIR",
  commentaire: "",
  ...surcharges,
});

function absence(
  surcharges: Partial<NouvelleDemande> = {},
  statut: Absence["statut"] = "BROUILLON",
): Absence {
  const r = creerBrouillon(nouvelle(surcharges));
  if (!r.ok) throw new Error(r.erreur);
  return { ...r.valeur, statut };
}

const soldes = { soldeCp: 16.2, soldeRtt: 5.2 };
const decision = { par: "1043", le: "2027-01-13T10:00:00Z" };
const decisionRh = { par: "1091", le: "2027-01-13T10:00:00Z" }; // RH_ADMIN (seul autorisé à saisir pour autrui)

describe("brouillon et envoi", () => {
  it("un brouillon accepte un solde insuffisant, mais pas des dates incorrectes", () => {
    expect(creerBrouillon(nouvelle({ dateDebut: "2027-03-01", dateFin: "2027-03-31" })).ok).toBe(
      true,
    );
    expect(creerBrouillon(nouvelle({ dateFin: "2027-01-10" })).ok).toBe(false);
  });

  it("calcule le solde disponible avec les demandes en attente du même type", () => {
    const enAttente = [
      absence({ id: "B" }, "EN_ATTENTE"),
      absence(
        { id: "C", type: "RTT", dateDebut: "2027-02-01", dateFin: "2027-02-01" },
        "EN_ATTENTE",
      ),
    ];
    expect(soldeDisponible({ soldeCp: 5, soldeRtt: 1 }, enAttente, "CP")).toBe(2);
    expect(soldeDisponible({ soldeCp: 5, soldeRtt: 1 }, enAttente, "RTT")).toBe(0);
    expect(soldeDisponible({ soldeCp: 5, soldeRtt: 1 }, enAttente, "MALADIE")).toBeNull();
  });

  it("bloque l'envoi si le solde disponible est insuffisant (1041 : 0,3 jour de CP)", () => {
    const r = envoyer(absence({ dateFin: "2027-01-18" }), {
      soldes: { soldeCp: 0.3, soldeRtt: 5 },
      autresAbsences: [],
    });
    expect(r).toEqual({
      ok: false,
      erreur: "Solde insuffisant : 1 jour(s) demandé(s), 0,3 jour(s) disponible(s)",
    });
  });

  it("compte les demandes déjà en attente dans le solde disponible", () => {
    const premiere = absence(
      { id: "B", dateDebut: "2027-02-01", dateFin: "2027-02-05" },
      "EN_ATTENTE",
    ); // 5 jours
    const r = envoyer(absence(), {
      soldes: { soldeCp: 7, soldeRtt: 0 },
      autresAbsences: [premiere],
    }); // 3 jours > 2
    expect(r.ok).toBe(false);
  });

  it("ne demande aucun solde pour une maladie", () => {
    const r = envoyer(absence({ type: "MALADIE" }), {
      soldes: { soldeCp: 0, soldeRtt: 0 },
      autresAbsences: [],
    });
    expect(r.ok).toBe(true);
  });

  it("refuse un chevauchement avec une demande en attente ou validée, pas avec une refusée", () => {
    const existante = absence({ id: "B" }, "EN_ATTENTE");
    const matin20 = absence({ dateDebut: "2027-01-20", dateFin: "2027-01-20", momentFin: "MIDI" });
    expect(envoyer(matin20, { soldes, autresAbsences: [existante] }).ok).toBe(false);
    expect(
      envoyer(matin20, { soldes, autresAbsences: [{ ...existante, statut: "REFUSEE" }] }).ok,
    ).toBe(true);
    expect(
      envoyer(matin20, { soldes, autresAbsences: [{ ...existante, idCollaborateur: "1055" }] }).ok,
    ).toBe(true);
  });

  it("refuse une période sans jour ouvré et un deuxième envoi", () => {
    expect(
      envoyer(absence({ dateDebut: "2027-01-16", dateFin: "2027-01-17" }), {
        soldes,
        autresAbsences: [],
      }).ok,
    ).toBe(false);
    expect(envoyer(absence({}, "EN_ATTENTE"), { soldes, autresAbsences: [] }).ok).toBe(false);
  });

  it("recalcule la durée au lieu de faire confiance à celle reçue", () => {
    const r = envoyer({ ...absence(), duree: 0.5 }, { soldes, autresAbsences: [] });
    expect(r.ok && r.valeur.duree).toBe(3);
  });

  it("le demandeur peut annuler un brouillon ou une demande en attente, pas une absence validée", () => {
    expect(annulerParDemandeur(absence({}, "EN_ATTENTE")).ok).toBe(true);
    expect(annulerParDemandeur(absence({}, "VALIDEE")).ok).toBe(false);
  });
});

describe("validation, refus et annulation", () => {
  it("valide et déduit le solde sans erreur d'arrondi", () => {
    const r = valider(absence({}, "EN_ATTENTE"), { soldes, autresAbsences: [], ...decision });
    expect(r.ok && r.valeur.soldes).toEqual({ soldeCp: 13.2, soldeRtt: 5.2 });
    expect(r.ok && r.valeur.absence).toMatchObject({ statut: "VALIDEE", decidePar: "1043" });
  });

  it("vérifie de nouveau le solde réel au moment de la validation", () => {
    const r = valider(absence({}, "EN_ATTENTE"), {
      soldes: { soldeCp: 2, soldeRtt: 0 },
      autresAbsences: [],
      ...decision,
    });
    expect(r.ok).toBe(false);
  });

  it("ne modifie aucun solde pour une absence non rémunérée", () => {
    const r = valider(absence({ type: "ABSENCE_NON_REMUNEREE" }, "EN_ATTENTE"), {
      soldes,
      autresAbsences: [],
      ...decision,
    });
    expect(r.ok && r.valeur.soldes).toEqual(soldes);
  });

  it("exige un motif pour refuser, et ne touche pas au solde", () => {
    expect(refuser(absence({}, "EN_ATTENTE"), { motif: "   ", ...decision }).ok).toBe(false);
    const r = refuser(absence({}, "EN_ATTENTE"), { motif: "Inventaire ce jour-là", ...decision });
    expect(r.ok && r.valeur).toMatchObject({ statut: "REFUSEE", motif: "Inventaire ce jour-là" });
  });

  it("annule une absence validée à venir et recrédite le solde une seule fois", () => {
    const validee = valider(absence({}, "EN_ATTENTE"), { soldes, autresAbsences: [], ...decision });
    if (!validee.ok) throw new Error(validee.erreur);
    const contexte = {
      motif: "Report demandé",
      soldes: validee.valeur.soldes,
      aujourdhui: "2027-01-14",
      ...decision,
    };
    const r = annulerValidee(validee.valeur.absence, contexte);
    expect(r.ok && r.valeur.soldes.soldeCp).toBe(16.2);
    if (!r.ok) return;
    expect(annulerValidee(r.valeur.absence, { ...contexte, soldes: r.valeur.soldes }).ok).toBe(
      false,
    );
  });

  it("n'annule pas une absence déjà commencée, ni sans motif", () => {
    const validee = absence({}, "VALIDEE");
    expect(
      annulerValidee(validee, { motif: "x", soldes, aujourdhui: "2027-01-18", ...decision }).ok,
    ).toBe(false);
    expect(
      annulerValidee(validee, { motif: "", soldes, aujourdhui: "2027-01-14", ...decision }).ok,
    ).toBe(false);
  });
});

describe("règles de validation précisées par l'équipe", () => {
  it("un arrêt maladie ou un congé pour événement familial ne peut pas être refusé", () => {
    for (const type of ["MALADIE", "MARIAGE_PACS", "ENFANT_MALADE"] as const) {
      const r = refuser(absence({ type }, "EN_ATTENTE"), { motif: "Surcharge", ...decision });
      expect(r.ok, type).toBe(false);
      expect(!r.ok && r.erreur).toMatch(/^Refus impossible/);
    }
  });

  it("des CP, des RTT ou un congé sans solde peuvent être refusés avec un motif", () => {
    for (const type of ["CP", "RTT", "ABSENCE_NON_REMUNEREE"] as const) {
      expect(
        refuser(absence({ type }, "EN_ATTENTE"), { motif: "Inventaire", ...decision }).ok,
        type,
      ).toBe(true);
    }
  });

  it("une absence saisie par un RH pour un collaborateur est validée aussitôt", () => {
    const r = saisirPourUnCollaborateur(absence(), { soldes, autresAbsences: [], ...decisionRh });
    expect(r.ok && r.valeur.absence).toMatchObject({ statut: "VALIDEE", decidePar: "1091" });
    expect(r.ok && r.valeur.soldes.soldeCp).toBe(13.2);
  });

  it("garde les contrôles de solde et de chevauchement pour une saisie par un RH", () => {
    expect(
      saisirPourUnCollaborateur(absence(), {
        soldes: { soldeCp: 1, soldeRtt: 0 },
        autresAbsences: [],
        ...decisionRh,
      }).ok,
    ).toBe(false);
    const existante = absence({ id: "B" }, "VALIDEE");
    expect(
      saisirPourUnCollaborateur(absence(), { soldes, autresAbsences: [existante], ...decisionRh })
        .ok,
    ).toBe(false);
  });
});
`````

## `src/lib/absences/demandes.ts`

`````ts
// Circuit d'une demande d'absence (cahier des charges, §5.3) :
// le collaborateur envoie → le manager valide ou refuse (motif obligatoire) → le solde est mis à jour.
// Le solde CP ou RTT est déduit à la VALIDATION, jamais à l'envoi.
// Exception : le TÉLÉTRAVAIL n'a pas besoin de validation (décision D17). Il est validé
// automatiquement à l'envoi ; le manager le voit dans le planning et peut l'annuler avec un motif.
//
// Ces fonctions ne vérifient pas QUI agit : l'appelant contrôle d'abord les droits
// (voir src/lib/droits.ts), côté serveur.
import type { Collaborateur } from "../collaborateurs/types";
import { peutTraiterDemande, type Utilisateur } from "../droits";
import type { Imputation } from "./compteurs";
import { ajouterJours, estJourOuvre } from "./calendrier";
import { dureeAbsence, erreurPeriode, seChevauchent, type Periode } from "./periode";
import { CATALOGUE_ABSENCES, estAbsence, infoAbsence, type CodeAbsence } from "./types-absence";

/** Valeur de `decidePar` pour un télétravail validé sans intervention d'un manager. */
export const VALIDATION_AUTOMATIQUE = "AUTOMATIQUE";

/** Le télétravail (et tout type qui n'est pas une absence) est validé dès l'envoi. */
export function estValideAutomatiquement(type: TypeAbsence) {
  return !estAbsence(type);
}

/** Tous les types du catalogue (droit français), dont les 5 exigés par le cahier des charges. */
export const TYPES_ABSENCE = CATALOGUE_ABSENCES.map((t) => t.code) as readonly CodeAbsence[];
export type TypeAbsence = CodeAbsence;

export const LIBELLES_TYPE_ABSENCE = Object.fromEntries(
  CATALOGUE_ABSENCES.map((t) => [t.code, t.libelle]),
) as Record<TypeAbsence, string>;

export const STATUTS_ABSENCE = [
  "BROUILLON",
  "EN_ATTENTE",
  "VALIDEE",
  "REFUSEE",
  "ANNULEE",
] as const;
export type StatutAbsence = (typeof STATUTS_ABSENCE)[number];

export const LIBELLES_STATUT: Record<StatutAbsence, string> = {
  BROUILLON: "Brouillon",
  EN_ATTENTE: "En attente",
  VALIDEE: "Validée",
  REFUSEE: "Refusée",
  ANNULEE: "Annulée",
};

export interface Absence extends Periode {
  id: string;
  idCollaborateur: string;
  type: TypeAbsence;
  commentaire: string;
  statut: StatutAbsence;
  duree: number; // en jours ouvrés, toujours recalculée par l'application
  motif: string | null; // motif de refus ou d'annulation
  decidePar: string | null; // id_collaborateur de la personne qui a validé, refusé ou annulé
  decideLe: string | null; // date et heure ISO
  imputation?: Imputation; // jours pris sur chaque période du compteur, à la validation
}

/** Totaux des compteurs (le détail N-2, N-1, N est dans compteurs.ts). */
export interface Soldes {
  soldeCp: number;
  soldeRtt: number;
  soldeCet?: number;
}

export type Resultat<T> = { ok: true; valeur: T } | { ok: false; erreur: string };
const echec = (erreur: string): { ok: false; erreur: string } => ({ ok: false, erreur });

/** Les soldes ont au plus deux décimales : on calcule en centièmes pour éviter les erreurs d'arrondi. */
const arrondir = (n: number) => Math.round(n * 100) / 100;
const fmt = (n: number) => String(n).replace(".", ",");

/** Seuls les CP et les RTT utilisent un solde. */
export function soldeConcerne(type: TypeAbsence): keyof Soldes | null {
  if (type === "CP") return "soldeCp";
  if (type === "RTT") return "soldeRtt";
  if (type === "CONGE_CET") return "soldeCet";
  return null;
}

/** Solde disponible = solde actuel − demandes du même type déjà en attente (sauf `idExclu`). */
export function soldeDisponible(
  soldes: Soldes,
  absences: Absence[],
  type: TypeAbsence,
  idExclu?: string,
) {
  const cle = soldeConcerne(type);
  if (!cle) return null;
  const enAttente = absences
    .filter((a) => a.type === type && a.statut === "EN_ATTENTE" && a.id !== idExclu)
    .reduce((total, a) => total + Math.round(a.duree * 100), 0);
  return (Math.round((soldes[cle] ?? 0) * 100) - enAttente) / 100;
}

/** Chevauchement avec une autre demande en attente ou validée de la même personne. */
function chevauchement(demande: Absence, autres: Absence[]) {
  return autres.find(
    (a) =>
      a.id !== demande.id &&
      a.idCollaborateur === demande.idCollaborateur &&
      (a.statut === "EN_ATTENTE" || a.statut === "VALIDEE") &&
      seChevauchent(a, demande),
  );
}

export type NouvelleDemande = Pick<
  Absence,
  | "id"
  | "idCollaborateur"
  | "type"
  | "dateDebut"
  | "momentDebut"
  | "dateFin"
  | "momentFin"
  | "commentaire"
>;

/** Crée un brouillon. Les dates doivent être correctes ; le solde et les chevauchements ne bloquent pas. */
export function creerBrouillon(nouvelle: NouvelleDemande): Resultat<Absence> {
  if (!TYPES_ABSENCE.includes(nouvelle.type)) return echec("Type d'absence inconnu");
  const erreur = erreurPeriode(nouvelle);
  if (erreur) return echec(erreur);
  return {
    ok: true,
    valeur: {
      ...nouvelle,
      commentaire: nouvelle.commentaire.trim(),
      statut: "BROUILLON",
      duree: dureeAbsence(nouvelle),
      motif: null,
      decidePar: null,
      decideLe: null,
    },
  };
}

interface ContexteDemandeur {
  soldes: Soldes; // soldes actuels du demandeur
  autresAbsences: Absence[]; // ses autres absences
  le?: string; // date et heure ISO de l'envoi (gardée pour une validation automatique)
}

/**
 * Envoi au manager : BROUILLON → EN_ATTENTE. Le solde n'est pas modifié.
 * Télétravail : BROUILLON → VALIDEE directement (validation automatique, décision D17).
 */
export function envoyer(
  demande: Absence,
  { soldes, autresAbsences, le }: ContexteDemandeur,
): Resultat<Absence> {
  if (demande.statut !== "BROUILLON") return echec("Seul un brouillon peut être envoyé");
  const erreur = erreurPeriode(demande);
  if (erreur) return echec(erreur);
  const duree = dureeAbsence(demande);
  if (duree === 0) return echec("Cette période ne contient aucun jour ouvré");

  const conflit = chevauchement(demande, autresAbsences);
  if (conflit) {
    return echec(
      `Chevauchement avec une absence du ${conflit.dateDebut} au ${conflit.dateFin} (${LIBELLES_STATUT[conflit.statut]})`,
    );
  }
  const disponible = soldeDisponible(soldes, autresAbsences, demande.type, demande.id);
  if (disponible !== null && duree > disponible) {
    return echec(
      `Solde insuffisant : ${fmt(duree)} jour(s) demandé(s), ${fmt(disponible)} jour(s) disponible(s)`,
    );
  }
  if (estValideAutomatiquement(demande.type)) {
    return {
      ok: true,
      valeur: {
        ...demande,
        duree,
        statut: "VALIDEE",
        motif: null,
        decidePar: VALIDATION_AUTOMATIQUE,
        decideLe: le ?? null,
      },
    };
  }
  return { ok: true, valeur: { ...demande, duree, statut: "EN_ATTENTE" } };
}

/**
 * Le demandeur annule son brouillon ou sa demande en attente. Rien n'est effacé.
 * Il annule aussi lui-même un télétravail validé automatiquement, tant qu'il n'est pas passé
 * (`aujourdhui` au plus tard le premier jour) : il n'a pas eu besoin d'accord pour le poser.
 */
export function annulerParDemandeur(demande: Absence, aujourdhui?: string): Resultat<Absence> {
  if (
    demande.statut === "VALIDEE" &&
    estValideAutomatiquement(demande.type) &&
    aujourdhui !== undefined
  ) {
    if (demande.dateDebut < aujourdhui)
      return echec("Un télétravail déjà commencé ne peut plus être annulé");
    return { ok: true, valeur: { ...demande, statut: "ANNULEE" } };
  }
  if (demande.statut !== "BROUILLON" && demande.statut !== "EN_ATTENTE") {
    return echec("Seul un brouillon ou une demande en attente peut être annulé par son auteur");
  }
  return { ok: true, valeur: { ...demande, statut: "ANNULEE" } };
}

interface Decision {
  par: string; // id_collaborateur de la personne qui décide
  le: string; // date et heure ISO
}

/** Validation : EN_ATTENTE → VALIDEE, et déduction du solde CP ou RTT réel. */
export function valider(
  demande: Absence,
  { soldes, autresAbsences, par, le }: ContexteDemandeur & Decision,
): Resultat<{ absence: Absence; soldes: Soldes }> {
  if (demande.statut !== "EN_ATTENTE")
    return echec("Seule une demande en attente peut être validée");
  const duree = dureeAbsence(demande);
  if (duree === 0) return echec("Cette période ne contient aucun jour ouvré");
  const conflit = autresAbsences.find(
    (a) =>
      a.id !== demande.id &&
      a.idCollaborateur === demande.idCollaborateur &&
      a.statut === "VALIDEE" &&
      seChevauchent(a, demande),
  );
  if (conflit)
    return echec(
      `Chevauchement avec une absence validée du ${conflit.dateDebut} au ${conflit.dateFin}`,
    );

  const cle = soldeConcerne(demande.type);
  let nouveauxSoldes = soldes;
  if (cle) {
    const actuel = soldes[cle] ?? 0;
    if (duree > actuel) {
      return echec(
        `Solde insuffisant : ${fmt(duree)} jour(s) demandé(s), ${fmt(actuel)} jour(s) au solde`,
      );
    }
    nouveauxSoldes = { ...soldes, [cle]: arrondir(actuel - duree) };
  }
  return {
    ok: true,
    valeur: {
      absence: { ...demande, duree, statut: "VALIDEE", motif: null, decidePar: par, decideLe: le },
      soldes: nouveauxSoldes,
    },
  };
}

/** Refus : EN_ATTENTE → REFUSEE, avec un motif obligatoire. Le solde ne change pas. */
export function refuser(
  demande: Absence,
  { motif, par, le }: Decision & { motif: string },
): Resultat<Absence> {
  if (demande.statut !== "EN_ATTENTE")
    return echec("Seule une demande en attente peut être refusée");
  const nonRefusable = infoAbsence(demande.type).nonRefusable;
  if (nonRefusable) return echec(`Refus impossible : ${nonRefusable}`);
  if (!motif.trim()) return echec("Le motif du refus est obligatoire");
  return {
    ok: true,
    valeur: { ...demande, statut: "REFUSEE", motif: motif.trim(), decidePar: par, decideLe: le },
  };
}

/**
 * Saisie par un RH_ADMIN pour un collaborateur (l'appelant vérifie
 * peutSaisirPour ; un manager ne saisit pas pour son équipe, décision D15). Celui qui saisit est celui qui valide : l'absence est envoyée puis validée
 * aussitôt, avec les mêmes contrôles (période, chevauchement, solde), et le solde est déduit.
 */
export function saisirPourUnCollaborateur(
  brouillon: Absence,
  contexte: ContexteDemandeur & Decision,
): Resultat<{ absence: Absence; soldes: Soldes }> {
  const envoi = envoyer(brouillon, contexte);
  if (!envoi.ok) return envoi;
  if (envoi.valeur.statut === "VALIDEE") {
    // Télétravail : déjà validé à l'envoi ; on garde la trace de la personne qui l'a saisi.
    return {
      ok: true,
      valeur: {
        absence: { ...envoi.valeur, decidePar: contexte.par, decideLe: contexte.le },
        soldes: contexte.soldes,
      },
    };
  }
  return valider(envoi.valeur, contexte);
}

/**
 * Annulation d'une absence validée qui n'a pas encore commencé (décision D6), avec un motif.
 * La durée déduite est recréditée une seule fois.
 */
export function annulerValidee(
  demande: Absence,
  {
    motif,
    soldes,
    aujourdhui,
    par,
    le,
  }: Decision & { motif: string; soldes: Soldes; aujourdhui: string },
): Resultat<{ absence: Absence; soldes: Soldes }> {
  if (demande.statut !== "VALIDEE")
    return echec("Seule une absence validée peut être annulée ainsi");
  if (demande.dateDebut <= aujourdhui)
    return echec("Une absence déjà commencée ne peut plus être annulée");
  if (!motif.trim()) return echec("Le motif de l'annulation est obligatoire");
  const cle = soldeConcerne(demande.type);
  const nouveauxSoldes = cle
    ? { ...soldes, [cle]: arrondir((soldes[cle] ?? 0) + demande.duree) }
    : soldes;
  return {
    ok: true,
    valeur: {
      absence: { ...demande, statut: "ANNULEE", motif: motif.trim(), decidePar: par, decideLe: le },
      soldes: nouveauxSoldes,
    },
  };
}

/** Demandes en attente que cette personne a le droit de traiter (tableau de bord manager). */
export function demandesATraiter(
  utilisateur: Utilisateur,
  absences: Absence[],
  collaborateurs: Map<string, Collaborateur>,
  // Règle de droit utilisée ; avec les délégations : peutTraiterAvecDelegation (delegations.ts).
  peutTraiter: (u: Utilisateur, demandeur: Collaborateur) => boolean = peutTraiterDemande,
) {
  return absences.filter((a) => {
    const demandeur = collaborateurs.get(a.idCollaborateur);
    return (
      a.statut === "EN_ATTENTE" && demandeur !== undefined && peutTraiter(utilisateur, demandeur)
    );
  });
}

/* ---------- Complément RTT ↔ CP quand un solde ne suffit pas ---------- */

/** Pour une demande de RTT, le complément proposé est en CP, et inversement. */
export const COMPLEMENTS: Partial<Record<TypeAbsence, TypeAbsence>> = { RTT: "CP", CP: "RTT" };

export interface PropositionComplement {
  typeInitial: TypeAbsence;
  typeComplement: TypeAbsence;
  joursInitial: number; // jours gardés sur le type demandé (peut être 0)
  joursComplement: number; // jours manquants, pris sur l'autre compteur
  disponibleInitial: number;
  disponibleComplement: number;
}

/**
 * Si le solde du type demandé (RTT ou CP) ne suffit pas, mais que l'autre compteur peut couvrir
 * les jours manquants, propose un complément. Sinon (solde suffisant, ou les deux réunis ne suffisent
 * pas, ou type sans compteur) : null. Le type demandé est utilisé en premier, par demi-journées entières.
 */
export function proposerComplement(
  demande: Absence,
  soldes: Soldes,
  autresAbsences: Absence[],
): PropositionComplement | null {
  const typeComplement = COMPLEMENTS[demande.type];
  if (!typeComplement || erreurPeriode(demande)) return null;
  const duree = dureeAbsence(demande);
  const disponibleInitial = soldeDisponible(soldes, autresAbsences, demande.type, demande.id) ?? 0;
  if (duree === 0 || duree <= disponibleInitial) return null;
  const joursInitial = Math.max(0, Math.floor(disponibleInitial * 2) / 2);
  const joursComplement = (Math.round(duree * 2) - Math.round(joursInitial * 2)) / 2;
  const disponibleComplement = soldeDisponible(soldes, autresAbsences, typeComplement) ?? 0;
  if (joursComplement > disponibleComplement) return null;
  return {
    typeInitial: demande.type,
    typeComplement,
    joursInitial,
    joursComplement,
    disponibleInitial,
    disponibleComplement,
  };
}

/** Demi-journées ouvrées d'une période, dans l'ordre : [jour, 0 = matin | 1 = après-midi]. */
function demiJourneesOuvrees(p: Periode): [string, 0 | 1][] {
  const liste: [string, 0 | 1][] = [];
  for (let jour = p.dateDebut; jour <= p.dateFin; jour = ajouterJours(jour, 1)) {
    if (!estJourOuvre(jour)) continue;
    if (!(jour === p.dateDebut && p.momentDebut === "APRES_MIDI")) liste.push([jour, 0]);
    if (!(jour === p.dateFin && p.momentFin === "MIDI")) liste.push([jour, 1]);
  }
  return liste;
}

/**
 * Coupe une période après un certain nombre de jours ouvrés (par demi-journées) :
 * la première partie couvre ces jours, la seconde le reste. Renvoie une seule période si la coupe
 * tombe au début ou à la fin.
 */
export function decouperPeriode(p: Periode, joursPremierePartie: number): Periode[] {
  const demi = demiJourneesOuvrees(p);
  const k = Math.round(joursPremierePartie * 2);
  if (k <= 0 || k >= demi.length) return [p];
  const [finJour, finDemi] = demi[k - 1]!;
  const [debutJour, debutDemi] = demi[k]!;
  return [
    {
      dateDebut: p.dateDebut,
      momentDebut: p.momentDebut,
      dateFin: finJour,
      momentFin: finDemi === 0 ? "MIDI" : "SOIR",
    },
    {
      dateDebut: debutJour,
      momentDebut: debutDemi === 0 ? "MATIN" : "APRES_MIDI",
      dateFin: p.dateFin,
      momentFin: p.momentFin,
    },
  ];
}

/** Transforme la demande en une ou deux demandes (type demandé, puis complément), encore en brouillon. */
export function appliquerComplement(
  demande: Absence,
  proposition: PropositionComplement,
): Absence[] {
  const morceaux = decouperPeriode(demande, proposition.joursInitial);
  const types =
    proposition.joursInitial === 0
      ? [proposition.typeComplement]
      : morceaux.length === 1
        ? [proposition.typeInitial]
        : [proposition.typeInitial, proposition.typeComplement];
  const note = `Complément ${LIBELLES_TYPE_ABSENCE[proposition.typeComplement]} (solde ${proposition.typeInitial} insuffisant)`;
  return morceaux.map((periode, i) => {
    const type = types[i]!;
    return {
      ...demande,
      ...periode,
      id: morceaux.length > 1 ? `${demande.id}-${i + 1}` : demande.id,
      type,
      duree: dureeAbsence(periode),
      commentaire: [demande.commentaire, type === proposition.typeComplement ? note : ""]
        .filter(Boolean)
        .join(" · "),
    };
  });
}

/** Envoie la demande découpée : chaque partie passe « En attente » avec les contrôles habituels. */
export function envoyerAvecComplement(
  demande: Absence,
  proposition: PropositionComplement,
  { soldes, autresAbsences }: ContexteDemandeur,
): Resultat<Absence[]> {
  const envoyees: Absence[] = [];
  for (const partie of appliquerComplement(demande, proposition)) {
    const r = envoyer(partie, { soldes, autresAbsences: [...autresAbsences, ...envoyees] });
    if (!r.ok) return r;
    envoyees.push(r.valeur);
  }
  return { ok: true, valeur: envoyees };
}
`````

## `src/lib/absences/historique.test.ts`

`````ts
import { describe, expect, it } from "vitest";
import type { Absence } from "./demandes";
import { debutHistorique, historique12Mois } from "./historique";

const a = (
  id: string,
  idCollaborateur: string,
  dateDebut: string,
  dateFin: string,
  statut: Absence["statut"] = "VALIDEE",
): Absence => ({
  id,
  idCollaborateur,
  type: "CP",
  dateDebut,
  momentDebut: "MATIN",
  dateFin,
  momentFin: "SOIR",
  commentaire: "",
  statut,
  duree: 1,
  motif: null,
  decidePar: null,
  decideLe: null,
});

describe("historique des 12 derniers mois (CDC §5.3)", () => {
  it("part du même jour un an plus tôt", () => {
    expect(debutHistorique("2027-01-20")).toBe("2026-01-20");
    expect(debutHistorique("2028-02-29")).toBe("2027-02-28");
  });

  it("garde les absences de la personne qui touchent les 12 derniers mois, sans les brouillons", () => {
    const absences = [
      a("vieille", "1052", "2025-12-01", "2026-01-19"), // finie avant la fenêtre
      a("a-cheval", "1052", "2026-01-19", "2026-01-21"), // touche la fenêtre
      a("refusee", "1052", "2026-06-01", "2026-06-02", "REFUSEE"),
      a("recente", "1052", "2027-01-11", "2027-01-12"),
      a("brouillon", "1052", "2026-09-01", "2026-09-01", "BROUILLON"),
      a("future", "1052", "2027-03-01", "2027-03-02", "EN_ATTENTE"), // pas encore commencée
      a("autre", "1043", "2026-10-01", "2026-10-01"),
    ];
    expect(historique12Mois(absences, "1052", "2027-01-20").map((x) => x.id)).toEqual([
      "recente",
      "refusee",
      "a-cheval",
    ]);
  });
});
`````

## `src/lib/absences/historique.ts`

`````ts
// Historique des absences d'un collaborateur sur les 12 derniers mois (CDC §5.3).
// Fenêtre : du même jour un an plus tôt jusqu'à aujourd'hui (inclus). Une absence compte si elle
// touche cette fenêtre. Les brouillons ne font pas partie de l'historique (rien n'a été demandé).
// Les droits de lecture sont appliqués avant (peutVoirAbsence) : la liste reçue est déjà filtrée.
import type { Absence } from "./demandes";

/** Début de la fenêtre : même jour un an plus tôt (29 février → 28 février). */
export function debutHistorique(aujourdhui: string) {
  const annee = Number(aujourdhui.slice(0, 4)) - 1;
  const md = aujourdhui.slice(5) === "02-29" ? "02-28" : aujourdhui.slice(5);
  return `${annee}-${md}`;
}

export function historique12Mois(absences: Absence[], idCollaborateur: string, aujourdhui: string) {
  const debut = debutHistorique(aujourdhui);
  return absences
    .filter(
      (a) =>
        a.idCollaborateur === idCollaborateur &&
        a.statut !== "BROUILLON" &&
        a.dateFin >= debut &&
        a.dateDebut <= aujourdhui,
    )
    .sort((a, b) => b.dateDebut.localeCompare(a.dateDebut) || a.id.localeCompare(b.id));
}
`````

## `src/lib/absences/journal-compteurs.ts`

`````ts
// Journal des compteurs (décision D27), consultable par les administrateurs RH :
// qui a modifié quel compteur, quand, et la valeur avant / après. Chaque changement de période
// (CP N-2, N-1, N ; RTT N-2, N-1, N ; CET) donne une ligne. Le journal n'est jamais modifié :
// on ajoute seulement des lignes.
import { PERIODES, type Compteurs, type NomCompteur, type PeriodeCompteur } from "./compteurs";

export type OrigineChangement = "AJUSTEMENT_RH" | "VALIDATION" | "ANNULATION" | "SOLIDARITE";

export const LIBELLES_ORIGINE: Record<OrigineChangement, string> = {
  AJUSTEMENT_RH: "Ajustement RH",
  VALIDATION: "Absence validée",
  ANNULATION: "Absence annulée",
  SOLIDARITE: "Journée de solidarité",
};

export interface EntreeJournal {
  id: string;
  le: string; // date et heure ISO
  par: string; // id de la personne qui a fait l'action
  idCollaborateur: string;
  compteur: NomCompteur;
  periode: PeriodeCompteur | null; // null pour le CET
  avant: number;
  apres: number;
  origine: OrigineChangement;
  reference: string; // ex. « Congés payés du 2027-01-18 au 2027-01-20 »
}

/** Lignes du journal pour passer de `avant` à `apres` (seules les valeurs qui changent). */
export function changementsCompteurs(
  avant: Compteurs,
  apres: Compteurs,
  contexte: Omit<EntreeJournal, "id" | "compteur" | "periode" | "avant" | "apres">,
): EntreeJournal[] {
  const lignes: EntreeJournal[] = [];
  const ajouter = (
    compteur: NomCompteur,
    periode: PeriodeCompteur | null,
    a: number,
    b: number,
  ) => {
    if (Math.round(a * 100) === Math.round(b * 100)) return;
    lignes.push({
      ...contexte,
      id: `${contexte.le}-${contexte.idCollaborateur}-${compteur}-${periode ?? "cet"}`,
      compteur,
      periode,
      avant: a,
      apres: b,
    });
  };
  (["cp", "rtt"] as const).forEach((c) =>
    PERIODES.forEach((p) => ajouter(c, p, avant[c][p], apres[c][p])),
  );
  ajouter("cet", null, avant.cet, apres.cet);
  return lignes;
}

/** Filtre du journal (vide = tout), du plus récent au plus ancien. */
export function filtrerJournal(
  journal: EntreeJournal[],
  filtre: { idCollaborateur?: string | undefined; compteur?: NomCompteur | undefined },
) {
  return journal
    .filter(
      (e) =>
        (!filtre.idCollaborateur || e.idCollaborateur === filtre.idCollaborateur) &&
        (!filtre.compteur || e.compteur === filtre.compteur),
    )
    .sort((a, b) => b.le.localeCompare(a.le));
}
`````

## `src/lib/absences/jours-feries.test.ts`

`````ts
import { afterEach, describe, expect, it } from "vitest";
import {
  definirParametresCalendrier,
  erreurParametres,
  estChome,
  estJourOuvre,
  journeeSolidarite,
  nomFerie,
  PARAMETRES_PAR_DEFAUT,
  retraitSolidarite,
  type ParametresCalendrier,
} from "./calendrier";
import { dureeAbsence } from "./periode";

const p = (dateDebut: string, dateFin: string): Parameters<typeof dureeAbsence>[0] => ({
  dateDebut,
  momentDebut: "MATIN",
  dateFin,
  momentFin: "SOIR",
});

const avec = (modif: Partial<ParametresCalendrier>) =>
  definirParametresCalendrier({ ...PARAMETRES_PAR_DEFAUT, ...modif });

afterEach(() => definirParametresCalendrier(PARAMETRES_PAR_DEFAUT));

describe("calendrier des jours fériés paramétrable", () => {
  it("par défaut, la journée de solidarité est fractionnée : tous les jours fériés restent chômés (CDC §5.3)", () => {
    expect(journeeSolidarite(2027)).toMatchObject({ mode: "FRACTIONNEE", jourTravaille: null });
    expect(estJourOuvre("2027-05-17")).toBe(false);
    expect(nomFerie("2027-05-17")).toBe("Lundi de Pentecôte");
    expect(dureeAbsence(p("2027-05-17", "2027-05-21"))).toBe(4);
  });

  it("si les RH choisissent le lundi de Pentecôte, il devient travaillé", () => {
    avec({ solidarite: { "2027": { mode: "LUNDI_PENTECOTE" } } });
    expect(journeeSolidarite(2027).jourTravaille).toBe("2027-05-17");
    expect(estJourOuvre("2027-05-17")).toBe(true);
    expect(nomFerie("2027-05-17")).toBe("Lundi de Pentecôte (journée de solidarité, travaillé)");
    expect(dureeAbsence(p("2027-05-17", "2027-05-21"))).toBe(5);
  });

  it("la journée de solidarité peut être un autre jour férié, qui devient travaillé", () => {
    avec({ solidarite: { "2027": { mode: "AUTRE_FERIE", date: "2027-05-06" } } });
    expect(estJourOuvre("2027-05-06")).toBe(true); // Ascension travaillée
    expect(estJourOuvre("2027-05-17")).toBe(false); // Pentecôte de nouveau chômée
  });

  it("en mode RTT ou fractionnée, aucun jour férié n'est travaillé", () => {
    avec({ solidarite: { "2027": { mode: "RTT" }, "2028": { mode: "FRACTIONNEE" } } });
    expect(journeeSolidarite(2027).jourTravaille).toBeNull();
    expect(estJourOuvre("2027-05-17")).toBe(false);
    expect(estJourOuvre("2028-06-05")).toBe(false); // lundi de Pentecôte 2028
    expect(retraitSolidarite(100)).toBe(1);
    expect(retraitSolidarite(80)).toBe(0.8);
  });

  it("un jour férié peut être travaillé, et un jour chômé propre à l'entreprise ajouté", () => {
    avec({
      feriesTravailles: ["2027-11-11"],
      joursChomesAjoutes: [{ date: "2027-11-12", nom: "Pont de l'Armistice" }],
    });
    expect(estJourOuvre("2027-11-11")).toBe(true);
    expect(nomFerie("2027-11-11")).toBe("Armistice 1918 (travaillé dans l'entreprise)");
    expect(estChome("2027-11-12")).toBe(true);
    expect(nomFerie("2027-11-12")).toBe("Pont de l'Armistice (jour chômé de l'entreprise)");
    expect(dureeAbsence(p("2027-11-08", "2027-11-12"))).toBe(4); // le pont ne compte pas
  });

  it("le 1er mai reste toujours chômé, et les erreurs de saisie sont signalées", () => {
    expect(
      erreurParametres({ ...PARAMETRES_PAR_DEFAUT, feriesTravailles: ["2027-05-01"] }),
    ).toMatch(/1er mai/);
    expect(
      erreurParametres({
        ...PARAMETRES_PAR_DEFAUT,
        solidarite: { "2027": { mode: "AUTRE_FERIE", date: "2027-05-01" } },
      }),
    ).toMatch(/1er mai|jour férié/);
    expect(
      erreurParametres({ ...PARAMETRES_PAR_DEFAUT, feriesTravailles: ["2027-03-03"] }),
    ).toMatch(/n'est pas un jour férié/);
    expect(
      erreurParametres({
        ...PARAMETRES_PAR_DEFAUT,
        joursChomesAjoutes: [{ date: "2027-12-24", nom: " " }],
      }),
    ).toMatch(/nom/);
    expect(erreurParametres(PARAMETRES_PAR_DEFAUT)).toBeNull();
    avec({ feriesTravailles: ["2027-05-01"] });
    expect(estChome("2027-05-01")).toBe(true);
  });
});

describe("journée de solidarité en mode RTT", () => {
  it("retire 1 RTT à temps plein, au prorata à temps partiel, et signale les soldes insuffisants", async () => {
    const { retirerSolidariteRtt } = await import("./solidarite");
    const { compteursInitiaux } = await import("./compteurs");
    const personnes = [
      { id: "1", prenom: "A", nom: "PLEIN", tauxTempsTravail: 100 },
      { id: "2", prenom: "B", nom: "PARTIEL", tauxTempsTravail: 80 },
      { id: "3", prenom: "C", nom: "SANS", tauxTempsTravail: 100 },
    ];
    const soldes: Record<string, number> = { "1": 3, "2": 3, "3": 0.5 };
    const r = retirerSolidariteRtt(personnes, (id) =>
      compteursInitiaux({ soldeCp: 0, soldeRtt: soldes[id]! }),
    );
    expect(r.nouveaux["1"]!.rtt.N).toBe(2);
    expect(r.nouveaux["2"]!.rtt.N).toBe(2.2);
    expect(r.insuffisants).toEqual(["C SANS"]);
  });
});
`````

## `src/lib/absences/motifs-refus.ts`

`````ts
// Motifs de refus d'une demande d'absence (décision D22) : une liste de réponses prédéfinies,
// plus « Autre », qui demande un texte libre. Le motif reste obligatoire (refuser, demandes.ts).
// Repère juridique : l'employeur fixe l'ordre des départs en congés après avis du CSE
// (C. trav., art. L3141-15 et L3141-16) ; un refus doit rester justifié par l'organisation.

export const AUTRE_MOTIF = "AUTRE";

export const MOTIFS_REFUS = [
  { code: "NECESSITE_SERVICE", libelle: "Nécessités de service (continuité de l'activité)" },
  { code: "EFFECTIF_MINIMUM", libelle: "Effectif minimum de l'équipe non atteint sur la période" },
  { code: "FORTE_ACTIVITE", libelle: "Période de forte activité" },
  { code: "CONGES_COLLEGUES", libelle: "Trop de collègues déjà absents sur la période" },
  { code: "DELAI_PREVENANCE", libelle: "Délai de prévenance non respecté" },
  { code: "ORDRE_DEPARTS", libelle: "Dates incompatibles avec l'ordre des départs en congés" },
  {
    code: "DATES_A_REVOIR",
    libelle: "Dates à revoir ensemble : merci de proposer une autre période",
  },
  { code: AUTRE_MOTIF, libelle: "Autre (préciser)" },
] as const;

export type CodeMotifRefus = (typeof MOTIFS_REFUS)[number]["code"];

/**
 * Texte du motif enregistré sur la demande. « Autre » exige un texte libre ; pour un motif
 * prédéfini, un complément facultatif est ajouté après le libellé.
 */
export function texteMotifRefus(
  code: string,
  precision: string,
): { ok: true; motif: string } | { ok: false; erreur: string } {
  const choix = MOTIFS_REFUS.find((m) => m.code === code);
  if (!choix) return { ok: false, erreur: "Choisissez un motif de refus" };
  const libre = precision.trim();
  if (choix.code === AUTRE_MOTIF) {
    return libre ? { ok: true, motif: libre } : { ok: false, erreur: "Écrivez le motif du refus" };
  }
  return { ok: true, motif: libre ? `${choix.libelle} : ${libre}` : choix.libelle };
}
`````

## `src/lib/absences/notifications.ts`

`````ts
// Notifications de la GTA dans l'application (décision D26) :
// - pour le DEMANDEUR : sa demande a été validée, refusée ou annulée par quelqu'un d'autre ;
// - pour le VALIDEUR : une demande attend sa décision (y compris par délégation).
// Les notifications se déduisent des données ; seule la liste des notifications déjà lues est
// gardée, par utilisateur (clé = id de l'absence + statut : une nouvelle décision renotifie).
import type { Collaborateur } from "../collaborateurs/types";
import type { Absence } from "./demandes";
import { VALIDATION_AUTOMATIQUE } from "./demandes";
import { infoAbsence } from "./types-absence";

export type GenreNotification = "VALIDEE" | "REFUSEE" | "ANNULEE" | "A_TRAITER";

export interface Notification {
  cle: string;
  genre: GenreNotification;
  absence: Absence;
  titre: string;
  detail: string;
  date: string | null; // date de la décision (ISO), pour trier
}

export const cleNotification = (a: Absence) => `${a.id}:${a.statut}`;

const periode = (a: Absence) =>
  a.dateDebut === a.dateFin ? `le ${a.dateDebut}` : `du ${a.dateDebut} au ${a.dateFin}`;

/**
 * Notifications non lues de cet utilisateur, les plus récentes d'abord.
 * `aTraiter` : demandes qu'il peut traiter (demandesATraiter, avec les délégations).
 */
export function notificationsDe(
  idUtilisateur: string,
  absences: Absence[],
  aTraiter: Absence[],
  collaborateurs: Map<string, Pick<Collaborateur, "prenom" | "nom">>,
  lues: ReadonlySet<string>,
): Notification[] {
  const nom = (id: string | null) => {
    const c = id ? collaborateurs.get(id) : undefined;
    return c ? `${c.prenom} ${c.nom}` : "un administrateur";
  };
  const decisions: Notification[] = absences
    .filter(
      (a) =>
        a.idCollaborateur === idUtilisateur &&
        (a.statut === "VALIDEE" || a.statut === "REFUSEE" || a.statut === "ANNULEE") &&
        a.decidePar !== null &&
        a.decidePar !== idUtilisateur &&
        a.decidePar !== VALIDATION_AUTOMATIQUE,
    )
    .map((a) => {
      const libelle = infoAbsence(a.type).libelle;
      const verbe = { VALIDEE: "validée", REFUSEE: "refusée", ANNULEE: "annulée" }[
        a.statut as "VALIDEE" | "REFUSEE" | "ANNULEE"
      ];
      return {
        cle: cleNotification(a),
        genre: a.statut as GenreNotification,
        absence: a,
        titre: `Demande ${verbe} : ${libelle}`,
        detail: `${periode(a)}, par ${nom(a.decidePar)}${a.motif ? ` · motif : ${a.motif}` : ""}`,
        date: a.decideLe,
      };
    });
  const demandes: Notification[] = aTraiter.map((a) => ({
    cle: cleNotification(a),
    genre: "A_TRAITER" as const,
    absence: a,
    titre: `À valider : ${infoAbsence(a.type).libelle}`,
    detail: `${nom(a.idCollaborateur)}, ${periode(a)} (${String(a.duree).replace(".", ",")} j)`,
    date: null,
  }));
  return [...demandes, ...decisions]
    .filter((n) => !lues.has(n.cle))
    .sort((x, y) => (y.date ?? "9999").localeCompare(x.date ?? "9999"));
}
`````

## `src/lib/absences/periode.test.ts`

`````ts
import { describe, expect, it } from "vitest";
import { aujourdhuiParis, dimancheDePaques, joursFeries, lundiDeLaSemaine } from "./calendrier";
import {
  couvreDemiJournee,
  dureeAbsence,
  dureeDansLeMois,
  erreurPeriode,
  seChevauchent,
  type Periode,
} from "./periode";

/** Période en journées entières par défaut. */
const p = (
  dateDebut: string,
  dateFin: string,
  momentDebut: Periode["momentDebut"] = "MATIN",
  momentFin: Periode["momentFin"] = "SOIR",
): Periode => ({
  dateDebut,
  dateFin,
  momentDebut,
  momentFin,
});

describe("jours fériés", () => {
  it("donne les 11 jours fériés de 2026", () => {
    expect(joursFeries(2026)).toEqual([
      "2026-01-01",
      "2026-04-06",
      "2026-05-01",
      "2026-05-08",
      "2026-05-14",
      "2026-05-25",
      "2026-07-14",
      "2026-08-15",
      "2026-11-01",
      "2026-11-11",
      "2026-12-25",
    ]);
  });

  it("calcule les fêtes mobiles de 2027 à partir de Pâques (28 mars)", () => {
    expect(dimancheDePaques(2027)).toBe("2027-03-28");
    expect(joursFeries(2027)).toEqual(
      expect.arrayContaining(["2027-03-29", "2027-05-06", "2027-05-17"]),
    );
    expect(joursFeries(2027)).toHaveLength(11);
  });
});

describe("durée d'une absence en jours ouvrés", () => {
  it.each([
    ["lundi au mercredi", p("2027-01-18", "2027-01-20"), 3],
    ["semaine complète du lundi au vendredi", p("2026-11-23", "2026-11-27"), 5],
    ["du vendredi au lundi : week-end exclu", p("2027-01-22", "2027-01-25"), 2],
    ["11 novembre exclu", p("2026-11-09", "2026-11-13"), 4],
    ["changement d'année avec le 1er janvier férié", p("2026-12-31", "2027-01-04"), 2],
    ["lundi de Pâques 2027 exclu", p("2027-03-26", "2027-03-30"), 2],
    ["départ l'après-midi", p("2027-01-18", "2027-01-20", "APRES_MIDI"), 2.5],
    [
      "départ l'après-midi, retour l'après-midi",
      p("2027-01-18", "2027-01-20", "APRES_MIDI", "MIDI"),
      2,
    ],
    ["un matin", p("2027-01-18", "2027-01-18", "MATIN", "MIDI"), 0.5],
    ["un après-midi", p("2027-01-18", "2027-01-18", "APRES_MIDI", "SOIR"), 0.5],
    ["un week-end seul", p("2027-01-16", "2027-01-17"), 0],
    ["samedi après-midi au lundi soir", p("2027-01-16", "2027-01-18", "APRES_MIDI"), 1],
    ["fin de mois à cheval", p("2027-01-29", "2027-02-02"), 3],
  ])("%s", (_libelle, periode, attendu) => {
    expect(dureeAbsence(periode)).toBe(attendu);
  });

  it("refuse une fin avant le début, une date impossible ou un après-midi qui finit à midi", () => {
    expect(erreurPeriode(p("2027-01-20", "2027-01-18"))).not.toBeNull();
    expect(erreurPeriode(p("2027-02-30", "2027-03-01"))).not.toBeNull();
    expect(erreurPeriode(p("2027-01-18", "2027-01-18", "APRES_MIDI", "MIDI"))).not.toBeNull();
    expect(dureeAbsence(p("2027-01-20", "2027-01-18"))).toBe(0);
    expect(erreurPeriode(p("2027-01-18", "2027-01-20"))).toBeNull();
  });

  it("compte uniquement la partie comprise dans le mois", () => {
    expect(dureeDansLeMois(p("2027-01-29", "2027-02-02"), 2027, 1)).toBe(1);
    expect(dureeDansLeMois(p("2027-01-29", "2027-02-02"), 2027, 2)).toBe(2);
    expect(dureeDansLeMois(p("2026-12-31", "2027-01-04"), 2026, 12)).toBe(1);
    expect(dureeDansLeMois(p("2027-01-29", "2027-02-02"), 2027, 3)).toBe(0);
  });
});

describe("chevauchements", () => {
  it("détecte deux absences sur la même demi-journée", () => {
    expect(
      seChevauchent(p("2027-01-18", "2027-01-20"), p("2027-01-20", "2027-01-20", "MATIN", "MIDI")),
    ).toBe(true);
  });

  it("accepte le matin pour l'une et l'après-midi pour l'autre", () => {
    expect(
      seChevauchent(
        p("2027-01-18", "2027-01-20", "MATIN", "MIDI"),
        p("2027-01-20", "2027-01-22", "APRES_MIDI"),
      ),
    ).toBe(false);
  });

  it("accepte des dates séparées", () => {
    expect(seChevauchent(p("2027-01-18", "2027-01-19"), p("2027-01-20", "2027-01-21"))).toBe(false);
  });

  it("sait si une demi-journée est couverte", () => {
    const absence = p("2027-01-18", "2027-01-20", "APRES_MIDI", "MIDI");
    expect(couvreDemiJournee(absence, "2027-01-18", 0)).toBe(false);
    expect(couvreDemiJournee(absence, "2027-01-18", 1)).toBe(true);
    expect(couvreDemiJournee(absence, "2027-01-20", 1)).toBe(false);
  });
});

describe("dates du jour", () => {
  it("utilise le fuseau de Paris : le 31/12 à 23 h 30 UTC, on est déjà le 1er janvier", () => {
    expect(aujourdhuiParis(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });

  it("trouve le lundi de la semaine", () => {
    expect(lundiDeLaSemaine("2027-01-20")).toBe("2027-01-18");
    expect(lundiDeLaSemaine("2027-01-24")).toBe("2027-01-18"); // dimanche
  });
});
`````

## `src/lib/absences/periode.ts`

`````ts
// Durée d'une absence en jours ouvrés, à la demi-journée près.
// Simplification assumée (CDC §5.3) : décompte en jours OUVRÉS et non en jours ouvrables,
// identique pour les temps partiels.
import { ajouterJours, estDateValide, estJourOuvre } from "./calendrier";

export type MomentDebut = "MATIN" | "APRES_MIDI";
export type MomentFin = "MIDI" | "SOIR";

/** Une absence commence le matin ou l'après-midi, et se termine à midi ou le soir. */
export interface Periode {
  dateDebut: string; // AAAA-MM-JJ
  momentDebut: MomentDebut;
  dateFin: string; // AAAA-MM-JJ
  momentFin: MomentFin;
}

/** Renvoie la raison pour laquelle la période est invalide, ou null si elle est correcte. */
export function erreurPeriode(p: Periode): string | null {
  if (!estDateValide(p.dateDebut)) return "Date de début invalide";
  if (!estDateValide(p.dateFin)) return "Date de fin invalide";
  if (p.dateFin < p.dateDebut) return "La date de fin est avant la date de début";
  if (p.dateDebut === p.dateFin && p.momentDebut === "APRES_MIDI" && p.momentFin === "MIDI") {
    return "Une absence d'un seul jour ne peut pas commencer l'après-midi et finir à midi";
  }
  return null;
}

/**
 * Nombre de jours d'absence, éventuellement limité aux dates comprises entre `debutLimite` et `finLimite`.
 * Chaque jour ouvré compte 2 demi-journées de 0,5 jour ; week-ends et jours fériés comptent 0.
 * Une période invalide compte 0.
 */
export function dureeAbsence(p: Periode, debutLimite?: string, finLimite?: string): number {
  if (erreurPeriode(p)) return 0;
  const debut = debutLimite && debutLimite > p.dateDebut ? debutLimite : p.dateDebut;
  const fin = finLimite && finLimite < p.dateFin ? finLimite : p.dateFin;
  let demiJournees = 0; // entier : pas d'erreur d'arrondi
  for (let jour = debut; jour <= fin; jour = ajouterJours(jour, 1)) {
    if (!estJourOuvre(jour)) continue;
    demiJournees += 2;
    if (jour === p.dateDebut && p.momentDebut === "APRES_MIDI") demiJournees--;
    if (jour === p.dateFin && p.momentFin === "MIDI") demiJournees--;
  }
  return demiJournees / 2;
}

/** Durée d'une absence comprise dans un mois donné (mois de 1 à 12). */
export function dureeDansLeMois(p: Periode, annee: number, mois: number) {
  const debut = `${annee}-${String(mois).padStart(2, "0")}-01`;
  const fin = ajouterJours(
    mois === 12 ? `${annee + 1}-01-01` : `${annee}-${String(mois + 1).padStart(2, "0")}-01`,
    -1,
  );
  return dureeAbsence(p, debut, fin);
}

/** Position d'une demi-journée dans le temps, pour comparer deux périodes. */
const borneDebut = (p: Periode) => `${p.dateDebut}#${p.momentDebut === "MATIN" ? 0 : 1}`;
const borneFin = (p: Periode) => `${p.dateFin}#${p.momentFin === "MIDI" ? 0 : 1}`;

/** Deux absences se chevauchent-elles ? Un matin et l'après-midi du même jour ne se chevauchent pas. */
export function seChevauchent(a: Periode, b: Periode) {
  return borneDebut(a) <= borneFin(b) && borneDebut(b) <= borneFin(a);
}

/** L'absence couvre-t-elle cette demi-journée ? (0 = matin, 1 = après-midi) */
export function couvreDemiJournee(p: Periode, jour: string, demi: 0 | 1) {
  const borne = `${jour}#${demi}`;
  return borneDebut(p) <= borne && borne <= borneFin(p);
}
`````

## `src/lib/absences/solidarite.ts`

`````ts
// Journée de solidarité en mode « jour de RTT retiré » (décision D23) : pour une année, on retire
// à chaque collaborateur 1 jour de RTT à temps plein, au prorata de son temps de travail
// (C. trav., art. L3133-10), en commençant par les RTT les plus anciens. Une seule fois par année.
import type { Collaborateur } from "../collaborateurs/types";
import { retraitSolidarite } from "./calendrier";
import { imputer, type Compteurs } from "./compteurs";

export function retirerSolidariteRtt(
  personnes: Pick<Collaborateur, "id" | "prenom" | "nom" | "tauxTempsTravail">[],
  compteursDe: (id: string) => Compteurs,
) {
  const nouveaux: Record<string, Compteurs> = {};
  const insuffisants: string[] = [];
  personnes.forEach((p) => {
    const r = imputer(compteursDe(p.id), "rtt", retraitSolidarite(p.tauxTempsTravail));
    if (r) nouveaux[p.id] = r.compteurs;
    else insuffisants.push(`${p.prenom} ${p.nom}`);
  });
  return { nouveaux, insuffisants };
}
`````

## `src/lib/absences/stockage-local.ts`

`````ts
// Mémoire TEMPORAIRE des absences et des compteurs, dans le navigateur, en attendant la base Lovable Cloud.
// Utilisée uniquement par la page /absences en mode développement : les données ne sont pas partagées
// entre utilisateurs et disparaissent si le navigateur est vidé.
import { useCallback, useEffect, useState } from "react";
import { PARAMETRES_PAR_DEFAUT, type ParametresCalendrier } from "./calendrier";
import { compteursInitiaux, type Compteurs } from "./compteurs";
import type { Delegation } from "./delegations";
import type { Absence, Soldes } from "./demandes";
import type { EntreeJournal } from "./journal-compteurs";

const CLE = "sirh.gta.v1";

export interface DonneesGta {
  absences: Absence[];
  compteurs: Record<string, Compteurs>; // compteurs modifiés (validations, ajustements RH), par id_collaborateur
  delegations: Delegation[]; // délégations manuelles (D25)
  delegationsParDefaut: Record<string, string>; // idManager → délégataire automatique pendant ses absences
  journalCompteurs: EntreeJournal[]; // qui a modifié quel compteur (D27)
  notificationsLues: Record<string, string[]>; // par utilisateur : clés des notifications lues (D26)
  parametresCalendrier: ParametresCalendrier; // jours fériés et journée de solidarité (D23)
}

const VIDE: DonneesGta = {
  absences: [],
  compteurs: {},
  delegations: [],
  delegationsParDefaut: {},
  journalCompteurs: [],
  notificationsLues: {},
  parametresCalendrier: PARAMETRES_PAR_DEFAUT,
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
`````

## `src/lib/absences/suivi-mensuel.test.ts`

`````ts
import { describe, expect, it } from "vitest";
import type { Absence, StatutAbsence, TypeAbsence } from "./demandes";
import { AUTRE_MOTIF, MOTIFS_REFUS, texteMotifRefus } from "./motifs-refus";
import { libellePeriode, moisCouvert, moisDeLaPeriode, suiviMensuel } from "./suivi-mensuel";

const temps = (taux = 100, dateEmbauche = "2020-01-01", dateFinContrat: string | null = null) => ({
  id: "1052",
  dateEmbauche,
  dateFinContrat,
  tauxTempsTravail: taux,
});

const absence = (
  type: TypeAbsence,
  dateDebut: string,
  dateFin: string,
  statut: StatutAbsence,
): Absence => ({
  id: `${type}-${dateDebut}`,
  idCollaborateur: "1052",
  type,
  dateDebut,
  momentDebut: "MATIN",
  dateFin,
  momentFin: "SOIR",
  commentaire: "",
  statut,
  duree: 0,
  motif: null,
  decidePar: null,
  decideLe: null,
});

const ligne = (lignes: ReturnType<typeof suiviMensuel>, annee: number, mois: number) =>
  lignes.find((l) => l.annee === annee && l.mois === mois)!;

describe("suivi mensuel des compteurs", () => {
  it("découpe la période : CP de juin à mai, RTT et CET par année civile", () => {
    expect(moisDeLaPeriode("cp", { annee: 2027, mois: 2 })[0]).toEqual({ annee: 2026, mois: 6 });
    expect(moisDeLaPeriode("cp", { annee: 2026, mois: 6 })[11]).toEqual({ annee: 2027, mois: 5 });
    expect(moisDeLaPeriode("rtt", { annee: 2027, mois: 2 })[0]).toEqual({ annee: 2027, mois: 1 });
    expect(libellePeriode("cp", { annee: 2026, mois: 12 })).toBe("juin 2026 → mai 2027");
  });

  it("CP : 25/12 j par mois, 25 j sur une période complète", () => {
    const l = suiviMensuel(temps(), [], "cp", { annee: 2026, mois: 12 });
    expect(ligne(l, 2026, 12)).toMatchObject({
      acquisDuMois: 2.08,
      acquisCumules: 14.58, // 7 mois (juin → décembre)
      aAcquerir: 10.42,
    });
    expect(ligne(l, 2027, 5)).toMatchObject({ acquisCumules: 25, aAcquerir: 0 });
  });

  it("le temps partiel acquiert autant de CP, mais des RTT proratisés", () => {
    expect(
      ligne(suiviMensuel(temps(80), [], "cp", { annee: 2027, mois: 5 }), 2027, 5).acquisCumules,
    ).toBe(25);
    const rtt = suiviMensuel(temps(80), [], "rtt", { annee: 2026, mois: 12 });
    expect(ligne(rtt, 2026, 12)).toMatchObject({ acquisCumules: 8, aAcquerir: 0 });
    expect(ligne(rtt, 2026, 6).acquisCumules).toBe(4);
  });

  it("ne compte que les mois entièrement couverts par le contrat", () => {
    expect(
      moisCouvert({ dateEmbauche: "2026-09-15", dateFinContrat: null }, { annee: 2026, mois: 9 }),
    ).toBe(false);
    const arrivee = suiviMensuel(temps(100, "2026-09-15"), [], "cp", { annee: 2026, mois: 12 });
    expect(ligne(arrivee, 2026, 9).acquisDuMois).toBe(0);
    expect(ligne(arrivee, 2026, 12)).toMatchObject({ acquisCumules: 6.25, aAcquerir: 10.42 }); // oct → mai
    const cdd = suiviMensuel(temps(100, "2020-01-01", "2027-02-28"), [], "cp", {
      annee: 2027,
      mois: 1,
    });
    expect(ligne(cdd, 2027, 2).aAcquerir).toBe(0);
    expect(ligne(cdd, 2027, 3).acquisDuMois).toBe(0);
  });

  it("compte les jours pris (validés) et en attente du mois, pour le bon compteur", () => {
    const absences = [
      absence("CP", "2026-12-21", "2026-12-23", "VALIDEE"), // 3 j
      absence("CP", "2026-12-31", "2027-01-04", "EN_ATTENTE"), // 1 j en décembre, 1 j en janvier (le 1er est férié, puis week-end)
      absence("RTT", "2026-12-28", "2026-12-28", "VALIDEE"),
      absence("CP", "2026-12-07", "2026-12-07", "REFUSEE"),
    ];
    const l = suiviMensuel(temps(), absences, "cp", { annee: 2026, mois: 12 });
    expect(ligne(l, 2026, 12)).toMatchObject({ pris: 3, enAttente: 1 });
    expect(ligne(l, 2027, 1)).toMatchObject({ pris: 0, enAttente: 1 });
    expect(
      ligne(suiviMensuel(temps(), absences, "rtt", { annee: 2026, mois: 12 }), 2026, 12).pris,
    ).toBe(1);
  });

  it("CET : pas d'acquisition mensuelle, seulement les prises", () => {
    const l = suiviMensuel(
      temps(),
      [absence("CONGE_CET", "2026-03-02", "2026-03-03", "VALIDEE")],
      "cet",
      { annee: 2026, mois: 3 },
    );
    expect(ligne(l, 2026, 3)).toMatchObject({ acquisDuMois: null, aAcquerir: null, pris: 2 });
  });
});

describe("motifs de refus prédéfinis", () => {
  it("propose des réponses toutes faites et « Autre » en dernier", () => {
    expect(MOTIFS_REFUS.length).toBeGreaterThanOrEqual(5);
    expect(MOTIFS_REFUS.at(-1)?.code).toBe(AUTRE_MOTIF);
  });

  it("garde le libellé choisi, avec une précision facultative", () => {
    expect(texteMotifRefus("FORTE_ACTIVITE", "")).toEqual({
      ok: true,
      motif: "Période de forte activité",
    });
    expect(texteMotifRefus("FORTE_ACTIVITE", " inventaire annuel ")).toEqual({
      ok: true,
      motif: "Période de forte activité : inventaire annuel",
    });
  });

  it("« Autre » exige un texte écrit, et un motif doit être choisi", () => {
    expect(texteMotifRefus(AUTRE_MOTIF, "  ").ok).toBe(false);
    expect(texteMotifRefus(AUTRE_MOTIF, "Formation obligatoire ce jour-là")).toEqual({
      ok: true,
      motif: "Formation obligatoire ce jour-là",
    });
    expect(texteMotifRefus("", "texte").ok).toBe(false);
  });
});
`````

## `src/lib/absences/suivi-mensuel.ts`

`````ts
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
`````

## `src/lib/absences/types-absence.test.ts`

`````ts
import { describe, expect, it } from "vitest";
import { nomFerie } from "./calendrier";
import { carteDesAbsences, joursDuMois, joursValides, moisDeLAnnee } from "./calendrier-annuel";
import {
  creerBrouillon,
  annulerParDemandeur,
  envoyer,
  saisirPourUnCollaborateur,
  VALIDATION_AUTOMATIQUE,
  proposerComplement,
  soldeConcerne,
  type Absence,
} from "./demandes";
import {
  CATALOGUE_ABSENCES,
  contraste,
  couleurTexte,
  estAbsence,
  infoAbsence,
  typesParCategorie,
} from "./types-absence";

describe("catalogue des types d'absence", () => {
  it("contient les 5 types exigés par le cahier des charges", () => {
    const codes = CATALOGUE_ABSENCES.map((t) => t.code);
    expect(codes).toEqual(
      expect.arrayContaining(["CP", "RTT", "MALADIE", "ABSENCE_NON_REMUNEREE", "AUTRE"]),
    );
  });

  it("a des codes, abréviations et couleurs uniques", () => {
    const uniques = (cle: "code" | "abreviation" | "couleur") =>
      new Set(CATALOGUE_ABSENCES.map((t) => t[cle])).size;
    expect(uniques("code")).toBe(CATALOGUE_ABSENCES.length);
    expect(uniques("abreviation")).toBe(CATALOGUE_ABSENCES.length);
    expect(uniques("couleur")).toBe(CATALOGUE_ABSENCES.length);
  });

  it("cite une source officielle pour chaque type", () => {
    CATALOGUE_ABSENCES.forEach((t) => {
      expect(t.source).toMatch(/^https:\/\/www\.(service-public\.gouv\.fr|legifrance\.gouv\.fr)\//);
    });
  });

  it("reprend les durées minimales de l'article L3142-4 en jours ouvrables", () => {
    const duree = (code: string) => infoAbsence(code).dureeLegale;
    expect(duree("MARIAGE_PACS")).toMatchObject({ valeur: 4, unite: "jours ouvrables" });
    expect(duree("MARIAGE_ENFANT")).toMatchObject({ valeur: 1, unite: "jours ouvrables" });
    expect(duree("NAISSANCE")).toMatchObject({ valeur: 3, unite: "jours ouvrables" });
    expect(duree("DECES_ENFANT")).toMatchObject({ valeur: 12, unite: "jours ouvrables" });
    expect(duree("DECES_FAMILLE")).toMatchObject({ valeur: 3, unite: "jours ouvrables" });
    expect(duree("ANNONCE_PATHOLOGIE_ENFANT")).toMatchObject({
      valeur: 10,
      unite: "jours ouvrables",
    });
  });

  it("garde un texte lisible (contraste au moins 4,5) sur chaque couleur", () => {
    CATALOGUE_ABSENCES.forEach((t) => {
      expect(contraste(t.couleur, couleurTexte(t.couleur)), t.code).toBeGreaterThanOrEqual(4.5);
    });
  });

  it("ne déduit un solde que pour les CP, les RTT et le CET", () => {
    const avecSolde = CATALOGUE_ABSENCES.filter((t) => soldeConcerne(t.code) !== null).map(
      (t) => t.code,
    );
    expect(avecSolde).toEqual(["CP", "RTT", "CONGE_CET"]);
  });

  it("range chaque type dans une catégorie", () => {
    const total = typesParCategorie().reduce((n, g) => n + g.types.length, 0);
    expect(total).toBe(CATALOGUE_ABSENCES.length);
  });

  it("accepte un type du catalogue dans une demande", () => {
    const r = creerBrouillon({
      id: "A1",
      idCollaborateur: "1052",
      type: "MARIAGE_PACS",
      dateDebut: "2027-06-14",
      momentDebut: "MATIN",
      dateFin: "2027-06-17",
      momentFin: "SOIR",
      commentaire: "",
    });
    expect(r.ok && r.valeur.duree).toBe(4);
  });
});

describe("calendrier annuel", () => {
  it("contient tous les jours calendaires de l'année, mois par mois", () => {
    const mois = moisDeLAnnee(2027);
    const jours = mois.flatMap((m) => m.cases.filter((c): c is string => c !== null));
    expect(mois).toHaveLength(12);
    expect(jours).toHaveLength(365);
    expect(moisDeLAnnee(2028).flatMap((m) => m.cases.filter(Boolean))).toHaveLength(366);
    expect(jours[0]).toBe("2027-01-01");
    expect(jours.at(-1)).toBe("2027-12-31");
  });

  it("donne tous les jours d'un mois, y compris février bissextile", () => {
    expect(joursDuMois(2027, 1)).toHaveLength(31);
    expect(joursDuMois(2028, 2)).toHaveLength(29);
    expect(joursDuMois(2027, 2).at(-1)).toBe("2027-02-28");
  });

  it("aligne chaque mois sur le lundi (le 1er janvier 2027 est un vendredi)", () => {
    const janvier = moisDeLAnnee(2027)[0]!;
    expect(janvier.cases.slice(0, 5)).toEqual([null, null, null, null, "2027-01-01"]);
    expect(janvier.cases.length % 7).toBe(0);
  });

  it("donne le nom des jours fériés", () => {
    expect(nomFerie("2027-03-29")).toBe("Lundi de Pâques");
    expect(nomFerie("2027-07-14")).toBe("Fête nationale");
    expect(nomFerie("2027-07-15")).toBeNull();
  });

  const absence = (
    id: string,
    statut: Absence["statut"],
    debut: string,
    fin: string,
    surcharges: Partial<Absence> = {},
  ): Absence => ({
    id,
    idCollaborateur: "1052",
    type: "CP",
    dateDebut: debut,
    momentDebut: "MATIN",
    dateFin: fin,
    momentFin: "SOIR",
    commentaire: "",
    statut,
    duree: 0,
    motif: null,
    decidePar: null,
    decideLe: null,
    ...surcharges,
  });

  it("place chaque absence sur ses demi-journées", () => {
    const carte = carteDesAbsences(
      [absence("A", "VALIDEE", "2027-01-18", "2027-01-19", { momentDebut: "APRES_MIDI" })],
      2027,
    );
    expect(carte.get("2027-01-18")).toEqual({ apresMidi: expect.objectContaining({ id: "A" }) });
    expect(carte.get("2027-01-19")?.matin?.id).toBe("A");
    expect(carte.get("2027-01-20")).toBeUndefined();
  });

  it("n'affiche pas les absences refusées ou annulées, et privilégie la validée", () => {
    const carte = carteDesAbsences(
      [
        absence("R", "REFUSEE", "2027-02-01", "2027-02-01"),
        absence("B", "BROUILLON", "2027-02-02", "2027-02-02"),
        absence("V", "VALIDEE", "2027-02-02", "2027-02-02", { type: "RTT" }),
      ],
      2027,
    );
    expect(carte.has("2027-02-01")).toBe(false);
    expect(carte.get("2027-02-02")?.matin?.id).toBe("V");
  });

  it("limite une absence à cheval sur deux années à l'année affichée", () => {
    const carte = carteDesAbsences([absence("A", "VALIDEE", "2026-12-28", "2027-01-05")], 2027);
    expect([...carte.keys()][0]).toBe("2027-01-01");
    expect(carte.has("2026-12-31")).toBe(false);
  });
});

describe("télétravail : un jour travaillé, pas une absence", () => {
  const saisie = (type: string, debut: string, fin: string, id = type) => {
    const r = creerBrouillon({
      id,
      idCollaborateur: "1052",
      type: type as Absence["type"],
      dateDebut: debut,
      momentDebut: "MATIN",
      dateFin: fin,
      momentFin: "SOIR",
      commentaire: "",
    });
    if (!r.ok) throw new Error(r.erreur);
    return r.valeur;
  };

  it("est le seul type du catalogue qui n'est pas une absence", () => {
    expect(CATALOGUE_ABSENCES.filter((t) => !estAbsence(t.code)).map((t) => t.code)).toEqual([
      "TELETRAVAIL",
    ]);
    expect(infoAbsence("TELETRAVAIL").remuneration).toBe("TRAVAIL");
  });

  it("n'est déduit d'aucun solde et ne déclenche aucun complément", () => {
    expect(soldeConcerne("TELETRAVAIL")).toBeNull();
    const r = envoyer(saisie("TELETRAVAIL", "2027-01-18", "2027-01-19"), {
      soldes: { soldeCp: 0, soldeRtt: 0 },
      autresAbsences: [],
    });
    expect(r.ok && r.valeur).toMatchObject({ statut: "VALIDEE", duree: 2 });
    expect(
      proposerComplement(
        saisie("TELETRAVAIL", "2027-01-18", "2027-01-19"),
        { soldeCp: 0, soldeRtt: 0 },
        [],
      ),
    ).toBeNull();
  });

  it("est validé automatiquement à l'envoi, sans passer par le manager (décision D17)", () => {
    const r = envoyer(saisie("TELETRAVAIL", "2027-01-18", "2027-01-19"), {
      soldes: { soldeCp: 0, soldeRtt: 0 },
      autresAbsences: [],
      le: "2027-01-10T09:00:00Z",
    });
    expect(r.ok && r.valeur).toMatchObject({
      statut: "VALIDEE",
      decidePar: VALIDATION_AUTOMATIQUE,
      decideLe: "2027-01-10T09:00:00Z",
    });
    // Il n'apparaît donc jamais dans les demandes à valider. Un CP, lui, reste en attente.
    const cp = envoyer(saisie("CP", "2027-01-25", "2027-01-25"), {
      soldes: { soldeCp: 5, soldeRtt: 0 },
      autresAbsences: [],
    });
    expect(cp.ok && cp.valeur.statut).toBe("EN_ATTENTE");
  });

  it("peut être annulé par son auteur tant qu'il n'a pas commencé", () => {
    const r = envoyer(saisie("TELETRAVAIL", "2027-01-18", "2027-01-19"), {
      soldes: { soldeCp: 0, soldeRtt: 0 },
      autresAbsences: [],
    });
    if (!r.ok) throw new Error(r.erreur);
    expect(annulerParDemandeur(r.valeur, "2027-01-18")).toMatchObject({
      ok: true,
      valeur: { statut: "ANNULEE" },
    });
    expect(annulerParDemandeur(r.valeur, "2027-01-19").ok).toBe(false);
    // Une absence validée par le manager ne s'annule pas ainsi.
    expect(
      annulerParDemandeur(
        { ...saisie("CP", "2027-01-25", "2027-01-25"), statut: "VALIDEE" },
        "2027-01-01",
      ).ok,
    ).toBe(false);
  });

  it("saisi par un RH pour quelqu'un, il est validé sans toucher aux soldes", () => {
    const soldes = { soldeCp: 4, soldeRtt: 1 };
    const r = saisirPourUnCollaborateur(saisie("TELETRAVAIL", "2027-01-18", "2027-01-18"), {
      soldes,
      autresAbsences: [],
      par: "1091",
      le: "2027-01-10T09:00:00Z",
    });
    expect(r.ok && r.valeur.absence).toMatchObject({ statut: "VALIDEE", decidePar: "1091" });
    expect(r.ok && r.valeur.soldes).toEqual(soldes);
  });

  it("ne peut pas tomber sur une demi-journée déjà posée en absence", () => {
    const cp = { ...saisie("CP", "2027-01-18", "2027-01-20"), statut: "EN_ATTENTE" as const };
    const r = envoyer(saisie("TELETRAVAIL", "2027-01-20", "2027-01-20"), {
      soldes: { soldeCp: 10, soldeRtt: 0 },
      autresAbsences: [cp],
    });
    expect(r.ok).toBe(false);
  });

  it("est compté à part : jamais dans le total des absences", () => {
    const valide = (a: Absence): Absence => ({ ...a, statut: "VALIDEE" });
    const total = joursValides(
      [
        valide(saisie("CP", "2027-01-18", "2027-01-20")),
        valide(saisie("TELETRAVAIL", "2027-01-21", "2027-01-22")),
      ],
      "2027-01-01",
      "2027-01-31",
    );
    expect(total).toEqual({ absence: 3, teletravail: 2 });
  });
});
`````

## `src/lib/absences/types-absence.ts`

`````ts
// Catalogue des types d'absence du salarié du secteur privé (droit français), avec leur couleur.
// Sources : fiches service-public.gouv.fr et Code du travail (Légifrance), consultées le 02/12/2026.
// Les durées sont des MINIMUMS légaux ou des maximums indicatifs : la convention collective
// ou un accord d'entreprise peut prévoir mieux. Ce catalogue informe ; il ne remplace pas la fiche officielle.
//
// Les 5 types exigés par le cahier des charges (CP, RTT, Maladie, Absence non rémunérée, Autre)
// gardent leurs codes : CP, RTT, MALADIE, ABSENCE_NON_REMUNEREE, AUTRE.

export type CategorieAbsence =
  | "TRAVAIL"
  | "CONGES_REPOS"
  | "SANTE"
  | "PARENTALITE"
  | "EVENEMENTS_FAMILIAUX"
  | "AIDANTS"
  | "PERSONNEL_AUTRES";

export const LIBELLES_CATEGORIE: Record<CategorieAbsence, string> = {
  TRAVAIL: "Jours travaillés (pas des absences)",
  CONGES_REPOS: "Congés et repos",
  SANTE: "Maladie et accident",
  PARENTALITE: "Naissance, adoption et parentalité",
  EVENEMENTS_FAMILIAUX: "Événements familiaux",
  AIDANTS: "Aide à un proche",
  PERSONNEL_AUTRES: "Motif personnel et autres",
};

/** Qui paie pendant l'absence (indication générale, hors convention plus favorable). */
export type Remuneration =
  "TRAVAIL" | "MAINTENUE" | "IJ_SECURITE_SOCIALE" | "ALLOCATION" | "NON_REMUNEREE";

export const LIBELLES_REMUNERATION: Record<Remuneration, string> = {
  TRAVAIL: "Jour travaillé : salaire normal, ce n'est pas une absence",
  MAINTENUE: "Salaire maintenu par l'employeur",
  IJ_SECURITE_SOCIALE:
    "Salaire suspendu : indemnités journalières de la Sécurité sociale (complément employeur possible)",
  ALLOCATION: "Non rémunéré par l'employeur : allocation possible (CAF, MSA ou CPAM)",
  NON_REMUNEREE: "Non rémunéré",
};

export interface DureeLegale {
  valeur: number;
  unite:
    "jours ouvrables" | "jours ouvrés" | "jours calendaires" | "semaines" | "mois" | "jours par an";
  precision?: string;
}

export interface TypeAbsenceInfo {
  code: string;
  libelle: string;
  abreviation: string; // affichée dans les cases du calendrier
  categorie: CategorieAbsence;
  couleur: string; // couleur de fond (#RRGGBB)
  remuneration: Remuneration;
  dureeLegale?: DureeLegale;
  justificatif?: string;
  /** false : jour travaillé (télétravail), affiché mais jamais compté comme une absence ni déduit d'un solde. */
  absence?: false;
  /** Si présent : l'employeur ne peut pas refuser cette absence (il en prend acte), pour cette raison. */
  nonRefusable?: string;
  reference: string; // article ou texte de référence
  source: string; // page officielle
}

const SP = "https://www.service-public.gouv.fr/particuliers/vosdroits/";
const L3142_4 = "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000054251220";

export const CATALOGUE_ABSENCES = [
  // ---------- Jours travaillés (pas des absences) ----------
  {
    code: "TELETRAVAIL",
    libelle: "Télétravail",
    abreviation: "TT",
    categorie: "TRAVAIL",
    couleur: "#00695C",
    remuneration: "TRAVAIL",
    absence: false,
    justificatif: "Accord de l'employeur, selon l'accord collectif ou la charte de télétravail",
    reference:
      "C. trav., art. L1222-9 à L1222-11 (refus motivé si le poste est éligible selon l'accord ou la charte)",
    source:
      "https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006072050/LEGISCTA000025558058/",
  },
  // ---------- Congés et repos ----------
  {
    code: "CP",
    libelle: "Congés payés",
    abreviation: "CP",
    categorie: "CONGES_REPOS",
    couleur: "#2E7D32",
    remuneration: "MAINTENUE",
    reference: "C. trav., art. L3141-1 et suivants (2,5 jours ouvrables acquis par mois)",
    source: `${SP}F2258`,
  },
  {
    code: "RTT",
    libelle: "RTT (réduction du temps de travail)",
    abreviation: "RTT",
    categorie: "CONGES_REPOS",
    couleur: "#00838F",
    remuneration: "MAINTENUE",
    reference: "Convention ou accord collectif (pas de durée fixée par la loi)",
    source: `${SP}F34151`,
  },
  {
    code: "CONGE_CET",
    libelle: "Congé pris sur le compte épargne-temps (CET)",
    abreviation: "CET",
    categorie: "CONGES_REPOS",
    couleur: "#0D47A1",
    remuneration: "MAINTENUE",
    justificatif: "Accord de l'employeur, selon l'accord d'entreprise qui a créé le CET",
    reference: "C. trav., art. L3151-1 et suivants (CET facultatif, créé par accord collectif)",
    source: `${SP}F1907`,
  },
  // ---------- Maladie et accident ----------
  {
    code: "MALADIE",
    libelle: "Arrêt maladie",
    abreviation: "MAL",
    categorie: "SANTE",
    couleur: "#C62828",
    remuneration: "IJ_SECURITE_SOCIALE",
    justificatif: "Arrêt de travail (certificat médical) à adresser à l'employeur",
    nonRefusable: "Arrêt prescrit par un médecin : l'employeur ne peut pas le refuser.",
    reference: "Code de la sécurité sociale ; C. trav., art. L1226-1 (complément employeur)",
    source: `${SP}F303`,
  },
  {
    code: "ACCIDENT_TRAVAIL",
    libelle: "Accident du travail",
    abreviation: "AT",
    categorie: "SANTE",
    couleur: "#AD1457",
    remuneration: "IJ_SECURITE_SOCIALE",
    justificatif: "Certificat médical ; déclaration d'accident par l'employeur",
    nonRefusable: "Arrêt prescrit par un médecin : l'employeur ne peut pas le refuser.",
    reference: "Code de la sécurité sociale, art. L411-1",
    source: `${SP}F171`,
  },
  {
    code: "MALADIE_PROFESSIONNELLE",
    libelle: "Maladie professionnelle",
    abreviation: "MP",
    categorie: "SANTE",
    couleur: "#6A1B9A",
    remuneration: "IJ_SECURITE_SOCIALE",
    justificatif: "Certificat médical",
    nonRefusable: "Arrêt prescrit par un médecin : l'employeur ne peut pas le refuser.",
    reference: "Code de la sécurité sociale, art. L461-1",
    source: `${SP}F176`,
  },
  // ---------- Naissance, adoption et parentalité ----------
  {
    code: "MATERNITE",
    libelle: "Congé de maternité",
    abreviation: "MAT",
    categorie: "PARENTALITE",
    couleur: "#D81B60",
    remuneration: "IJ_SECURITE_SOCIALE",
    dureeLegale: {
      valeur: 16,
      unite: "semaines",
      precision:
        "1er ou 2e enfant (6 avant, 10 après) ; davantage à partir du 3e enfant ou pour des naissances multiples",
    },
    justificatif: "Certificat médical",
    nonRefusable: "Congé protégé par la loi : l'employeur ne peut pas le refuser.",
    reference: "C. trav., art. L1225-17",
    source: `${SP}F2265`,
  },
  {
    code: "NAISSANCE",
    libelle: "Congé de naissance ou d'arrivée d'un enfant adopté",
    abreviation: "NAI",
    categorie: "PARENTALITE",
    couleur: "#3949AB",
    remuneration: "MAINTENUE",
    dureeLegale: { valeur: 3, unite: "jours ouvrables" },
    justificatif: "Acte de naissance ou attestation d'arrivée de l'enfant",
    nonRefusable:
      "Congé obligatoire (C. trav., art. L3142-1) : l'employeur ne peut pas le refuser.",
    reference: "C. trav., art. L3142-1 et L3142-4",
    source: `${SP}F2266`,
  },
  {
    code: "PATERNITE",
    libelle: "Congé de paternité et d'accueil de l'enfant",
    abreviation: "PAT",
    categorie: "PARENTALITE",
    couleur: "#1E88E5",
    remuneration: "IJ_SECURITE_SOCIALE",
    dureeLegale: {
      valeur: 25,
      unite: "jours calendaires",
      precision: "32 en cas de naissances multiples ; prévenir l'employeur 1 mois avant",
    },
    reference: "C. trav., art. L1225-35",
    source: `${SP}F3156`,
  },
  {
    code: "ADOPTION",
    libelle: "Congé d'adoption",
    abreviation: "ADO",
    categorie: "PARENTALITE",
    couleur: "#8E24AA",
    remuneration: "IJ_SECURITE_SOCIALE",
    dureeLegale: {
      valeur: 16,
      unite: "semaines",
      precision: "pour 1 enfant, si 0 ou 1 enfant déjà à charge",
    },
    reference: "C. trav., art. L1225-37",
    source: `${SP}F2268`,
  },
  {
    code: "CONGE_SUPPLEMENTAIRE_NAISSANCE",
    libelle: "Congé supplémentaire de naissance",
    abreviation: "CSN",
    categorie: "PARENTALITE",
    couleur: "#9575CD",
    remuneration: "ALLOCATION",
    dureeLegale: {
      valeur: 2,
      unite: "mois",
      precision: "1 ou 2 mois par parent, dans les 9 mois suivant la naissance",
    },
    nonRefusable:
      "L'employeur ne peut pas refuser ce congé si le délai de prévenance est respecté.",
    reference: "C. trav., art. L1225-46-2 et suivants",
    source: `${SP}F39685`,
  },
  {
    code: "CONGE_PARENTAL",
    libelle: "Congé parental d'éducation",
    abreviation: "CPE",
    categorie: "PARENTALITE",
    couleur: "#5E35B1",
    remuneration: "ALLOCATION",
    reference: "C. trav., art. L1225-47",
    source: `${SP}F2280`,
  },
  {
    code: "ENFANT_MALADE",
    libelle: "Congé pour enfant malade",
    abreviation: "ENF",
    categorie: "PARENTALITE",
    couleur: "#EF6C00",
    remuneration: "NON_REMUNEREE",
    dureeLegale: {
      valeur: 3,
      unite: "jours par an",
      precision: "5 si l'enfant a moins d'1 an ou si 3 enfants ou plus de moins de 16 ans",
    },
    justificatif: "Certificat médical",
    nonRefusable:
      "L'employeur ne peut ni refuser ni reporter ce congé, dans la limite des jours prévus.",
    reference: "C. trav., art. L1225-61",
    source: `${SP}F151`,
  },
  {
    code: "PRESENCE_PARENTALE",
    libelle: "Congé de présence parentale",
    abreviation: "PRP",
    categorie: "PARENTALITE",
    couleur: "#BA68C8",
    remuneration: "ALLOCATION",
    dureeLegale: {
      valeur: 310,
      unite: "jours ouvrés",
      precision: "par enfant et par pathologie, sur 3 ans maximum",
    },
    justificatif: "Certificat médical",
    nonRefusable: "L'employeur ne peut pas refuser ce congé.",
    reference: "C. trav., art. L1225-62",
    source: `${SP}F1631`,
  },
  // ---------- Événements familiaux (C. trav., art. L3142-4 : durées minimales en jours ouvrables) ----------
  {
    code: "MARIAGE_PACS",
    libelle: "Mariage ou Pacs du salarié",
    abreviation: "MAR",
    categorie: "EVENEMENTS_FAMILIAUX",
    couleur: "#F9A825",
    remuneration: "MAINTENUE",
    dureeLegale: { valeur: 4, unite: "jours ouvrables" },
    justificatif: "Acte de mariage ou attestation de Pacs",
    nonRefusable:
      "Droit du salarié sur justification (C. trav., art. L3142-1) : l'employeur ne peut pas le refuser.",
    reference: "C. trav., art. L3142-4",
    source: `${SP}F34154`,
  },
  {
    code: "MARIAGE_ENFANT",
    libelle: "Mariage d'un enfant",
    abreviation: "MEN",
    categorie: "EVENEMENTS_FAMILIAUX",
    couleur: "#FFD54F",
    remuneration: "MAINTENUE",
    dureeLegale: { valeur: 1, unite: "jours ouvrables" },
    justificatif: "Acte de mariage",
    nonRefusable:
      "Droit du salarié sur justification (C. trav., art. L3142-1) : l'employeur ne peut pas le refuser.",
    reference: "C. trav., art. L3142-4",
    source: `${SP}F35134`,
  },
  {
    code: "DECES_ENFANT",
    libelle: "Décès d'un enfant",
    abreviation: "DEN",
    categorie: "EVENEMENTS_FAMILIAUX",
    couleur: "#37474F",
    remuneration: "MAINTENUE",
    dureeLegale: {
      valeur: 12,
      unite: "jours ouvrables",
      precision:
        "14 si l'enfant avait moins de 25 ans, s'il était lui-même parent ou en cas de décès d'une personne de moins de 25 ans à charge",
    },
    justificatif: "Acte de décès",
    nonRefusable:
      "Droit du salarié sur justification (C. trav., art. L3142-1) : l'employeur ne peut pas le refuser.",
    reference: "C. trav., art. L3142-4",
    source: L3142_4,
  },
  {
    code: "CONGE_DEUIL",
    libelle: "Congé de deuil (enfant de moins de 25 ans)",
    abreviation: "DEU",
    categorie: "EVENEMENTS_FAMILIAUX",
    couleur: "#263238",
    remuneration: "MAINTENUE",
    dureeLegale: {
      valeur: 8,
      unite: "jours ouvrables",
      precision:
        "en plus du congé pour décès ; fractionnable, dans l'année du décès, prévenir 24 h avant",
    },
    justificatif: "Acte de décès",
    nonRefusable:
      "Droit du salarié sur justification (C. trav., art. L3142-1) : l'employeur ne peut pas le refuser.",
    reference: "C. trav., art. L3142-1-1 (le texte ne précise pas l'unité des jours)",
    source: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000041976515",
  },
  {
    code: "DECES_FAMILLE",
    libelle: "Décès du conjoint, d'un parent, d'un beau-parent, d'un frère ou d'une sœur",
    abreviation: "DEC",
    categorie: "EVENEMENTS_FAMILIAUX",
    couleur: "#546E7A",
    remuneration: "MAINTENUE",
    dureeLegale: { valeur: 3, unite: "jours ouvrables" },
    justificatif: "Acte de décès",
    nonRefusable:
      "Droit du salarié sur justification (C. trav., art. L3142-1) : l'employeur ne peut pas le refuser.",
    reference: "C. trav., art. L3142-4",
    source: `${SP}F2278`,
  },
  {
    code: "ANNONCE_PATHOLOGIE_ENFANT",
    libelle: "Annonce d'un handicap, d'une pathologie chronique ou d'un cancer chez un enfant",
    abreviation: "HAN",
    categorie: "EVENEMENTS_FAMILIAUX",
    couleur: "#FF8A65",
    remuneration: "MAINTENUE",
    dureeLegale: { valeur: 10, unite: "jours ouvrables" },
    justificatif: "Justificatif médical",
    nonRefusable:
      "Droit du salarié sur justification (C. trav., art. L3142-1) : l'employeur ne peut pas le refuser.",
    reference: "C. trav., art. L3142-4",
    source: L3142_4,
  },
  // ---------- Aide à un proche ----------
  {
    code: "PROCHE_AIDANT",
    libelle: "Congé de proche aidant",
    abreviation: "AID",
    categorie: "AIDANTS",
    couleur: "#0277BD",
    remuneration: "ALLOCATION",
    dureeLegale: {
      valeur: 3,
      unite: "mois",
      precision: "renouvelable, dans la limite d'un an sur toute la carrière",
    },
    reference: "C. trav., art. L3142-16 et suivants",
    source: `${SP}F16920`,
  },
  {
    code: "SOLIDARITE_FAMILIALE",
    libelle: "Congé de solidarité familiale (proche en fin de vie)",
    abreviation: "SOL",
    categorie: "AIDANTS",
    couleur: "#4FC3F7",
    remuneration: "ALLOCATION",
    reference: "C. trav., art. L3142-6 et suivants",
    source: `${SP}F1767`,
  },
  // ---------- Motif personnel et autres ----------
  {
    code: "ABSENCE_NON_REMUNEREE",
    libelle: "Absence non rémunérée (congé sans solde)",
    abreviation: "ANR",
    categorie: "PERSONNEL_AUTRES",
    couleur: "#6D4C41",
    remuneration: "NON_REMUNEREE",
    justificatif: "Accord de l'employeur (il peut refuser)",
    reference: "Pas prévu par la loi : durée convenue avec l'employeur",
    source: `${SP}F10431`,
  },
  {
    code: "SABBATIQUE",
    libelle: "Congé sabbatique",
    abreviation: "SAB",
    categorie: "PERSONNEL_AUTRES",
    couleur: "#A1887F",
    remuneration: "NON_REMUNEREE",
    justificatif: "36 mois d'ancienneté au moins",
    reference: "C. trav., art. L3142-28 et suivants",
    source: `${SP}F2381`,
  },
  {
    code: "FORMATION",
    libelle: "Formation (temps de travail)",
    abreviation: "FOR",
    categorie: "PERSONNEL_AUTRES",
    couleur: "#827717",
    remuneration: "MAINTENUE",
    reference: "Plan de développement des compétences",
    source: `${SP}F10030`,
  },
  {
    code: "AUTRE",
    libelle: "Autre absence (à préciser en commentaire)",
    abreviation: "AUT",
    categorie: "PERSONNEL_AUTRES",
    couleur: "#9E9E9E",
    remuneration: "NON_REMUNEREE",
    reference: "Selon le motif",
    source: "https://www.service-public.gouv.fr/particuliers/vosdroits/N510",
  },
] as const satisfies readonly TypeAbsenceInfo[];

export type CodeAbsence = (typeof CATALOGUE_ABSENCES)[number]["code"];

const PAR_CODE = new Map<string, TypeAbsenceInfo>(CATALOGUE_ABSENCES.map((t) => [t.code, t]));

export function infoAbsence(code: string): TypeAbsenceInfo {
  const info = PAR_CODE.get(code);
  if (!info) throw new Error(`Type d'absence inconnu : ${code}`);
  return info;
}

/** Le type est-il une absence ? (Le télétravail est un jour travaillé : non.) */
export function estAbsence(code: string) {
  return infoAbsence(code).absence !== false;
}

/** Types regroupés par catégorie, dans l'ordre du catalogue (pour les listes et la légende). */
export function typesParCategorie() {
  const groupes = new Map<CategorieAbsence, TypeAbsenceInfo[]>();
  CATALOGUE_ABSENCES.forEach((t) =>
    groupes.set(t.categorie, [...(groupes.get(t.categorie) ?? []), t]),
  );
  return [...groupes.entries()].map(([categorie, types]) => ({
    categorie,
    libelle: LIBELLES_CATEGORIE[categorie],
    types,
  }));
}

/* ---------- Contraste des couleurs (accessibilité) ---------- */

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contraste(hexA: string, hexB: string) {
  const [a, b] = [luminance(hexA), luminance(hexB)].sort((x, y) => y - x);
  return (a! + 0.05) / (b! + 0.05);
}

/** Couleur du texte (noir ou blanc) la plus lisible sur la couleur de fond. */
export function couleurTexte(fond: string) {
  return contraste(fond, "#FFFFFF") >= contraste(fond, "#1A1A1A") ? "#FFFFFF" : "#1A1A1A";
}
`````

## `src/lib/collaborateurs/historique-imports.test.ts`

`````ts
import { describe, expect, it } from "vitest";
import {
  ajouterImport,
  effetSuppression,
  supprimerDernierImport,
  TAILLE_MAX_HISTORIQUE,
  type ImportEnregistre,
} from "./historique-imports";
import type { Collaborateur } from "./types";

const personne = (id: string) => ({ id, nom: `NOM${id}` }) as Collaborateur;
const entree = (id: string, avant: Collaborateur[]): ImportEnregistre => ({
  id,
  date: "2026-12-02T10:00:00Z",
  fichier: `${id}.csv`,
  importes: 0,
  rejetes: 0,
  corrigees: 0,
  avant,
});

describe("historique des imports", () => {
  const vide: Collaborateur[] = [];
  const premierImport = [personne("1"), personne("2")];
  const secondImport = [personne("1"), personne("3")];
  const historique = ajouterImport(
    ajouterImport([], entree("I1", vide)),
    entree("I2", premierImport),
  );

  it("garde le plus récent en premier", () => {
    expect(historique.map((h) => h.id)).toEqual(["I2", "I1"]);
  });

  it("supprimer le dernier import rétablit la liste d'avant", () => {
    const r = supprimerDernierImport(historique)!;
    expect(r.supprime.id).toBe("I2");
    expect(r.collaborateurs.map((c) => c.id)).toEqual(["1", "2"]);
    expect(r.historique.map((h) => h.id)).toEqual(["I1"]);
  });

  it("permet de remonter jusqu'à une liste vide", () => {
    const r1 = supprimerDernierImport(historique)!;
    const r2 = supprimerDernierImport(r1.historique)!;
    expect(r2.collaborateurs).toEqual([]);
    expect(supprimerDernierImport(r2.historique)).toBeNull();
  });

  it("annonce qui disparaîtra et qui reviendra", () => {
    const effet = effetSuppression(historique[0]!, secondImport);
    expect(effet.retires.map((c) => c.id)).toEqual(["3"]);
    expect(effet.retablis).toBe(1); // la personne 2
    expect(effet.total).toBe(2);
  });

  it("ne garde que les derniers imports", () => {
    let h: ImportEnregistre[] = [];
    for (let i = 0; i < TAILLE_MAX_HISTORIQUE + 3; i++) h = ajouterImport(h, entree(`I${i}`, vide));
    expect(h).toHaveLength(TAILLE_MAX_HISTORIQUE);
    expect(h[0]?.id).toBe(`I${TAILLE_MAX_HISTORIQUE + 2}`);
  });
});
`````

## `src/lib/collaborateurs/historique-imports.ts`

`````ts
// Historique des imports CSV, pour pouvoir supprimer facilement un import.
// Chaque import garde la liste des collaborateurs d'AVANT : supprimer le dernier import la rétablit.
// Seul le dernier import peut être supprimé (les suivants dépendent des précédents) ; on peut
// recommencer pour remonter l'historique import par import.
import type { Collaborateur } from "./types";

export interface ImportEnregistre {
  id: string;
  date: string; // date et heure ISO
  fichier: string;
  importes: number;
  rejetes: number;
  corrigees: number; // lignes corrigées à la main avant l'import
  avant: Collaborateur[]; // liste des collaborateurs juste avant cet import
}

export const TAILLE_MAX_HISTORIQUE = 10;

/** Ajoute un import en tête de l'historique (le plus récent d'abord), en gardant les 10 derniers. */
export function ajouterImport(historique: ImportEnregistre[], entree: ImportEnregistre) {
  return [entree, ...historique].slice(0, TAILLE_MAX_HISTORIQUE);
}

/** Supprime le dernier import : renvoie la liste à rétablir et l'historique restant. */
export function supprimerDernierImport(historique: ImportEnregistre[]) {
  const [dernier, ...reste] = historique;
  if (!dernier) return null;
  return { collaborateurs: dernier.avant, historique: reste, supprime: dernier };
}

/** Ce que la suppression du dernier import changerait, pour prévenir avant de confirmer. */
export function effetSuppression(dernier: ImportEnregistre, actuels: Collaborateur[]) {
  const avant = new Set(dernier.avant.map((c) => c.id));
  const apres = new Set(actuels.map((c) => c.id));
  return {
    retires: actuels.filter((c) => !avant.has(c.id)), // personnes qui disparaîtront
    retablis: dernier.avant.filter((c) => !apres.has(c.id)).length, // personnes qui reviendront
    total: dernier.avant.length, // nombre de collaborateurs après suppression
  };
}
`````

## `src/lib/droits.test.ts`

`````ts
import { describe, expect, it } from "vitest";
import {
  creerOrganigramme,
  peutImporter,
  peutSaisirPour,
  peutTraiterDemande,
  peutVoirAbsence,
  peutVoirFiche,
  peutVoirSalaire,
  personnesVisibles,
  type Utilisateur,
} from "./droits";

// Extrait de l'organisation du CSV fourni : 1094 (direction) → 1043 et 1046 (managers) → leurs équipes.
const p = (id: string, idManager: string | null) => ({ id, idManager });
const francois = p("1094", null); // MANAGER sans manager (N+2 de Manon)
const alice = p("1043", "1094"); // MANAGER (N+1 de Manon)
const olivier = p("1046", "1094"); // autre MANAGER
const manon = p("1052", "1043"); // COLLABORATEUR, équipe de 1043
const claire = p("1055", "1043"); // collègue de la même équipe
const pierre = p("1047", "1046"); // équipe d'Olivier
const isabelle = p("1091", null); // RH_ADMIN
const tous = [francois, alice, olivier, manon, claire, pierre, isabelle];
const orga = creerOrganigramme(tous);

const collaboratrice: Utilisateur = { id: "1052", profil: "COLLABORATEUR" };
const manager: Utilisateur = { id: "1043", profil: "MANAGER" };
const autreManager: Utilisateur = { id: "1046", profil: "MANAGER" };
const direction: Utilisateur = { id: "1094", profil: "MANAGER" };
const rh: Utilisateur = { id: "1091", profil: "RH_ADMIN" };

describe("qui voit quelles fiches", () => {
  it("un COLLABORATEUR ne voit que sa fiche", () => {
    expect(personnesVisibles(collaboratrice, tous).map((x) => x.id)).toEqual(["1052"]);
  });

  it("un MANAGER voit sa fiche et son équipe, pas son propre manager", () => {
    expect(personnesVisibles(manager, tous).map((x) => x.id)).toEqual(["1043", "1052", "1055"]);
    expect(peutVoirFiche(manager, francois, orga)).toBe(false);
  });

  it("un MANAGER ne voit jamais l'équipe d'un autre manager", () => {
    expect(peutVoirFiche(manager, pierre, orga)).toBe(false);
    expect(peutVoirFiche(manager, olivier, orga)).toBe(false);
    expect(peutVoirFiche(autreManager, manon, orga)).toBe(false);
  });

  it("un MANAGER voit toute la hiérarchie sous lui (N+1, N+2…)", () => {
    expect(personnesVisibles(direction, tous).map((x) => x.id)).toEqual([
      "1094",
      "1043",
      "1046",
      "1052",
      "1055",
      "1047",
    ]);
  });

  it("le rôle MANAGER est nécessaire pour voir des personnes placées sous soi", () => {
    expect(peutVoirFiche({ id: "1043", profil: "COLLABORATEUR" }, manon, orga)).toBe(false);
  });

  it("un RH_ADMIN voit toute l'entreprise", () => {
    expect(personnesVisibles(rh, tous)).toHaveLength(tous.length);
  });

  it("s'arrête si le fichier contient une boucle de managers", () => {
    const boucle = creerOrganigramme([p("1", "2"), p("2", "1")]);
    expect(peutVoirFiche({ id: "3", profil: "MANAGER" }, p("1", "2"), boucle)).toBe(false);
  });

  it("le salaire n'est visible que par la personne et les RH_ADMIN (décision D4)", () => {
    expect(peutVoirSalaire(collaboratrice, manon)).toBe(true);
    expect(peutVoirSalaire(manager, manon)).toBe(false);
    expect(peutVoirSalaire(direction, manon)).toBe(false);
    expect(peutVoirSalaire(rh, manon)).toBe(true);
  });
});

describe("qui valide et qui saisit pour un autre", () => {
  it("le manager DIRECT valide ; le N+2 voit la demande mais ne la valide pas", () => {
    expect(peutTraiterDemande(manager, manon)).toBe(true);
    expect(peutTraiterDemande(direction, manon)).toBe(false);
    expect(peutTraiterDemande(direction, alice)).toBe(true);
    expect(peutTraiterDemande(autreManager, manon)).toBe(false);
  });

  it("un manager ne traite pas sa propre demande ; un administrateur valide tout, même les siennes (D24)", () => {
    expect(peutTraiterDemande(manager, alice)).toBe(false);
    expect(peutTraiterDemande(rh, isabelle)).toBe(true);
  });

  it("un RH_ADMIN traite les demandes des personnes sans manager", () => {
    expect(peutTraiterDemande(rh, francois)).toBe(true);
    expect(peutTraiterDemande(collaboratrice, manon)).toBe(false);
  });

  it("chacun saisit pour soi ; pour un autre, seul un RH_ADMIN (décision D15)", () => {
    expect(peutSaisirPour(collaboratrice, manon)).toBe(true);
    expect(peutSaisirPour(manager, alice)).toBe(true);
    expect(peutSaisirPour(collaboratrice, claire)).toBe(false);
    // Le manager direct valide les demandes de son équipe, mais ne pose pas d'absence à sa place.
    expect(peutTraiterDemande(manager, manon)).toBe(true);
    expect(peutSaisirPour(manager, manon)).toBe(false);
    expect(peutSaisirPour(direction, manon)).toBe(false);
    expect(peutSaisirPour(rh, pierre)).toBe(true);
    expect(peutSaisirPour(rh, manon)).toBe(true);
    expect(peutTraiterDemande(rh, manon)).toBe(true);
    expect(peutVoirAbsence(rh, manon, "EN_ATTENTE", orga)).toBe(true);
  });

  it("les brouillons restent privés ; le N+2 voit les demandes envoyées", () => {
    expect(peutVoirAbsence(manager, manon, "BROUILLON", orga)).toBe(false);
    expect(peutVoirAbsence(manager, manon, "EN_ATTENTE", orga)).toBe(true);
    expect(peutVoirAbsence(direction, manon, "VALIDEE", orga)).toBe(true);
    expect(peutVoirAbsence(autreManager, manon, "VALIDEE", orga)).toBe(false);
    expect(peutVoirAbsence(collaboratrice, claire, "VALIDEE", orga)).toBe(false);
  });

  it("seul un RH_ADMIN peut importer", () => {
    expect(peutImporter(rh)).toBe(true);
    expect(peutImporter(manager)).toBe(false);
  });
});
`````

## `src/lib/droits.ts`

`````ts
// Qui a le droit de faire quoi (cahier des charges, §5.1, précisé par l'équipe le 02/12/2026).
// Ces règles servent à l'affichage ET doivent être appliquées par le serveur et la base :
// masquer un bouton ne protège rien.
//
// - RH_ADMIN : voit toute l'entreprise (les RH du fichier n'encadrent personne).
// - MANAGER : voit sa fiche et TOUTES les personnes placées sous lui dans l'organigramme
//   (son équipe, l'équipe de ses managers, etc.), jamais l'équipe d'un autre manager.
// - COLLABORATEUR : voit uniquement sa fiche.
// - Valider ou refuser : le manager DIRECT (N+1), son délégataire pendant une délégation (delegations.ts),
//   ou un RH_ADMIN. Le RH_ADMIN, rôle le plus haut, valide TOUT, y compris ses propres demandes
//   (décision D24) ; un manager ne traite jamais sa propre demande.
// - Saisir une absence pour quelqu'un d'autre : UNIQUEMENT un RH_ADMIN (décision D15).
//   Un manager valide les demandes de son équipe mais ne pose pas d'absence à sa place.
import type { Collaborateur, ProfilAcces } from "./collaborateurs/types";

/** La personne connectée : identité et rôle lus par le serveur, jamais fournis par le navigateur. */
export interface Utilisateur {
  id: string;
  profil: ProfilAcces;
}

/** RH_ADMIN (rôle le plus haut, les 3 rôles du CDC) : voit toute l'entreprise et administre les absences. */
export function estAdministrateur(utilisateur: Utilisateur) {
  return utilisateur.profil === "RH_ADMIN";
}

type Personne = Pick<Collaborateur, "id" | "idManager">;

/** Organigramme : pour chaque id_collaborateur, l'id de son manager direct (ou null). */
export type Organigramme = Map<string, string | null>;

export function creerOrganigramme(personnes: Personne[]): Organigramme {
  return new Map(personnes.map((p) => [p.id, p.idManager]));
}

/** Manager direct (N+1) de la personne, avec le rôle MANAGER. */
export function estSonManager(utilisateur: Utilisateur, personne: Personne) {
  return (
    utilisateur.profil === "MANAGER" &&
    personne.idManager === utilisateur.id &&
    personne.id !== utilisateur.id
  );
}

/**
 * La personne est-elle placée sous ce manager, à n'importe quel niveau (N+1, N+2…) ?
 * On remonte la chaîne des managers ; une boucle éventuelle dans le fichier est arrêtée.
 */
export function estSousSaResponsabilite(
  utilisateur: Utilisateur,
  personne: Personne,
  organigramme: Organigramme,
) {
  if (utilisateur.profil !== "MANAGER" || personne.id === utilisateur.id) return false;
  const vus = new Set<string>([personne.id]);
  let chef = personne.idManager;
  while (chef && !vus.has(chef)) {
    if (chef === utilisateur.id) return true;
    vus.add(chef);
    chef = organigramme.get(chef) ?? null;
  }
  return false;
}

/** Fiche et absences : RH_ADMIN tout ; MANAGER sa fiche et sa hiérarchie ; COLLABORATEUR sa fiche. */
export function peutVoirFiche(
  utilisateur: Utilisateur,
  personne: Personne,
  organigramme: Organigramme,
) {
  return (
    estAdministrateur(utilisateur) ||
    utilisateur.id === personne.id ||
    estSousSaResponsabilite(utilisateur, personne, organigramme)
  );
}

/** Décision D4 : le salaire n'est visible que par la personne concernée et les RH_ADMIN. */
export function peutVoirSalaire(utilisateur: Utilisateur, personne: Personne) {
  return estAdministrateur(utilisateur) || utilisateur.id === personne.id;
}

/**
 * Valider, refuser ou annuler une demande validée : le manager DIRECT, ou un administrateur
 * (RH_ADMIN), qui peut tout valider, y compris ses propres demandes (décision D24).
 * Un manager ne traite jamais sa propre demande. Délégations : voir delegations.ts.
 */
export function peutTraiterDemande(utilisateur: Utilisateur, demandeur: Personne) {
  if (estAdministrateur(utilisateur)) return true;
  if (utilisateur.id === demandeur.id) return false;
  return estSonManager(utilisateur, demandeur);
}

/**
 * Saisir une absence : chacun pour lui-même ; pour quelqu'un d'autre, seulement un RH_ADMIN
 * (décision D15), dont la saisie vaut validation. Le manager, lui, valide les demandes.
 */
export function peutSaisirPour(utilisateur: Utilisateur, personne: Personne) {
  return utilisateur.id === personne.id || estAdministrateur(utilisateur);
}

/** Absences : comme la fiche, mais les brouillons restent privés (seul leur auteur et les RH les voient). */
export function peutVoirAbsence(
  utilisateur: Utilisateur,
  demandeur: Personne,
  statut: string,
  organigramme: Organigramme,
) {
  if (utilisateur.id === demandeur.id || estAdministrateur(utilisateur)) return true;
  return estSousSaResponsabilite(utilisateur, demandeur, organigramme) && statut !== "BROUILLON";
}

/** Les personnes que cet utilisateur peut voir, dans l'ordre de la liste fournie. */
export function personnesVisibles<T extends Personne>(
  utilisateur: Utilisateur,
  personnes: T[],
): T[] {
  const organigramme = creerOrganigramme(personnes);
  return personnes.filter((p) => peutVoirFiche(utilisateur, p, organigramme));
}

export function peutImporter(utilisateur: Utilisateur) {
  return estAdministrateur(utilisateur);
}
`````

## `src/routes/absences.tsx`

`````tsx
// GTA — Temps et absences (CDC §5.3 et §5.4) :
// - « Planning » : tous les collaborateurs visibles, un mois, une case par jour ;
// - « Calendrier individuel » : l'année complète d'une personne (clic sur son nom dans le planning).
// Droits (src/lib/droits.ts) : RH_ADMIN voit tout ; MANAGER voit toute sa hiérarchie, jamais l'équipe
// d'un autre ; COLLABORATEUR ne voit que lui. Le manager direct valide les demandes de son équipe ;
// seul un RH_ADMIN peut saisir une absence pour quelqu'un d'autre (D15) :
// sa saisie vaut validation.
//
// TANT QUE LA CONNEXION N'EXISTE PAS (prompts Lovable 2 et 3), cette page fonctionne uniquement
// en mode développement : on y choisit le compte simulé, et les absences sont gardées dans le navigateur.
// Sur l'application publiée, elle affiche un message d'attente : un choix de compte publié permettrait
// à n'importe qui de se faire passer pour un autre.
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CalendarDays,
  ChartColumn,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Info,
  LayoutList,
  Search,
  Settings,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { BilanRh } from "@/components/gta/bilan-rh";
import { JournalCompteurs, ParametresJoursFeries } from "@/components/gta/administration-rh";
import { GestionDelegations } from "@/components/gta/gestion-delegations";
import { HistoriqueAbsences } from "@/components/gta/historique-absences";
import { ClocheNotifications } from "@/components/gta/notifications";
import { VueSemaine } from "@/components/gta/vue-semaine";
import { SuiviCompteurs } from "@/components/gta/suivi-compteurs";
import { AUTRE_MOTIF, MOTIFS_REFUS, texteMotifRefus } from "@/lib/absences/motifs-refus";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/hr/page-header";
import { StatusPill, type PillTone } from "@/components/hr/status-pill";
import { CalendrierAnnuel, GrilleMois, LegendeAbsences } from "@/components/gta/calendrier-annuel";
import { ChoixTypeAbsence, PastilleType } from "@/components/gta/choix-type-absence";
import { PlanningCollaborateurs } from "@/components/gta/planning-collaborateurs";
import { styleStatut } from "@/components/gta/style-statut";
import { useCollaborateurs } from "@/lib/collaborateurs/store";
import { analyserCsv, decoderTexte } from "@/lib/collaborateurs/import-csv";
import type { Collaborateur } from "@/lib/collaborateurs/types";
import {
  ajouterJours,
  aujourdhuiParis,
  definirParametresCalendrier,
  lundiDeLaSemaine,
} from "@/lib/absences/calendrier";
import {
  carteDesAbsences,
  joursValides,
  moisDeLAnnee,
  NOMS_MOIS,
} from "@/lib/absences/calendrier-annuel";
import {
  delegationsActives,
  delegationUtilisee,
  peutTraiterAvecDelegation,
} from "@/lib/absences/delegations";
import { changementsCompteurs, type EntreeJournal } from "@/lib/absences/journal-compteurs";
import { cleNotification, notificationsDe, type Notification } from "@/lib/absences/notifications";
import { retirerSolidariteRtt } from "@/lib/absences/solidarite";
import {
  LIBELLES_STATUT,
  annulerParDemandeur,
  creerBrouillon,
  demandesATraiter,
  envoyer,
  estValideAutomatiquement,
  VALIDATION_AUTOMATIQUE,
  refuser,
  saisirPourUnCollaborateur,
  appliquerComplement,
  envoyerAvecComplement,
  proposerComplement,
  type PropositionComplement,
  soldeConcerne,
  soldeDisponible,
  valider,
  type Absence,
  type Soldes,
  type StatutAbsence,
  type TypeAbsence,
} from "@/lib/absences/demandes";
import {
  dureeAbsence,
  erreurPeriode,
  type MomentDebut,
  type MomentFin,
} from "@/lib/absences/periode";
import { useGtaLocale } from "@/lib/absences/stockage-local";
import {
  PERIODES,
  compteursInitiaux,
  imputer,
  libellesPeriodes,
  soldesTotaux,
  total,
  type Compteur,
  type Compteurs,
  type NomCompteur,
} from "@/lib/absences/compteurs";
import {
  LIBELLES_REMUNERATION,
  couleurTexte,
  estAbsence,
  infoAbsence,
} from "@/lib/absences/types-absence";
import {
  creerOrganigramme,
  estAdministrateur,
  peutSaisirPour,
  peutVoirAbsence,
  personnesVisibles,
  type Utilisateur,
} from "@/lib/droits";
import { libelleService } from "@/lib/config";
import { fmtDate, fmtNombre } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/absences")({
  head: () => ({
    meta: [
      { title: "Temps et absences — RHéunis SIRH" },
      {
        name: "description",
        content: "Planning et calendrier annuel des absences, saisie des demandes.",
      },
    ],
  }),
  component: PageAbsences,
});

/** Tout le module GTA porte sa couleur (#C96740), définie par la classe .module-gta (styles.css). */
function PageAbsences() {
  return (
    <div className="module-gta">
      <ContenuAbsences />
    </div>
  );
}

const MODE_DEMO = import.meta.env.DEV;
const COMPTES_DEMO = ["1052", "1043", "1094", "1046", "1091", "1041"];
const TOUS = "tous";
const TON_STATUT: Record<StatutAbsence, PillTone> = {
  BROUILLON: "neutral",
  EN_ATTENTE: "warning",
  VALIDEE: "success",
  REFUSEE: "danger",
  ANNULEE: "neutral",
};

type Selection = { idPersonne: string; debut: string; fin: string };
type Echelle = "semaine" | "mois" | "annee";
const ECHELLES: { valeur: Echelle; libelle: string }[] = [
  { valeur: "semaine", libelle: "Semaine" },
  { valeur: "mois", libelle: "Mois" },
  { valeur: "annee", libelle: "Année" },
];

/** Compteur utilisé par chaque type d'absence qui consomme des jours. */
const COMPTEUR_DU_TYPE: Partial<Record<TypeAbsence, NomCompteur>> = {
  CP: "cp",
  RTT: "rtt",
  CONGE_CET: "cet",
};

function ContenuAbsences() {
  if (!MODE_DEMO) {
    return (
      <div className="space-y-8">
        <PageHeader eyebrow="GTA" title="Temps et absences" />
        <div className="surface mx-auto max-w-xl p-10 text-center">
          <CalendarDays className="mx-auto size-8 text-primary" />
          <p className="mt-4">
            La saisie des absences sera disponible après la mise en place de la connexion.
          </p>
        </div>
      </div>
    );
  }
  return <EspaceAbsences />;
}

function EspaceAbsences() {
  const { collaborateurs, charge, parId, remplacer } = useCollaborateurs();
  const { donnees, modifier } = useGtaLocale();
  // Jours fériés et journée de solidarité paramétrés par les RH : à appliquer avant tout calcul (D23).
  definirParametresCalendrier(donnees.parametresCalendrier);
  const aujourdhui = aujourdhuiParis();
  const [idConnecte, setIdConnecte] = useState("1043");
  const [vue, setVue] = useState<"planning" | "individuel" | "bilan" | "admin">("planning");
  const [idPersonne, setIdPersonne] = useState<string | null>(null);
  // Calendrier individuel : semaine, mois ou année autour d'une date de référence (D28).
  const [echelle, setEchelle] = useState<Echelle>("annee");
  const [dateRef, setDateRef] = useState(aujourdhui);
  const annee = Number(dateRef.slice(0, 4));
  // Le planning a son propre mois, indépendant de l'année affichée dans le calendrier individuel.
  const [moisPlanning, setMoisPlanning] = useState({
    annee: Number(aujourdhui.slice(0, 4)),
    mois: Number(aujourdhui.slice(5, 7)),
  });
  const [service, setService] = useState(TOUS);
  const [recherche, setRecherche] = useState("");
  const [selection, setSelection] = useState<Selection | null>(null);
  const [attendFin, setAttendFin] = useState(false);

  const organigramme = useMemo(() => creerOrganigramme(collaborateurs), [collaborateurs]);
  const moi = parId(idConnecte);
  const utilisateur: Utilisateur | null = moi ? { id: moi.id, profil: moi.profilAcces } : null;

  const visibles = useMemo(() => {
    if (!utilisateur) return [];
    return personnesVisibles(utilisateur, collaborateurs).sort(
      (a, b) =>
        libelleService(a.codeService).localeCompare(libelleService(b.codeService)) ||
        a.nom.localeCompare(b.nom),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collaborateurs, utilisateur?.id, utilisateur?.profil]);

  const absencesVisibles = useMemo(() => {
    if (!utilisateur) return [];
    return donnees.absences.filter((a) => {
      const demandeur = parId(a.idCollaborateur);
      return (
        demandeur !== undefined && peutVoirAbsence(utilisateur, demandeur, a.statut, organigramme)
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [donnees.absences, utilisateur?.id, utilisateur?.profil, organigramme]);

  async function chargerCsvTest() {
    if (!import.meta.env.DEV) return; // en production, l'import ci-dessous est retiré : le CSV n'est pas publié
    const { default: url } = await import("@/test/fixtures/collaborateurs-cdc.csv?url");
    const r = analyserCsv(decoderTexte(new Uint8Array(await (await fetch(url)).arrayBuffer())));
    remplacer(r.collaborateurs, {
      fichier: "CSV de test (développement)",
      rejetes: r.lignesRejetees,
    });
    toast.success(`${r.collaborateurs.length} collaborateurs de test chargés`);
  }

  if (!charge) return <p className="py-20 text-center text-muted-foreground">Chargement…</p>;
  if (collaborateurs.length === 0) {
    return (
      <div className="space-y-8">
        <PageHeader eyebrow="GTA" title="Temps et absences" />
        <div className="surface mx-auto max-w-xl space-y-4 p-10 text-center">
          <p>Aucun collaborateur pour l'instant.</p>
          <div className="flex justify-center gap-2">
            <Button onClick={() => void chargerCsvTest()}>Charger le CSV de test</Button>
            <Button asChild variant="outline">
              <Link to="/import">Importer un fichier</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }
  if (!moi || !utilisateur)
    return <p className="py-20 text-center">Compte de démonstration introuvable.</p>;

  const compteursDe = (c: Collaborateur): Compteurs =>
    donnees.compteurs[c.id] ?? compteursInitiaux(c);
  const soldesDe = (c: Collaborateur): Soldes => soldesTotaux(compteursDe(c));

  /**
   * Enregistre des absences (nouvelles ou modifiées). Celles qui viennent d'être validées sont
   * déduites de leur compteur, en commençant par les périodes les plus anciennes (N-2, N-1, N).
   */
  const enregistrerAbsences = (liste: Absence[]) =>
    modifier((d) => {
      const compteurs = { ...d.compteurs };
      const journal: EntreeJournal[] = [];
      const finales = liste.map((a) => {
        const nom = COMPTEUR_DU_TYPE[a.type];
        const personne = parId(a.idCollaborateur);
        if (a.statut !== "VALIDEE" || !nom || a.imputation || !personne) return a;
        const avant = compteurs[a.idCollaborateur] ?? compteursInitiaux(personne);
        const r = imputer(avant, nom, a.duree);
        if (!r) return a;
        compteurs[a.idCollaborateur] = r.compteurs;
        // Journal des compteurs (D27) : chaque période touchée, avant et après.
        journal.push(
          ...changementsCompteurs(avant, r.compteurs, {
            le: a.decideLe ?? new Date().toISOString(),
            par: a.decidePar ?? utilisateur!.id,
            idCollaborateur: a.idCollaborateur,
            origine: "VALIDATION",
            reference: `${infoAbsence(a.type).libelle} du ${a.dateDebut} au ${a.dateFin}`,
          }),
        );
        return { ...a, imputation: r.imputation };
      });
      const existantes = new Set(d.absences.map((x) => x.id));
      return {
        ...d,
        journalCompteurs: [...d.journalCompteurs, ...journal],
        compteurs,
        absences: [
          ...d.absences.map((x) => finales.find((f) => f.id === x.id) ?? x),
          ...finales.filter((f) => !existantes.has(f.id)),
        ],
      };
    });
  const absencesDe = (id: string) => donnees.absences.filter((a) => a.idCollaborateur === id);

  // Un collaborateur ne voit que lui : pas de planning, seulement son calendrier.
  const voitPlusieurs = visibles.length > 1;
  // Le tableau de bord (bilans et analyses GTA) est réservé aux administrateurs RH (décision D18).
  const vueActive =
    (vue === "bilan" || vue === "admin") && !estAdministrateur(utilisateur)
      ? "planning"
      : voitPlusieurs
        ? vue
        : "individuel";
  const personneAffichee =
    (vueActive === "individuel" && idPersonne && visibles.find((p) => p.id === idPersonne)) || moi;
  const personneSelection = selection ? parId(selection.idPersonne) : undefined;

  const services = [...new Set(visibles.map((p) => p.codeService))].sort((a, b) =>
    libelleService(a).localeCompare(libelleService(b)),
  );
  const texte = recherche.trim().toLowerCase();
  const lignesPlanning = visibles.filter(
    (p) =>
      (service === TOUS || p.codeService === service) &&
      (!texte || `${p.prenom} ${p.nom}`.toLowerCase().includes(texte)),
  );

  // Délégations en vigueur aujourd'hui (manuelles et automatiques pendant les absences, D25).
  const actives = delegationsActives(
    donnees.delegations,
    donnees.delegationsParDefaut,
    donnees.absences,
    aujourdhui,
  );
  const peutTraiter = (u: Utilisateur, d: Collaborateur) =>
    peutTraiterAvecDelegation(u, d, actives);
  const parIdMap = new Map(collaborateurs.map((c) => [c.id, c]));
  const aTraiter = demandesATraiter(utilisateur, donnees.absences, parIdMap, peutTraiter);

  // Notifications (D26) : décisions sur mes demandes, et demandes que je dois traiter.
  const lues = new Set(donnees.notificationsLues[utilisateur.id] ?? []);
  const notifications = notificationsDe(utilisateur.id, donnees.absences, aTraiter, parIdMap, lues);
  const nonLues = new Set(notifications.map((n) => n.cle));
  const marquerLues = (cles: string[]) =>
    modifier((d) => ({
      ...d,
      notificationsLues: {
        ...d.notificationsLues,
        [utilisateur.id]: [...new Set([...(d.notificationsLues[utilisateur.id] ?? []), ...cles])],
      },
    }));

  function deplacer(sens: -1 | 1) {
    setDateRef((d) => {
      if (echelle === "semaine") return ajouterJours(d, 7 * sens);
      if (echelle === "annee")
        return `${Number(d.slice(0, 4)) + sens}${d.slice(4)}`.replace(/-02-29$/, "-02-28");
      const total = Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7)) - 1 + sens;
      return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}-01`;
    });
  }
  const lundi = lundiDeLaSemaine(dateRef);
  const titreCalendrier =
    echelle === "semaine"
      ? `Semaine du ${fmtDate(lundi)} au ${fmtDate(ajouterJours(lundi, 6))}`
      : echelle === "mois"
        ? `${NOMS_MOIS[Number(dateRef.slice(5, 7)) - 1]} ${annee}`
        : String(annee);

  function changerCompte(id: string) {
    setIdConnecte(id);
    setIdPersonne(null);
    setSelection(null);
    setAttendFin(false);
    setService(TOUS);
    setVue("planning");
  }

  function clicJour(personne: Collaborateur, jour: string) {
    if (!utilisateur || !peutSaisirPour(utilisateur, personne)) {
      toast.info(
        `Vous voyez les absences de ${personne.prenom} ${personne.nom}, mais seuls les administrateurs RH peuvent en saisir pour lui ou elle. Vous validez ses demandes dans « Demandes à valider ».`,
      );
      return;
    }
    if (attendFin && selection?.idPersonne === personne.id && jour >= selection.debut) {
      setSelection({ ...selection, fin: jour });
      setAttendFin(false);
    } else {
      setSelection({ idPersonne: personne.id, debut: jour, fin: jour });
      setAttendFin(true);
    }
  }

  function ouvrirCalendrier(personne: Collaborateur) {
    setIdPersonne(personne.id);
    setVue("individuel");
    setSelection(null);
    setAttendFin(false);
  }

  function changerMois(delta: number) {
    setMoisPlanning(({ annee: a, mois: m }) => {
      const total = a * 12 + (m - 1) + delta;
      return { annee: Math.floor(total / 12), mois: (total % 12) + 1 };
    });
  }

  const majAbsence = (a: Absence) =>
    modifier((d) => ({ ...d, absences: d.absences.map((x) => (x.id === a.id ? a : x)) }));

  return (
    <div className="space-y-6">
      <NotificationsFlottantes
        key={`notifications-${utilisateur.id}`}
        notifications={notifications}
        onLire={marquerLues}
      />
      <PageHeader
        eyebrow="GTA"
        title="Temps et absences"
        actions={
          <ClocheNotifications
            notifications={notifications}
            onLire={(cle) => marquerLues([cle])}
            onToutLire={() => marquerLues(notifications.map((n) => n.cle))}
          />
        }
        description={
          voitPlusieurs && estAdministrateur(utilisateur)
            ? "Cliquez sur une case pour saisir une absence (premier jour, puis dernier jour), ou sur un nom pour ouvrir son calendrier annuel."
            : voitPlusieurs
              ? "Vous voyez les absences de votre équipe et validez ses demandes. Vous saisissez vos propres absences sur votre ligne ; pour un membre de l'équipe, seuls les administrateurs RH peuvent en poser."
              : "Cliquez sur un jour pour commencer une absence, puis sur le dernier jour pour choisir la période."
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm">
        <Info className="size-4 shrink-0" />
        <span className="font-medium">Mode développement :</span>
        <span>
          compte simulé, absences gardées dans ce navigateur en attendant la connexion et la base.
        </span>
        <label className="ml-auto flex items-center gap-2">
          Compte
          <select
            className="h-8 rounded-md border border-input bg-card px-2"
            value={idConnecte}
            onChange={(e) => changerCompte(e.target.value)}
          >
            {COMPTES_DEMO.map((id) => {
              const c = parId(id);
              return (
                <option key={id} value={id}>
                  {c ? `${c.prenom} ${c.nom} · ${c.profilAcces}` : id}
                </option>
              );
            })}
          </select>
        </label>
        <p className="w-full text-xs text-muted-foreground">
          {utilisateur.profil === "RH_ADMIN"
            ? `RH_ADMIN : voit toute l'entreprise (${visibles.length} personnes) et peut saisir pour chacun.`
            : utilisateur.profil === "MANAGER"
              ? `MANAGER : voit sa hiérarchie (${visibles.length - 1} personne(s) sous sa responsabilité), jamais l'équipe d'un autre manager ; valide, mais ne saisit pas pour son équipe.`
              : "COLLABORATEUR : voit uniquement ses propres absences."}
        </p>
      </div>

      {voitPlusieurs && (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Vue">
          <Button
            role="tab"
            aria-selected={vueActive === "planning"}
            variant={vueActive === "planning" ? "default" : "outline"}
            onClick={() => {
              setVue("planning");
              setSelection(null);
            }}
          >
            <LayoutList /> Planning ({visibles.length})
          </Button>
          <Button
            role="tab"
            aria-selected={vueActive === "individuel"}
            variant={vueActive === "individuel" ? "default" : "outline"}
            onClick={() => {
              setVue("individuel");
              setSelection(null);
            }}
          >
            <CalendarDays /> Calendrier individuel
          </Button>
          {estAdministrateur(utilisateur) && (
            <Button
              role="tab"
              aria-selected={vueActive === "bilan"}
              variant={vueActive === "bilan" ? "default" : "outline"}
              onClick={() => {
                setVue("bilan");
                setSelection(null);
              }}
            >
              <ChartColumn /> Tableau de bord RH
            </Button>
          )}
          {estAdministrateur(utilisateur) && (
            <Button
              role="tab"
              aria-selected={vueActive === "admin"}
              variant={vueActive === "admin" ? "default" : "outline"}
              onClick={() => {
                setVue("admin");
                setSelection(null);
              }}
            >
              <Settings /> Administration RH
            </Button>
          )}
        </div>
      )}

      {/* Demandes (formulaire, suivi des compteurs, à valider, mes demandes) dans la colonne de droite dès 1 024 px.
          La colonne de gauche s'adapte à sa propre largeur (@container), pas à celle de l'écran. */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="@container min-w-0 space-y-4">
          {vueActive === "admin" ? (
            <>
              <ParametresJoursFeries
                parametres={donnees.parametresCalendrier}
                anneeInitiale={Number(aujourdhui.slice(0, 4))}
                onEnregistrer={(p) => modifier((d) => ({ ...d, parametresCalendrier: p }))}
                onRetirerRtt={(a) => {
                  const r = retirerSolidariteRtt(collaborateurs, (id) => compteursDe(parId(id)!));
                  const le = new Date().toISOString();
                  modifier((d) => {
                    const journal = Object.entries(r.nouveaux).flatMap(([id, c]) =>
                      changementsCompteurs(d.compteurs[id] ?? compteursInitiaux(parId(id)!), c, {
                        le,
                        par: utilisateur.id,
                        idCollaborateur: id,
                        origine: "SOLIDARITE",
                        reference: `Journée de solidarité ${a}`,
                      }),
                    );
                    const s = d.parametresCalendrier.solidarite[String(a)] ?? {
                      mode: "RTT" as const,
                    };
                    return {
                      ...d,
                      compteurs: { ...d.compteurs, ...r.nouveaux },
                      journalCompteurs: [...d.journalCompteurs, ...journal],
                      parametresCalendrier: {
                        ...d.parametresCalendrier,
                        solidarite: {
                          ...d.parametresCalendrier.solidarite,
                          [String(a)]: { ...s, appliqueeLe: le },
                        },
                      },
                    };
                  });
                  toast.success(
                    `Journée de solidarité ${a} retirée des RTT de ${Object.keys(r.nouveaux).length} personne(s)` +
                      (r.insuffisants.length
                        ? ` ; RTT insuffisants pour : ${r.insuffisants.join(", ")}`
                        : ""),
                  );
                }}
              />
              <JournalCompteurs
                journal={donnees.journalCompteurs}
                collaborateurs={collaborateurs}
              />
            </>
          ) : vueActive === "bilan" ? (
            <BilanRh
              personnes={visibles}
              absences={donnees.absences}
              compteursDe={compteursDe}
              aujourdhui={aujourdhui}
              onOuvrirPersonne={ouvrirCalendrier}
            />
          ) : vueActive === "planning" ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => changerMois(-1)}
                  aria-label="Mois précédent"
                >
                  <ChevronLeft />
                </Button>
                <span
                  className="min-w-48 text-center font-display text-2xl whitespace-nowrap"
                  aria-live="polite"
                >
                  {NOMS_MOIS[moisPlanning.mois - 1]} {moisPlanning.annee}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => changerMois(1)}
                  aria-label="Mois suivant"
                >
                  <ChevronRight />
                </Button>
                <div className="relative ml-auto">
                  <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={recherche}
                    onChange={(e) => setRecherche(e.target.value)}
                    placeholder="Rechercher un nom"
                    aria-label="Rechercher un collaborateur"
                    className="h-9 w-48 bg-card pl-8"
                  />
                </div>
                {services.length > 1 && (
                  <select
                    className="h-9 rounded-md border border-input bg-card px-2 text-sm"
                    value={service}
                    onChange={(e) => setService(e.target.value)}
                    aria-label="Filtrer par service"
                  >
                    <option value={TOUS}>Tous les services</option>
                    {services.map((s) => (
                      <option key={s} value={s}>
                        {libelleService(s)}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <PlanningCollaborateurs
                annee={moisPlanning.annee}
                mois={moisPlanning.mois}
                personnes={lignesPlanning}
                absences={absencesVisibles}
                aujourdhui={aujourdhui}
                selection={selection}
                peutSaisir={(p) => peutSaisirPour(utilisateur, p)}
                onClicCase={clicJour}
                onClicNom={ouvrirCalendrier}
              />
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <div
                  className="flex rounded-md border border-input p-0.5"
                  role="group"
                  aria-label="Affichage"
                >
                  {ECHELLES.map((e) => (
                    <Button
                      key={e.valeur}
                      size="sm"
                      variant={echelle === e.valeur ? "default" : "ghost"}
                      aria-pressed={echelle === e.valeur}
                      onClick={() => setEchelle(e.valeur)}
                    >
                      {e.libelle}
                    </Button>
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => deplacer(-1)}
                    aria-label="Période précédente"
                  >
                    <ChevronLeft />
                  </Button>
                  <span
                    className="min-w-20 px-1 text-center font-display text-xl whitespace-nowrap"
                    aria-live="polite"
                  >
                    {titreCalendrier}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => deplacer(1)}
                    aria-label="Période suivante"
                  >
                    <ChevronRight />
                  </Button>
                  {dateRef !== aujourdhui && (
                    <Button variant="ghost" size="sm" onClick={() => setDateRef(aujourdhui)}>
                      Aujourd'hui
                    </Button>
                  )}
                </div>
                {voitPlusieurs && (
                  <label className="flex items-center gap-2 text-sm">
                    Personne
                    <select
                      className="h-9 max-w-64 rounded-md border border-input bg-card px-2"
                      value={personneAffichee.id}
                      onChange={(e) => {
                        setIdPersonne(e.target.value);
                        setSelection(null);
                      }}
                    >
                      {visibles.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.prenom} {p.nom}
                          {p.id === moi.id ? " (moi)" : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              <Soldes
                personne={personneAffichee}
                compteurs={compteursDe(personneAffichee)}
                absences={absencesDe(personneAffichee.id)}
                annee={annee}
                aujourdhui={aujourdhui}
                peutAjuster={estAdministrateur(utilisateur)}
                onAjuster={(c) => {
                  modifier((d) => ({
                    ...d,
                    compteurs: { ...d.compteurs, [personneAffichee.id]: c },
                    // Journal des compteurs (D27) : ajustement manuel par un RH.
                    journalCompteurs: [
                      ...d.journalCompteurs,
                      ...changementsCompteurs(
                        d.compteurs[personneAffichee.id] ?? compteursInitiaux(personneAffichee),
                        c,
                        {
                          le: new Date().toISOString(),
                          par: utilisateur.id,
                          idCollaborateur: personneAffichee.id,
                          origine: "AJUSTEMENT_RH",
                          reference: "Ajustement manuel des compteurs",
                        },
                      ),
                    ],
                  }));
                  toast.success(
                    `Compteurs de ${personneAffichee.prenom} ${personneAffichee.nom} ajustés`,
                  );
                }}
              />
              <VueCalendrier
                echelle={echelle}
                dateRef={dateRef}
                absences={absencesVisibles.filter((a) => a.idCollaborateur === personneAffichee.id)}
                aujourdhui={aujourdhui}
                selection={selection?.idPersonne === personneAffichee.id ? selection : null}
                onClicJour={(jour) => clicJour(personneAffichee, jour)}
              />
              <HistoriqueAbsences
                personne={personneAffichee}
                absences={absencesVisibles}
                aujourdhui={aujourdhui}
                nomDe={(id) => {
                  const c = parId(id);
                  return c ? `${c.prenom} ${c.nom}` : id;
                }}
              />
            </>
          )}
          <details className="surface p-5">
            <summary className="cursor-pointer font-display text-lg">
              Légende des types d'absence
            </summary>
            <div className="mt-4">
              <LegendeAbsences />
            </div>
          </details>
        </div>

        <aside
          className="space-y-4 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:self-start lg:overflow-y-auto lg:pr-1"
          aria-label="Demandes"
        >
          {selection && personneSelection && (
            <FormulaireAbsence
              key={`${selection.idPersonne}-${selection.debut}-${selection.fin}`}
              pour={personneSelection}
              auteur={utilisateur}
              soldes={soldesDe(personneSelection)}
              sesAbsences={absencesDe(personneSelection.id)}
              debut={selection.debut}
              fin={selection.fin}
              attendFin={attendFin}
              onFermer={() => {
                setSelection(null);
                setAttendFin(false);
              }}
              onEnregistrer={(absences) => {
                enregistrerAbsences(absences);
                setSelection(null);
                setAttendFin(false);
              }}
            />
          )}
          {/* Suivi mensuel des compteurs de la personne affichée (colonne de droite). */}
          {vueActive === "individuel" && (
            <SuiviCompteurs
              key={`suivi-${personneAffichee.id}`}
              personne={personneAffichee}
              absences={absencesVisibles.filter((a) => a.idCollaborateur === personneAffichee.id)}
              aujourdhui={aujourdhui}
            />
          )}

          {aTraiter.length > 0 && (
            <section
              className={cn(
                "surface space-y-3 p-4",
                aTraiter.some((a) => nonLues.has(cleNotification(a))) &&
                  "ring-2 ring-primary ring-offset-2",
              )}
              aria-label="Demandes à traiter"
            >
              <p className="eyebrow flex items-center gap-2">
                Demandes à valider ({aTraiter.length})
                {aTraiter.some((a) => nonLues.has(cleNotification(a))) && (
                  <span className="rounded-full bg-primary px-2 py-0.5 text-[0.65rem] text-primary-foreground normal-case tracking-normal">
                    Nouveau
                  </span>
                )}
              </p>
              {aTraiter.map((a) => {
                const demandeur = parId(a.idCollaborateur)!;
                const delegation = delegationUtilisee(utilisateur, demandeur, actives);
                return (
                  <DemandeATraiter
                    key={a.id}
                    a={a}
                    demandeur={demandeur}
                    soldes={soldesDe(demandeur)}
                    nouvelle={nonLues.has(cleNotification(a))}
                    parDelegationDe={delegation ? parId(delegation.idManager) : undefined}
                    onValider={() => {
                      if (!peutTraiter(utilisateur, demandeur)) {
                        toast.error("Action non autorisée");
                        return;
                      }
                      const r = valider(a, {
                        soldes: soldesDe(demandeur),
                        autresAbsences: absencesDe(demandeur.id),
                        par: utilisateur.id,
                        le: new Date().toISOString(),
                      });
                      if (!r.ok) {
                        toast.error(r.erreur);
                        return;
                      }
                      enregistrerAbsences([r.valeur.absence]);
                      toast.success(`Demande de ${demandeur.prenom} ${demandeur.nom} validée`);
                    }}
                    onRefuser={(motif) => {
                      if (!peutTraiter(utilisateur, demandeur)) {
                        toast.error("Action non autorisée");
                        return;
                      }
                      const r = refuser(a, {
                        motif,
                        par: utilisateur.id,
                        le: new Date().toISOString(),
                      });
                      if (!r.ok) {
                        toast.error(r.erreur);
                        return;
                      }
                      majAbsence(r.valeur);
                      toast.success("Demande refusée");
                    }}
                  />
                );
              })}
            </section>
          )}

          <GestionDelegations
            key={`delegations-${utilisateur.id}`}
            utilisateur={utilisateur}
            collaborateurs={collaborateurs}
            absences={donnees.absences}
            delegations={donnees.delegations}
            parDefaut={donnees.delegationsParDefaut}
            actives={actives}
            aujourdhui={aujourdhui}
            onAjouter={(dl) => modifier((d) => ({ ...d, delegations: [...d.delegations, dl] }))}
            onSupprimer={(id) =>
              modifier((d) => ({ ...d, delegations: d.delegations.filter((x) => x.id !== id) }))
            }
            onParDefaut={(idManager, idDelegataire) =>
              modifier((d) => ({
                ...d,
                delegationsParDefaut: { ...d.delegationsParDefaut, [idManager]: idDelegataire },
              }))
            }
          />

          <section className="surface space-y-3 p-4">
            <p className="eyebrow">Mes demandes</p>
            {absencesDe(moi.id).length === 0 && (
              <p className="text-sm text-muted-foreground">Aucune demande.</p>
            )}
            {[...absencesDe(moi.id)].reverse().map((a) => (
              <LigneAbsence
                key={a.id}
                a={a}
                nouvelle={
                  nonLues.has(cleNotification(a)) &&
                  a.idCollaborateur === moi.id &&
                  a.statut !== "EN_ATTENTE"
                }
                actions={
                  <>
                    {nonLues.has(cleNotification(a)) && a.statut !== "EN_ATTENTE" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => marquerLues([cleNotification(a)])}
                      >
                        Marquer comme lu
                      </Button>
                    )}
                    {a.statut === "BROUILLON" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const r = envoyer(a, {
                            soldes: soldesDe(moi),
                            autresAbsences: absencesDe(moi.id),
                            le: new Date().toISOString(),
                          });
                          if (!r.ok) {
                            toast.error(r.erreur);
                            return;
                          }
                          majAbsence(r.valeur);
                          toast.success(
                            r.valeur.statut === "VALIDEE"
                              ? "Télétravail enregistré (validé automatiquement)"
                              : "Demande envoyée pour validation",
                          );
                        }}
                      >
                        Envoyer
                      </Button>
                    )}
                    {(a.statut === "BROUILLON" ||
                      a.statut === "EN_ATTENTE" ||
                      (a.statut === "VALIDEE" &&
                        estValideAutomatiquement(a.type) &&
                        a.dateDebut >= aujourdhui)) && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          const r = annulerParDemandeur(a, aujourdhui);
                          if (!r.ok) {
                            toast.error(r.erreur);
                            return;
                          }
                          majAbsence(r.valeur);
                        }}
                      >
                        Annuler
                      </Button>
                    )}
                  </>
                }
              />
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}

const LIBELLE_TYPE_COURT: Partial<Record<TypeAbsence, string>> = { CP: "CP", RTT: "RTT" };

/** Compteurs CP et RTT détaillés par période (N-2, N-1, N), compte épargne-temps et absences validées. */
function Soldes({
  personne,
  compteurs,
  absences,
  annee,
  aujourdhui,
  peutAjuster,
  onAjuster,
}: {
  personne: Collaborateur;
  compteurs: Compteurs;
  absences: Absence[];
  annee: number;
  aujourdhui: string;
  peutAjuster: boolean;
  onAjuster: (c: Compteurs) => void;
}) {
  const [edition, setEdition] = useState<Compteurs | null>(null);
  const soldes = soldesTotaux(compteurs);
  const libelles = libellesPeriodes(aujourdhui);
  // Le télétravail est compté à part : c'est un jour travaillé, pas une absence.
  const valides = joursValides(absences, `${annee}-01-01`, `${annee}-12-31`);
  const nombre = (v: string) =>
    Math.max(0, Math.round((Number(v.replace(",", ".")) || 0) * 100) / 100);

  const carte = (nom: "cp" | "rtt", titre: string, type: TypeAbsence) => {
    const compteur: Compteur = (edition ?? compteurs)[nom];
    return (
      <div className="surface p-4">
        <p className="text-sm text-muted-foreground">{titre}</p>
        <p className="mt-1 font-display text-3xl">{fmtNombre(total(compteur))} j</p>
        <p className="text-xs text-muted-foreground">
          disponible : {fmtNombre(soldeDisponible(soldes, absences, type) ?? 0)} j (hors demandes en
          attente)
        </p>
        <dl className="mt-3 space-y-1 border-t border-border pt-2 text-xs">
          {PERIODES.map((p) => (
            <div key={p} className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">{libelles[nom][p]}</dt>
              <dd className="font-medium tabular-nums">
                {edition ? (
                  <Input
                    className="h-7 w-20 text-right"
                    inputMode="decimal"
                    aria-label={`${LIBELLE_TYPE_COURT[type]} ${libelles[nom][p]}`}
                    value={String(edition[nom][p])}
                    onChange={(e) =>
                      setEdition({
                        ...edition,
                        [nom]: { ...edition[nom], [p]: nombre(e.target.value) },
                      })
                    }
                  />
                ) : (
                  `${fmtNombre(compteur[p])} j`
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    );
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-4">
        {carte("cp", "Congés payés", "CP")}
        {carte("rtt", "RTT", "RTT")}
        <div className="surface p-4">
          <p className="text-sm text-muted-foreground">Compte épargne-temps (CET)</p>
          {edition ? (
            <Input
              className="mt-1 h-9 w-24"
              inputMode="decimal"
              aria-label="Jours sur le compte épargne-temps"
              value={String(edition.cet)}
              onChange={(e) => setEdition({ ...edition, cet: nombre(e.target.value) })}
            />
          ) : (
            <p className="mt-1 font-display text-3xl">{fmtNombre(compteurs.cet)} j</p>
          )}
          <p className="text-xs text-muted-foreground">
            utilisable avec le type « Congé pris sur le CET »
          </p>
        </div>
        <Indicateur
          libelle={`${personne.prenom} ${personne.nom}`}
          valeur={`${fmtNombre(valides.absence)} j`}
          detail={`d'absences validées en ${annee} · ${fmtNombre(valides.teletravail)} j de télétravail (non compté comme absence)`}
        />
      </div>
      {peutAjuster && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {edition ? (
            <>
              <Button
                size="sm"
                onClick={() => {
                  onAjuster(edition);
                  setEdition(null);
                }}
              >
                Enregistrer les compteurs
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEdition(null)}>
                Annuler
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setEdition(compteurs)}>
              Ajuster les compteurs (RH)
            </Button>
          )}
          <span>
            Le CSV ne donne qu'un total : les CP sont placés en N-1 et les RTT en N, à ajuster si
            besoin.
          </span>
        </div>
      )}
    </div>
  );
}

function Indicateur({
  libelle,
  valeur,
  detail,
  petit,
}: {
  libelle: string;
  valeur: string;
  detail: string;
  petit?: boolean;
}) {
  return (
    <div className="surface p-4">
      <p className="text-sm text-muted-foreground">{libelle}</p>
      <p className={cn("mt-1 font-display", petit ? "text-xl" : "text-3xl")}>{valeur}</p>
      <p className="text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}

function PastilleStatut({ type, statut }: { type: TypeAbsence; statut: StatutAbsence }) {
  const info = infoAbsence(type);
  return (
    <span
      className="inline-flex h-5 w-9 shrink-0 items-center justify-center rounded text-[0.6rem] font-bold"
      style={{
        ...styleStatut(info.couleur, statut, !estAbsence(type)),
        color:
          statut === "BROUILLON"
            ? "inherit"
            : estAbsence(type)
              ? couleurTexte(info.couleur)
              : info.couleur,
      }}
      aria-hidden
    >
      {info.abreviation}
    </span>
  );
}

function LigneAbsence({
  a,
  actions,
  nouvelle = false,
}: {
  a: Absence;
  actions?: React.ReactNode;
  nouvelle?: boolean; // décision non lue : mise en évidence (D26)
}) {
  return (
    <div
      className={cn(
        "space-y-1.5 text-sm",
        nouvelle && "-mx-1 rounded-lg bg-primary/10 p-1 ring-2 ring-primary",
      )}
    >
      {nouvelle && (
        <span className="inline-block rounded-full bg-primary px-2 py-0.5 text-[0.65rem] font-semibold text-primary-foreground">
          Nouvelle décision
        </span>
      )}
      <div className="flex items-start gap-2">
        <PastilleStatut type={a.type} statut={a.statut} />
        <span className="min-w-0 flex-1">
          <span className="font-medium">{infoAbsence(a.type).libelle}</span>
          <span className="block text-xs text-muted-foreground">
            {fmtDate(a.dateDebut)}
            {a.momentDebut === "APRES_MIDI" ? " (après-midi)" : ""} → {fmtDate(a.dateFin)}
            {a.momentFin === "MIDI" ? " (matin)" : ""} · {fmtNombre(a.duree)} j ouvré(s)
            {a.motif ? ` · motif : ${a.motif}` : ""}
          </span>
        </span>
        <StatusPill tone={TON_STATUT[a.statut]}>
          {a.statut === "VALIDEE" && a.decidePar === VALIDATION_AUTOMATIQUE
            ? "Validé (auto)"
            : LIBELLES_STATUT[a.statut]}
        </StatusPill>
      </div>
      {actions && <div className="flex justify-end gap-2">{actions}</div>}
    </div>
  );
}

function DemandeATraiter({
  a,
  demandeur,
  soldes,
  nouvelle,
  parDelegationDe,
  onValider,
  onRefuser,
}: {
  a: Absence;
  demandeur: Collaborateur;
  soldes: Soldes;
  nouvelle: boolean;
  parDelegationDe: Collaborateur | undefined;
  onValider: () => void;
  onRefuser: (motif: string) => void;
}) {
  const [codeMotif, setCodeMotif] = useState("");
  const [precision, setPrecision] = useState("");
  const autre = codeMotif === AUTRE_MOTIF;
  const cle = soldeConcerne(a.type);
  const nonRefusable = infoAbsence(a.type).nonRefusable;
  return (
    <div
      className={cn(
        "space-y-2 rounded-lg border p-3",
        nouvelle ? "border-primary bg-primary/5" : "border-border",
      )}
    >
      <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
        {demandeur.prenom} {demandeur.nom}
        {nouvelle && (
          <span className="rounded-full bg-primary px-2 py-0.5 text-[0.65rem] text-primary-foreground">
            Nouvelle
          </span>
        )}
      </p>
      {parDelegationDe && (
        <p className="text-xs text-muted-foreground">
          Par délégation de {parDelegationDe.prenom} {parDelegationDe.nom}
        </p>
      )}
      <LigneAbsence a={a} />
      {cle && (
        <p className="text-xs text-muted-foreground">
          Solde actuel : {fmtNombre(soldes[cle] ?? 0)} j → après validation :{" "}
          {fmtNombre((soldes[cle] ?? 0) - a.duree)} j
        </p>
      )}
      {nonRefusable ? (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">{nonRefusable}</p>
          <Button size="sm" onClick={onValider}>
            Valider (prise en compte)
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <Button size="sm" onClick={onValider}>
            Valider
          </Button>
          <div className="space-y-2 rounded-md bg-muted/40 p-2">
            <select
              className="h-8 w-full rounded-md border border-input bg-card px-2 text-sm"
              aria-label={`Motif du refus pour ${demandeur.prenom} ${demandeur.nom}`}
              value={codeMotif}
              onChange={(e) => setCodeMotif(e.target.value)}
            >
              <option value="">Motif du refus (obligatoire)…</option>
              {MOTIFS_REFUS.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.libelle}
                </option>
              ))}
            </select>
            {codeMotif && (
              <Input
                className="h-8"
                placeholder={autre ? "Écrivez le motif (obligatoire)" : "Précision (facultatif)"}
                aria-label={autre ? "Motif du refus" : "Précision sur le motif"}
                value={precision}
                onChange={(e) => setPrecision(e.target.value)}
                autoFocus={autre}
              />
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const r = texteMotifRefus(codeMotif, precision);
                if (!r.ok) {
                  toast.error(r.erreur);
                  return;
                }
                onRefuser(r.motif);
              }}
            >
              Refuser
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function FormulaireAbsence({
  pour,
  auteur,
  soldes,
  sesAbsences,
  debut,
  fin,
  attendFin,
  onFermer,
  onEnregistrer,
}: {
  pour: Collaborateur;
  auteur: Utilisateur;
  soldes: Soldes;
  sesAbsences: Absence[];
  debut: string;
  fin: string;
  attendFin: boolean;
  onFermer: () => void;
  onEnregistrer: (absences: Absence[]) => void;
}) {
  const [type, setType] = useState<TypeAbsence>("CP");
  const [dateDebut, setDateDebut] = useState(debut);
  const [momentDebut, setMomentDebut] = useState<MomentDebut>("MATIN");
  const [dateFin, setDateFin] = useState(fin);
  const [momentFin, setMomentFin] = useState<MomentFin>("SOIR");
  const [commentaire, setCommentaire] = useState("");
  const [complement, setComplement] = useState<{
    proposition: PropositionComplement;
    brouillon: Absence;
    mode: "envoi" | "saisie-validee";
  } | null>(null);

  const pourMoi = pour.id === auteur.id;
  const periode = { dateDebut, momentDebut, dateFin, momentFin };
  const erreur = erreurPeriode(periode);
  const duree = erreur ? 0 : dureeAbsence(periode);
  const info = infoAbsence(type);
  const disponible = soldeDisponible(soldes, sesAbsences, type);
  const legale = info.dureeLegale;

  function brouillon() {
    const r = creerBrouillon({
      id: `A${Date.now()}`,
      idCollaborateur: pour.id,
      type,
      dateDebut,
      momentDebut,
      dateFin,
      momentFin,
      commentaire,
    });
    if (!r.ok) toast.error(r.erreur);
    return r.ok ? r.valeur : null;
  }

  function enregistrer(mode: "brouillon" | "envoi" | "saisie-validee") {
    const b = brouillon();
    if (!b) return;
    if (mode === "brouillon") {
      onEnregistrer([b]);
      toast.success("Brouillon enregistré");
      return;
    }
    // Solde RTT (ou CP) insuffisant, mais l'autre compteur peut compléter : on demande d'abord.
    const proposition = proposerComplement(b, soldes, sesAbsences);
    if (proposition) {
      setComplement({ proposition, brouillon: b, mode });
      return;
    }
    if (mode === "envoi") {
      const r = envoyer(b, { soldes, autresAbsences: sesAbsences, le: new Date().toISOString() });
      if (!r.ok) {
        toast.error(r.erreur);
        return;
      }
      onEnregistrer([r.valeur]);
      toast.success(
        r.valeur.statut === "VALIDEE"
          ? "Télétravail enregistré (validé automatiquement)"
          : "Demande envoyée pour validation",
      );
      return;
    }
    if (!peutSaisirPour(auteur, pour)) {
      toast.error("Action non autorisée");
      return;
    }
    const r = saisirPourUnCollaborateur(b, {
      soldes,
      autresAbsences: sesAbsences,
      par: auteur.id,
      le: new Date().toISOString(),
    });
    if (!r.ok) {
      toast.error(r.erreur);
      return;
    }
    onEnregistrer([r.valeur.absence]);
    toast.success(`Absence de ${pour.prenom} ${pour.nom} enregistrée et validée`);
  }

  /** « Oui » : la demande est découpée (type demandé, puis complément) et enregistrée. */
  function accepterComplement() {
    if (!complement) return;
    const { proposition, brouillon: b, mode } = complement;
    setComplement(null);
    if (mode === "envoi") {
      const r = envoyerAvecComplement(b, proposition, { soldes, autresAbsences: sesAbsences });
      if (!r.ok) {
        toast.error(r.erreur);
        return;
      }
      onEnregistrer(r.valeur);
      toast.success(`${r.valeur.length} demande(s) envoyée(s) pour validation`);
      return;
    }
    if (!peutSaisirPour(auteur, pour)) {
      toast.error("Action non autorisée");
      return;
    }
    let soldesCourants = soldes;
    const validees: Absence[] = [];
    for (const partie of appliquerComplement(b, proposition)) {
      const r = saisirPourUnCollaborateur(partie, {
        soldes: soldesCourants,
        autresAbsences: [...sesAbsences, ...validees],
        par: auteur.id,
        le: new Date().toISOString(),
      });
      if (!r.ok) {
        toast.error(r.erreur);
        return;
      }
      soldesCourants = r.valeur.soldes;
      validees.push(r.valeur.absence);
    }
    onEnregistrer(validees);
    toast.success(`Absence de ${pour.prenom} ${pour.nom} enregistrée et validée`);
  }

  /** « Non » : rien n'est enregistré. */
  function refuserComplement() {
    setComplement(null);
    toast.info("Aucune absence enregistrée.");
  }

  return (
    <section className="surface space-y-3 p-4" aria-label="Nouvelle saisie">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="eyebrow">Nouvelle saisie : absence ou télétravail</p>
          <p className="mt-1 text-sm font-medium">
            {pourMoi ? "Pour moi" : `Pour ${pour.prenom} ${pour.nom}`}
          </p>
        </div>
        <Button size="icon" variant="ghost" onClick={onFermer} aria-label="Fermer le formulaire">
          <X />
        </Button>
      </div>
      {attendFin && (
        <p className="text-xs text-muted-foreground">
          Cliquez sur un autre jour pour choisir la date de fin.
        </p>
      )}

      <ChoixTypeAbsence valeur={type} onChange={setType} />

      <div className="grid grid-cols-2 gap-2 text-sm">
        <label className="flex flex-col gap-1">
          Du
          <Input type="date" value={dateDebut} onChange={(e) => setDateDebut(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          À partir du
          <select
            className="h-9 rounded-md border border-input bg-card px-2"
            value={momentDebut}
            onChange={(e) => setMomentDebut(e.target.value as MomentDebut)}
          >
            <option value="MATIN">matin</option>
            <option value="APRES_MIDI">après-midi</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          Au
          <Input type="date" value={dateFin} onChange={(e) => setDateFin(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          Jusqu'au
          <select
            className="h-9 rounded-md border border-input bg-card px-2"
            value={momentFin}
            onChange={(e) => setMomentFin(e.target.value as MomentFin)}
          >
            <option value="MIDI">midi</option>
            <option value="SOIR">soir</option>
          </select>
        </label>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        Commentaire (facultatif)
        <Input value={commentaire} onChange={(e) => setCommentaire(e.target.value)} />
        <span className="text-xs text-muted-foreground">
          N'indiquez aucune information médicale.
        </span>
      </label>

      <p className="text-sm" aria-live="polite">
        Durée :{" "}
        <strong>
          {erreur ??
            `${fmtNombre(duree)} jour(s) ${estAbsence(type) ? "ouvré(s)" : "de télétravail"}`}
        </strong>
        {disponible !== null && (
          <span
            className={
              disponible < duree
                ? "block font-medium text-destructive"
                : "block text-muted-foreground"
            }
          >
            Solde {type === "CP" ? "CP" : type === "RTT" ? "RTT" : "CET"} disponible :{" "}
            {fmtNombre(disponible)} j
            {disponible < duree && (type === "CP" || type === "RTT")
              ? ` · un complément en ${type === "CP" ? "RTT" : "CP"} vous sera proposé si possible`
              : ""}
          </span>
        )}
      </p>

      <div className="space-y-1.5 rounded-lg bg-muted/60 p-3 text-xs">
        <p className="flex items-center gap-2 font-medium">
          <PastilleType code={type} /> {info.libelle}
        </p>
        <p>{LIBELLES_REMUNERATION[info.remuneration]}.</p>
        {!estAbsence(type) && (
          <p className="font-medium">
            Jour travaillé à distance : il est validé automatiquement, sans attendre le manager. Il
            n'est déduit d'aucun solde et n'est jamais compté comme une absence. Il ne peut pas
            tomber sur une demi-journée déjà posée en absence.
          </p>
        )}
        {legale && (
          <p>
            Durée légale : {legale.valeur} {legale.unite}
            {legale.precision ? ` (${legale.precision})` : ""}. Une convention collective peut
            prévoir plus.
          </p>
        )}
        {legale?.unite === "jours ouvrables" && duree > legale.valeur && (
          <p className="font-medium text-warning-foreground">
            La durée saisie dépasse le minimum légal : vérifiez la convention collective. Le
            calendrier compte en jours ouvrés, la loi en jours ouvrables (samedi compris).
          </p>
        )}
        {info.justificatif && <p>Justificatif : {info.justificatif}.</p>}
        {info.nonRefusable && <p>{info.nonRefusable}</p>}
        <p>
          {info.reference} ·{" "}
          <a
            href={info.source}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-0.5 underline"
          >
            Fiche officielle <ExternalLink className="size-3" />
          </a>
        </p>
      </div>

      {pourMoi ? (
        <>
          <p className="text-xs text-muted-foreground">
            {estValideAutomatiquement(type)
              ? "Pas de validation à attendre : votre manager le verra dans le planning."
              : `Votre demande sera validée par votre manager direct${pour.idManager ? "" : " (vous n'en avez pas : par un RH)"}.`}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => enregistrer("brouillon")}>
              Brouillon
            </Button>
            <Button onClick={() => enregistrer("envoi")}>
              {estValideAutomatiquement(type) ? "Enregistrer le télétravail" : "Envoyer la demande"}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            Vous saisissez pour une personne dont vous validez les absences : l'absence sera validée
            aussitôt.
          </p>
          <Button onClick={() => enregistrer("saisie-validee")}>Enregistrer et valider</Button>
        </>
      )}
      <AlertDialog
        open={complement !== null}
        onOpenChange={(ouvert) => !ouvert && setComplement(null)}
      >
        <AlertDialogContent>
          {complement && (
            <MessageComplement
              proposition={complement.proposition}
              brouillon={complement.brouillon}
              pourMoi={pourMoi}
            />
          )}
          <AlertDialogFooter>
            <AlertDialogCancel onClick={refuserComplement}>
              Non, ne rien enregistrer
            </AlertDialogCancel>
            <AlertDialogAction onClick={accepterComplement}>
              Oui, compléter avec les{" "}
              {complement ? (complement.proposition.typeComplement === "CP" ? "CP" : "RTT") : ""}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

/** Texte de l'alerte : ce qui manque, et comment la demande serait découpée. */
function MessageComplement({
  proposition: p,
  brouillon,
  pourMoi,
}: {
  proposition: PropositionComplement;
  brouillon: Absence;
  pourMoi: boolean;
}) {
  const nomInitial = p.typeInitial === "RTT" ? "RTT" : "congés payés";
  const nomComplement = p.typeComplement === "RTT" ? "RTT" : "congés payés";
  const ses = pourMoi ? "vos" : "ses";
  const parties = appliquerComplement(brouillon, p);
  const moment = (a: Absence) =>
    `du ${fmtDate(a.dateDebut)}${a.momentDebut === "APRES_MIDI" ? " après-midi" : ""} au ${fmtDate(a.dateFin)}${
      a.momentFin === "MIDI" ? " midi" : ""
    }`;
  return (
    <AlertDialogHeader>
      <AlertDialogTitle>
        Solde {p.typeInitial === "RTT" ? "RTT" : "CP"} insuffisant
      </AlertDialogTitle>
      <AlertDialogDescription asChild>
        <div className="space-y-2 text-sm">
          <p>
            {p.joursInitial === 0
              ? p.disponibleInitial > 0
                ? `Il ne reste que ${fmtNombre(p.disponibleInitial)} jour de ${nomInitial}, moins d'une demi-journée.`
                : `Il ne reste aucun jour de ${nomInitial} disponible.`
              : `Il reste ${fmtNombre(p.disponibleInitial)} jour(s) de ${nomInitial} disponible(s) pour ${fmtNombre(
                  p.joursInitial + p.joursComplement,
                )} jour(s) demandé(s).`}{" "}
            Voulez-vous compléter{" "}
            {p.joursInitial === 0
              ? "toute la demande"
              : `les ${fmtNombre(p.joursComplement)} jour(s) manquant(s)`}{" "}
            avec {ses} {nomComplement} ({fmtNombre(p.disponibleComplement)} jour(s) disponible(s)) ?
          </p>
          <ul className="space-y-1">
            {parties.map((a) => (
              <li key={a.id} className="flex items-center gap-2">
                <PastilleType code={a.type} />
                <span>
                  {fmtNombre(a.duree)} j {moment(a)}
                </span>
              </li>
            ))}
          </ul>
          <p>Si vous répondez non, rien ne sera enregistré.</p>
        </div>
      </AlertDialogDescription>
    </AlertDialogHeader>
  );
}

/** Calendrier individuel à l'échelle choisie : semaine, mois ou année (D28). */
function VueCalendrier({
  echelle,
  dateRef,
  absences,
  aujourdhui,
  selection,
  onClicJour,
}: {
  echelle: Echelle;
  dateRef: string;
  absences: Absence[];
  aujourdhui: string;
  selection: { debut: string; fin: string } | null;
  onClicJour: (jour: string) => void;
}) {
  const annee = Number(dateRef.slice(0, 4));
  if (echelle === "annee")
    return (
      <CalendrierAnnuel
        annee={annee}
        carte={carteDesAbsences(absences, annee)}
        aujourdhui={aujourdhui}
        selection={selection}
        onClicJour={onClicJour}
      />
    );
  if (echelle === "mois")
    return (
      <GrilleMois
        mois={moisDeLAnnee(annee)[Number(dateRef.slice(5, 7)) - 1]!}
        carte={carteDesAbsences(absences, annee)}
        aujourdhui={aujourdhui}
        selection={selection}
        onClicJour={onClicJour}
        grand
      />
    );
  // Une semaine peut chevaucher deux années : on réunit les deux cartes.
  const lundi = lundiDeLaSemaine(dateRef);
  const dimanche = ajouterJours(lundi, 6);
  const carte = new Map(carteDesAbsences(absences, Number(lundi.slice(0, 4))));
  if (dimanche.slice(0, 4) !== lundi.slice(0, 4))
    carteDesAbsences(absences, Number(dimanche.slice(0, 4))).forEach((v, k) => carte.set(k, v));
  return (
    <VueSemaine
      lundi={lundi}
      carte={carte}
      aujourdhui={aujourdhui}
      selection={selection}
      onClicJour={onClicJour}
    />
  );
}

/**
 * Notifications flottantes (D26) : à l'ouverture de la page et à chaque changement de compte,
 * les notifications non lues s'affichent en bas de l'écran (3 au plus, puis un résumé).
 */
function NotificationsFlottantes({
  notifications,
  onLire,
}: {
  notifications: Notification[];
  onLire: (cles: string[]) => void;
}) {
  useEffect(() => {
    notifications.slice(0, 3).forEach((n) => {
      const options = {
        description: n.detail,
        duration: 8000,
        action: { label: "Lu", onClick: () => onLire([n.cle]) },
      };
      if (n.genre === "VALIDEE") toast.success(n.titre, options);
      else if (n.genre === "A_TRAITER") toast.warning(n.titre, options);
      else toast.error(n.titre, options);
    });
    if (notifications.length > 3)
      toast.info(
        `${notifications.length - 3} autre(s) notification(s) : voir la cloche en haut de la page`,
      );
    // Une seule fois par compte affiché (la page remonte ce composant avec key = compte).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
`````

## `src/routes/simulation.tsx`

`````tsx
// SIMULATION DE LA RECETTE GTA — disponible UNIQUEMENT en développement (npm run dev).
// Elle rejoue la recette GTA (CDC §5.5) dans le navigateur, sans base ni vraie connexion,
// avec les vraies règles de src/lib (import, absences, droits). Le choix du compte remplace la connexion.
//
// Pourquoi seulement en développement : sur l'application publiée, ce choix de compte permettrait
// à n'importe qui de se faire passer pour un RH_ADMIN, et le CSV de test (avec les salaires)
// serait téléchargeable. En production, la page renvoie « page introuvable » et le CSV n'est pas publié.
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/hr/page-header";
import { StatusPill, type PillTone } from "@/components/hr/status-pill";
import { analyserCsv, decoderTexte, type ResultatImport } from "@/lib/collaborateurs/import-csv";
import type { Collaborateur } from "@/lib/collaborateurs/types";
import { aujourdhuiParis } from "@/lib/absences/calendrier";
import {
  dureeAbsence,
  erreurPeriode,
  type MomentDebut,
  type MomentFin,
} from "@/lib/absences/periode";
import {
  LIBELLES_STATUT,
  LIBELLES_TYPE_ABSENCE,
  TYPES_ABSENCE,
  annulerParDemandeur,
  creerBrouillon,
  demandesATraiter,
  envoyer,
  refuser,
  soldeDisponible,
  valider,
  type Absence,
  type StatutAbsence,
  type TypeAbsence,
} from "@/lib/absences/demandes";
import {
  creerOrganigramme,
  peutTraiterDemande,
  peutVoirFiche,
  peutVoirSalaire,
  type Utilisateur,
} from "@/lib/droits";
import { fmtEuros, fmtNombre } from "@/lib/format";

export const Route = createFileRoute("/simulation")({
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw notFound();
  },
  head: () => ({ meta: [{ title: "Simulation recette GTA" }] }),
  component: PageSimulation,
});

/** Page de recette du module GTA : même couleur que le module (#C96740, classe .module-gta). */
function PageSimulation() {
  return (
    <div className="module-gta">
      <ContenuSimulation />
    </div>
  );
}

const COMPTES = ["1091", "1043", "1052", "1055", "1041", "1046", "1094"];
const TON_STATUT: Record<StatutAbsence, PillTone> = {
  BROUILLON: "neutral",
  EN_ATTENTE: "warning",
  VALIDEE: "success",
  REFUSEE: "danger",
  ANNULEE: "neutral",
};

function ContenuSimulation() {
  const [rapport, setRapport] = useState<ResultatImport | null>(null);
  const [personnes, setPersonnes] = useState<Map<string, Collaborateur>>(new Map());
  const [absences, setAbsences] = useState<Absence[]>([]);
  const [idConnecte, setIdConnecte] = useState("1052");
  const [journal, setJournal] = useState<{ ok: boolean; texte: string }[]>([]);
  const [compteur, setCompteur] = useState(1);

  const [type, setType] = useState<TypeAbsence>("CP");
  const [dateDebut, setDateDebut] = useState("2027-01-18");
  const [momentDebut, setMomentDebut] = useState<MomentDebut>("MATIN");
  const [dateFin, setDateFin] = useState("2027-01-20");
  const [momentFin, setMomentFin] = useState<MomentFin>("SOIR");
  const [motifs, setMotifs] = useState<Record<string, string>>({});
  const [ficheDemandee, setFicheDemandee] = useState("1055");
  const [ficheOuverte, setFicheOuverte] = useState<{ id: string; resultat: string } | null>(null);

  async function importer() {
    if (!import.meta.env.DEV) return;
    // Import dynamique : en production, cette ligne est retirée et le CSV n'est pas publié.
    const { default: csvUrl } = await import("@/test/fixtures/collaborateurs-cdc.csv?url");
    const octets = new Uint8Array(await (await fetch(csvUrl)).arrayBuffer());
    const r = analyserCsv(decoderTexte(octets));
    setRapport(r);
    setPersonnes(new Map(r.collaborateurs.map((c) => [c.id, c])));
    setAbsences([]);
    setFicheOuverte(null);
    setJournal([
      {
        ok: true,
        texte: `Import du CSV par un RH_ADMIN : ${r.collaborateurs.length} importés, ${r.lignesRejetees} rejetés, ${r.avertissements.length} avertissement(s).`,
      },
    ]);
  }
  useEffect(() => {
    void importer();
  }, []);

  const moi = personnes.get(idConnecte);
  const utilisateur: Utilisateur | null = moi ? { id: moi.id, profil: moi.profilAcces } : null;
  const nom = (id: string) => {
    const c = personnes.get(id);
    return c ? `${c.prenom} ${c.nom} (${id})` : id;
  };
  const noter = (ok: boolean, texte: string) => setJournal((j) => [{ ok, texte }, ...j]);

  const mesAbsences = absences.filter((a) => a.idCollaborateur === idConnecte);
  const aTraiter = utilisateur ? demandesATraiter(utilisateur, absences, personnes) : [];
  const periode = { dateDebut, momentDebut, dateFin, momentFin };
  const erreurDates = erreurPeriode(periode);
  const duree = erreurDates ? 0 : dureeAbsence(periode);
  const disponibleCp = moi ? soldeDisponible(moi, mesAbsences, "CP") : null;
  const disponibleRtt = moi ? soldeDisponible(moi, mesAbsences, "RTT") : null;

  function majSoldes(id: string, soldes: Pick<Collaborateur, "soldeCp" | "soldeRtt">) {
    setPersonnes((m) => {
      const copie = new Map(m);
      const c = copie.get(id);
      if (c) copie.set(id, { ...c, ...soldes });
      return copie;
    });
  }
  const remplacer = (a: Absence) =>
    setAbsences((liste) => liste.map((x) => (x.id === a.id ? a : x)));

  function poser(envoi: boolean) {
    if (!moi) return;
    const brouillon = creerBrouillon({
      id: `A${compteur}`,
      idCollaborateur: moi.id,
      type,
      dateDebut,
      momentDebut,
      dateFin,
      momentFin,
      commentaire: "",
    });
    if (!brouillon.ok) return noter(false, `${nom(moi.id)} : ${brouillon.erreur}`);
    if (!envoi) {
      setAbsences((l) => [...l, brouillon.valeur]);
      setCompteur((n) => n + 1);
      return noter(true, `${nom(moi.id)} enregistre un brouillon de ${brouillon.valeur.duree} j.`);
    }
    const r = envoyer(brouillon.valeur, { soldes: moi, autresAbsences: mesAbsences });
    if (!r.ok) return noter(false, `${nom(moi.id)} ne peut pas envoyer sa demande : ${r.erreur}`);
    setAbsences((l) => [...l, r.valeur]);
    setCompteur((n) => n + 1);
    noter(
      true,
      `${nom(moi.id)} envoie ${LIBELLES_TYPE_ABSENCE[type]} du ${dateDebut} au ${dateFin} : ${r.valeur.duree} j, « En attente ». Solde CP inchangé : ${fmtNombre(moi.soldeCp)} j.`,
    );
  }

  function traiter(a: Absence, decision: "valider" | "refuser") {
    const demandeur = personnes.get(a.idCollaborateur);
    if (!utilisateur || !demandeur) return;
    // Contrôle des droits, comme le fera le serveur.
    if (!peutTraiterDemande(utilisateur, demandeur))
      return noter(false, `${nom(utilisateur.id)} n'a pas le droit de traiter cette demande.`);
    const le = new Date().toISOString();
    if (decision === "refuser") {
      const r = refuser(a, { motif: motifs[a.id] ?? "", par: utilisateur.id, le });
      if (!r.ok) return noter(false, `Refus impossible : ${r.erreur}`);
      remplacer(r.valeur);
      return noter(
        true,
        `${nom(utilisateur.id)} refuse la demande de ${nom(demandeur.id)} : « ${r.valeur.motif} ». Solde inchangé.`,
      );
    }
    const autres = absences.filter((x) => x.idCollaborateur === demandeur.id);
    const r = valider(a, { soldes: demandeur, autresAbsences: autres, par: utilisateur.id, le });
    if (!r.ok) return noter(false, `Validation impossible : ${r.erreur}`);
    remplacer(r.valeur.absence);
    majSoldes(demandeur.id, r.valeur.soldes);
    noter(
      true,
      `${nom(utilisateur.id)} valide : solde CP de ${nom(demandeur.id)} ${fmtNombre(demandeur.soldeCp)} → ${fmtNombre(r.valeur.soldes.soldeCp)} j.`,
    );
  }

  function ouvrirFiche() {
    const cible = personnes.get(ficheDemandee.trim());
    if (!utilisateur) return;
    if (!cible || !peutVoirFiche(utilisateur, cible, creerOrganigramme([...personnes.values()]))) {
      setFicheOuverte({ id: ficheDemandee, resultat: "Accès refusé ou fiche introuvable" });
      return noter(
        false,
        `${nom(utilisateur.id)} tente d'ouvrir la fiche ${ficheDemandee} : accès refusé.`,
      );
    }
    const salaire = peutVoirSalaire(utilisateur, cible)
      ? fmtEuros(cible.salaireBrutMensuel)
      : "masqué";
    setFicheOuverte({
      id: cible.id,
      resultat: `${cible.prenom} ${cible.nom} — ${cible.intitulePoste} — CP ${fmtNombre(cible.soldeCp)} j — salaire : ${salaire}`,
    });
    noter(true, `${nom(utilisateur.id)} ouvre la fiche de ${nom(cible.id)}.`);
  }

  const manager = moi?.idManager ? personnes.get(moi.idManager) : undefined;
  const equipe = useMemo(
    () => [...personnes.values()].filter((c) => c.idManager === idConnecte),
    [personnes, idConnecte],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Simulation · développement uniquement"
        title="Recette GTA"
        description="Rejoue le scénario du §5.5 avec les vraies règles du projet. Pas de base ni de vraie connexion : le choix du compte simule la connexion."
        actions={
          <Button variant="outline" onClick={() => void importer()}>
            Réinitialiser (réimporter le CSV)
          </Button>
        }
      />

      <section className="surface p-5" aria-label="Rapport d'import">
        <p className="eyebrow">1 · Rapport d'import</p>
        {rapport ? (
          <p className="mt-2 text-sm">
            <strong>{rapport.totalLignes}</strong> lignes lues ·{" "}
            <strong className="text-success">{rapport.collaborateurs.length}</strong> importées ·{" "}
            <strong className="text-destructive">{rapport.lignesRejetees}</strong> rejetées (
            {rapport.erreurs.map((e) => `ligne ${e.ligne} : ${e.message}`).join(" ; ")}) ·{" "}
            {rapport.avertissements.length} avertissement
          </p>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Chargement…</p>
        )}
      </section>

      <section
        className="surface flex flex-wrap items-center gap-3 p-5"
        aria-label="Compte connecté"
      >
        <p className="eyebrow w-full">Compte connecté (simulation)</p>
        {COMPTES.map((id) => {
          const c = personnes.get(id);
          return (
            <Button
              key={id}
              size="sm"
              variant={id === idConnecte ? "default" : "outline"}
              onClick={() => setIdConnecte(id)}
            >
              {c ? `${c.prenom} ${c.nom} · ${c.profilAcces}` : id}
            </Button>
          );
        })}
        {moi && (
          <p className="w-full text-sm text-muted-foreground">
            {nom(moi.id)} · {moi.profilAcces} · manager : {manager ? nom(manager.id) : "aucun"} ·
            équipe directe : {equipe.length} personne(s)
          </p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="surface space-y-4 p-5" aria-label="Poser une absence">
          <p className="eyebrow">2 · Poser une absence</p>
          {moi && (
            <p className="text-sm">
              Solde CP <strong>{fmtNombre(moi.soldeCp)} j</strong> (disponible{" "}
              {fmtNombre(disponibleCp ?? 0)} j) · RTT <strong>{fmtNombre(moi.soldeRtt)} j</strong>{" "}
              (disponible {fmtNombre(disponibleRtt ?? 0)} j)
            </p>
          )}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <label className="col-span-2 flex flex-col gap-1">
              Type
              <select
                className="h-9 rounded-md border border-input bg-card px-2"
                value={type}
                onChange={(e) => setType(e.target.value as TypeAbsence)}
              >
                {TYPES_ABSENCE.map((t) => (
                  <option key={t} value={t}>
                    {LIBELLES_TYPE_ABSENCE[t]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              Début
              <Input type="date" value={dateDebut} onChange={(e) => setDateDebut(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1">
              Moment
              <select
                className="h-9 rounded-md border border-input bg-card px-2"
                value={momentDebut}
                onChange={(e) => setMomentDebut(e.target.value as MomentDebut)}
              >
                <option value="MATIN">Matin</option>
                <option value="APRES_MIDI">Après-midi</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              Fin
              <Input type="date" value={dateFin} onChange={(e) => setDateFin(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1">
              Moment
              <select
                className="h-9 rounded-md border border-input bg-card px-2"
                value={momentFin}
                onChange={(e) => setMomentFin(e.target.value as MomentFin)}
              >
                <option value="MIDI">Midi</option>
                <option value="SOIR">Soir</option>
              </select>
            </label>
          </div>
          <p className="text-sm" aria-live="polite">
            Durée calculée :{" "}
            <strong>{erreurDates ? erreurDates : `${fmtNombre(duree)} jour(s) ouvré(s)`}</strong>
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => poser(false)}>
              Enregistrer un brouillon
            </Button>
            <Button onClick={() => poser(true)}>Envoyer la demande</Button>
          </div>

          <p className="eyebrow pt-2">Mes demandes</p>
          {mesAbsences.length === 0 && (
            <p className="text-sm text-muted-foreground">Aucune demande.</p>
          )}
          <ul className="space-y-2 text-sm">
            {mesAbsences.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-2">
                <StatusPill tone={TON_STATUT[a.statut]}>{LIBELLES_STATUT[a.statut]}</StatusPill>
                {LIBELLES_TYPE_ABSENCE[a.type]} du {a.dateDebut} au {a.dateFin} ·{" "}
                {fmtNombre(a.duree)} j
                {a.motif && <span className="text-muted-foreground">· motif : {a.motif}</span>}
                {(a.statut === "BROUILLON" || a.statut === "EN_ATTENTE") && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      const r = annulerParDemandeur(a);
                      if (r.ok) {
                        remplacer(r.valeur);
                        noter(true, `${nom(a.idCollaborateur)} annule sa demande ${a.id}.`);
                      }
                    }}
                  >
                    Annuler
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="surface space-y-4 p-5" aria-label="Demandes à traiter">
          <p className="eyebrow">3 et 4 · Tableau de bord : demandes à traiter</p>
          {aTraiter.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Aucune demande à traiter pour ce compte.
            </p>
          )}
          <ul className="space-y-3 text-sm">
            {aTraiter.map((a) => {
              const demandeur = personnes.get(a.idCollaborateur);
              return (
                <li key={a.id} className="rounded-lg border border-border p-3">
                  <p>
                    <strong>{nom(a.idCollaborateur)}</strong> · {LIBELLES_TYPE_ABSENCE[a.type]} du{" "}
                    {a.dateDebut} au {a.dateFin} · {fmtNombre(a.duree)} j · solde CP actuel{" "}
                    {fmtNombre(demandeur?.soldeCp ?? 0)} j
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => traiter(a, "valider")}>
                      Valider
                    </Button>
                    <Input
                      className="h-8 w-56"
                      placeholder="Motif du refus (obligatoire)"
                      aria-label="Motif du refus"
                      value={motifs[a.id] ?? ""}
                      onChange={(e) => setMotifs((m) => ({ ...m, [a.id]: e.target.value }))}
                    />
                    <Button size="sm" variant="outline" onClick={() => traiter(a, "refuser")}>
                      Refuser
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="eyebrow pt-2">
            5 · Ouvrir une fiche par son identifiant (comme en tapant l'adresse)
          </p>
          <div className="flex gap-2">
            <Input
              className="w-32"
              value={ficheDemandee}
              onChange={(e) => setFicheDemandee(e.target.value)}
              aria-label="Identifiant de la fiche"
            />
            <Button variant="outline" onClick={ouvrirFiche}>
              Ouvrir la fiche
            </Button>
          </div>
          {ficheOuverte && (
            <p
              className={
                ficheOuverte.resultat.startsWith("Accès refusé")
                  ? "text-sm font-medium text-destructive"
                  : "text-sm"
              }
            >
              Fiche {ficheOuverte.id} : {ficheOuverte.resultat}
            </p>
          )}
        </section>
      </div>

      <section className="surface p-5" aria-label="Journal de la simulation">
        <p className="eyebrow">
          Journal de la simulation (le plus récent en haut) · aujourd'hui : {aujourdhuiParis()}
        </p>
        <ol className="mt-3 space-y-1.5 text-sm">
          {journal.map((e, i) => (
            <li key={journal.length - i} className={e.ok ? "" : "text-destructive"}>
              {e.ok ? "✓" : "✗"} {e.texte}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
`````

## `src/test/fixtures/collaborateurs-cdc.csv`

`````csv
id_collaborateur;nom;prenom;email;date_naissance;date_embauche;type_contrat;code_service;intitule_poste;niveau_classification;salaire_brut_mensuel;taux_temps_travail;solde_cp;solde_rtt;id_manager;profil_acces;niveau_formation;competences_cles;date_fin_contrat
1001;MEYER;Sophie;s.meyer@entreprise.fr;24/11/1981;01/02/2022;CDI;RH;Gestionnaire paie;Employé N3;2151.01;1.0;0.3;0.7;1006;COLLABORATEUR;Bac+3;Communication|SIRH|Recrutement|GPEC|Gestion admin RH;
1002;FRANCOIS;Adrien;a.francois@entreprise.fr;09/06/1991;01/04/2011;CDI;RH;Responsable formation;TAM N3;3404.42;1.0;8.4;0.7;1094;MANAGER;Bac+3;GPEC|Formation|SIRH|Communication;
1003;DUBOIS;Patrick;p.dubois@entreprise.fr;07/10/1989;01/01/2009;CDI;RH;Assistant RH;TAM N1;1232.37;0.5;19.3;0.0;1006;COLLABORATEUR;Bac+3;Droit social|Gestion admin RH|Formation;
1004;FONTAINE;Christophe;c.fontaine@entreprise.fr;22/12/1986;01/10/2007;CDI;RH;Chargé de recrutement;TAM N1;2452.42;1.0;13.4;2.0;1002;COLLABORATEUR;Bac+5;Formation|PowerPoint|Recrutement|GPEC;
1005;BARON;Thierry;t.baron@entreprise.fr;09/07/1988;01/04/2008;CDI;RH;Gestionnaire administration du personnel;Employé N3;2284.72;1.0;14.2;5.7;1007;COLLABORATEUR;Bac+3;Excel|Gestion admin RH|Communication|Droit social|Paie;
1006;MEYER;Camille;c.meyer@entreprise.fr;13/10/1988;01/04/2024;CDD;RH;Responsable formation;Cadre;1841.27;0.5;0.3;0.0;1094;MANAGER;Bac+3;Paie|Communication|Gestion admin RH;28/10/2024
1007;ROUSSEAU;Emilie;e.rousseau@entreprise.fr;24/11/1965;01/11/2023;CDD;RH;Responsable formation;Cadre confirmé;4627.78;1.0;3.5;2.7;1094;MANAGER;Bac+5;Paie|Excel|SIRH|GPEC;28/05/2025
1008;NOEL;Jean;j.noel@entreprise.fr;20/09/1998;01/03/2023;CDD;RH;Chargé de recrutement;Employé N2;1932.43;1.0;3.4;6.2;1002;COLLABORATEUR;Bac+5;Communication|GPEC|Excel;28/03/2024
1009;FONTAINE;Julie;j.fontaine@entreprise.fr;03/10/1985;01/12/2007;CDI;RH;Gestionnaire administration du personnel;Employé N3;2107.71;1.0;1.7;6.1;1002;COLLABORATEUR;Bac+3;Excel|PowerPoint|Paie;
1010;ROUSSEL;Jean;j.roussel@entreprise.fr;21/11/1990;01/08/2019;CDI;RH;Assistant RH;Employé N3;2279.12;1.0;6.9;2.0;1002;COLLABORATEUR;Bac+3;SIRH|PowerPoint|Recrutement|Formation;
1011;ROBERT;Sophie;s.robert@entreprise.fr;02/02/2002;17/02/2024;Stage;RH;Chargée de mission SIRH;Employé N1;745.62;1.0;5.4;0.0;1002;COLLABORATEUR;Bac+5;Communication|Excel|Recrutement|Gestion admin RH|PowerPoint;28/06/2024
1012;DURAND;Maxime;m.durand@entreprise.fr;14/07/2003;02/12/2024;Stage;RH;DRH;Employé N1;793.85;1.0;0.6;0.0;;RH_ADMIN;Bac+5;Droit social|Recrutement|PowerPoint|Communication;28/06/2025
1013;LECOMTE;Julien;j.lecomte@entreprise.fr;26/08/1980;01/02/2022;CDI;IT;Administrateurtrice systèmes;TAM N3;2849.01;1.0;9.0;6.7;1016;COLLABORATEUR;Bac+5;React|Linux|Cybersécurité;
1014;VINCENT;Maxime;m.vincent@entreprise.fr;09/07/1965;01/05/2019;CDI;IT;DSI;Cadre dirigeant;5792.29;1.0;15.2;8.0;;RH_ADMIN;Bac+3;AWS|Cybersécurité|React|Node.js|PostgreSQL;
1015;HENRY;Claire;c.henry@entreprise.fr;19/01/1966;01/09/2025;Freelance;IT;DSI;Cadre dirigeant;6364.69;1.0;0.0;0.5;;RH_ADMIN;Bac+3;React|Java|Agile;
1016;DAVID;Valerie;v.david@entreprise.fr;03/10/1966;01/11/2018;CDI;IT;Responsable cybersécurité;Cadre confirmé;4483.17;1.0;8.9;7.5;1094;MANAGER;Bac+5;AWS|Docker|Node.js|PostgreSQL|Linux;
1017;JACQUET;Valerie;v.jacquet@entreprise.fr;20/08/1978;01/02/2025;CDD;IT;Data Analyst;TAM N3;3147.38;1.0;0.8;1.1;1021;COLLABORATEUR;Bac+5;Node.js|Docker|PostgreSQL;28/08/2025
1018;CLEMENT;Chloe;c.clement@entreprise.fr;04/11/2001;01/09/2022;Alternance;IT;Data Analyst;Employé N1;1344.86;1.0;7.4;0.0;1024;COLLABORATEUR;Bac+5;PostgreSQL|Agile|Node.js|Docker;
1019;GUERIN;Valerie;v.guerin@entreprise.fr;21/02/1979;01/05/2024;CDD;IT;Data Analyst;TAM N3;2820.19;1.0;2.5;5.1;1021;COLLABORATEUR;Bac+5;AWS|Cybersécurité|DevOps;28/11/2024
1020;MARTIN;Patrick;p.martin@entreprise.fr;19/06/1976;01/03/2022;CDI;IT;Développeuruse Full-Stack;Cadre;3625.07;1.0;0.4;2.9;1024;COLLABORATEUR;Bac+5;Node.js|Scrum|Azure|Java;
1021;MORIN;Emmanuel;e.morin@entreprise.fr;14/03/2000;01/09/2022;Alternance;IT;Responsable cybersécurité;Employé N1;1362.24;1.0;7.8;0.0;1094;MANAGER;Bac+5;AWS|Node.js|PostgreSQL|React|Java;
1022;THOMAS;Benoit;b.thomas@entreprise.fr;27/05/1989;01/04/2014;CDI;IT;Support informatique;TAM N2;2499.28;1.0;4.8;2.6;1024;COLLABORATEUR;Bac+5;Docker|Scrum|DevOps|Linux;
1023;DUBOIS;Thomas;t.dubois@entreprise.fr;20/02/1976;01/06/2018;CDI;IT;Data Analyst;Cadre;3840.39;1.0;5.7;4.8;1024;COLLABORATEUR;Bac+3;Linux|Agile|Node.js;
1024;LACROIX;Nicolas;n.lacroix@entreprise.fr;14/06/1971;01/11/2007;CDI;IT;Responsable cybersécurité;Cadre confirmé;3819.77;0.8;15.6;0.0;1094;MANAGER;Bac+3;AWS|PostgreSQL|DevOps;
1025;MULLER;Mickael;m.muller@entreprise.fr;14/04/1979;01/11/2017;CDI;IT;DevOps Engineer;Cadre;3854.51;1.0;3.4;4.6;1024;COLLABORATEUR;Bac+5;Python|PostgreSQL|AWS|Node.js|Linux;
1026;FRANCOIS;Philippe;p.francois@entreprise.fr;06/12/2004;10/02/2025;Stage;IT;Support informatique;Employé N1;785.78;1.0;0.9;0.0;1016;COLLABORATEUR;Bac+5;PostgreSQL|Node.js|AWS|React|Python;28/08/2025
1027;CHEVALIER;Camille;c.chevalier@entreprise.fr;23/12/1984;01/08/2024;CDD;IT;Développeureuse Full-Stack;TAM N3;1483.74;0.5;1.8;0.0;1024;COLLABORATEUR;Bac+5;Azure|Linux|Node.js;28/08/2025
1028;GUERRERO;Helene;h.guerrero@entreprise.fr;05/08/1978;01/11/2019;CDI;IT;Support informatique;Cadre;3698.11;1.0;8.2;2.5;1021;COLLABORATEUR;Bac+5;AWS|DevOps|Linux|Azure|Cybersécurité;
1029;CHEVALIER;Marine;m.chevalier@entreprise.fr;21/08/1994;01/05/2015;CDI;IT;Support informatique;TAM N2;2724.25;1.0;17.8;1.9;1016;COLLABORATEUR;Bac+5;DevOps|Java|React|Scrum;
1030;GUERRERO;Emilie;e.guerrero@entreprise.fr;11/07/1991;01/07/2025;Freelance;IT;Administrateurtrice systèmes;TAM N2;2520.14;1.0;0.3;3.1;1021;COLLABORATEUR;Bac+3;Python|Agile|Linux|Cybersécurité|Azure;
1031;NOEL;Clement;c.noel@entreprise.fr;14/05/1985;01/01/2020;CDI;COMPTA;Contrôleuruse de gestion;Employé N3;2067.45;1.0;9.5;6.4;1035;COLLABORATEUR;Bac+5;Audit|Excel|Contrôle de gestion;
1032;VINCENT;Justine;j.vincent@entreprise.fr;28/03/2002;01/09/2023;Alternance;COMPTA;Assistante comptable;Employé N1;1030.08;1.0;3.3;0.0;1039;COLLABORATEUR;Bac+3;Fiscalité|Trésorerie|Excel|Comptabilité générale;
1033;RICHARD;Thierry;t.richard@entreprise.fr;03/11/1985;01/01/2006;CDI;COMPTA;Contrôleuruse de gestion;Employé N2;1999.86;1.0;5.0;0.2;1039;COLLABORATEUR;Bac+2;Excel|Audit|Fiscalité;
1034;LEROY;Manon;m.leroy@entreprise.fr;20/10/1983;01/03/2022;Freelance;COMPTA;Contrôleureuse de gestion;TAM N1;2606.89;1.0;1.0;0.2;1035;COLLABORATEUR;Bac+3;Trésorerie|IFRS|Fiscalité|SAP|Sage;
1035;GUERRERO;Julie;j.guerrero@entreprise.fr;26/10/2001;18/06/2023;Stage;COMPTA;Responsable comptabilité;Employé N1;620.69;1.0;6.5;0.0;1094;MANAGER;Bac+2;Audit|SAP|Comptabilité générale|Excel;28/11/2023
1036;LAURENT;David;d.laurent@entreprise.fr;15/08/1995;01/12/2019;CDI;COMPTA;Contrôleuruse de gestion;TAM N1;1216.25;0.5;4.6;0.0;1035;COLLABORATEUR;Bac+2;Contrôle de gestion|Audit|SAP;
1037;MATHIEU;Laurent;l.mathieu@entreprise.fr;06/06/1993;01/04/2018;CDI;COMPTA;Trésorier;TAM N1;2321.18;1.0;4.8;2.2;1039;COLLABORATEUR;Bac+5;Contrôle de gestion|Sage|IFRS|SAP|Audit;
1038;MULLER;Marine;m.muller@entreprise.fr;16/12/1998;01/01/2024;CDD;COMPTA;Contrôleureuse de gestion;Employé N3;2028.24;1.0;1.7;1.9;1035;COLLABORATEUR;Bac+5;Fiscalité|Audit|Contrôle de gestion|Trésorerie|Excel;28/07/2024
1039;MORIN;Fabrice;f.morin@entreprise.fr;09/05/1973;01/02/2012;CDI;COMPTA;Responsable comptabilité;Cadre confirmé;4602.19;1.0;7.9;5.9;1094;MANAGER;Bac+5;Comptabilité générale|IFRS|Fiscalité;
1040;AUBERT;Romain;r.aubert@entreprise.fr;08/05/1984;01/03/2024;CDD;COMPTA;Assistant comptable;TAM N1;2161.58;1.0;2.0;2.2;1039;COLLABORATEUR;Bac+2;Contrôle de gestion|Excel|Fiscalité|Comptabilité générale|Sage;28/03/2025
1041;FOURNIER;Manon;m.fournier@entreprise.fr;09/01/1983;01/02/2024;CDD;VENTES;Chargée de comptes;TAM N2;2703.08;1.0;0.3;5.0;1043;COLLABORATEUR;Bac+2;Prospection|Gestion de comptes|CRM;28/08/2024
1042;MORIN;Julie;j.morin@entreprise.fr;15/08/1990;01/10/2017;CDI;VENTES;Ingénieure commerciale;Employé N3;1853.27;0.8;6.0;0.0;1046;COLLABORATEUR;Bac+5;Négociation|Salesforce|Excel;
1043;GARCIA;Alice;a.garcia@entreprise.fr;03/09/1970;01/01/2010;CDI;VENTES;Directeurtrice commerciale;Cadre dirigeant;5775.58;1.0;17.2;3.8;1094;MANAGER;Bac+2;Gestion de comptes|Management|Excel;
1044;BLANC;Pierre;p.blanc@entreprise.fr;04/07/1971;01/04/2022;CDI;VENTES;Responsable commercial;Cadre confirmé;2269.25;0.5;7.8;0.0;1094;MANAGER;Bac+2;CRM|Prospection|PowerPoint;
1045;MEYER;Olivier;o.meyer@entreprise.fr;23/08/1999;01/09/2023;Alternance;VENTES;Ingénieur commercial;Employé N2;1371.34;1.0;5.0;0.0;1046;COLLABORATEUR;Bac+3;Négociation|CRM|Salesforce|Excel;
1046;BERTRAND;Olivier;o.bertrand@entreprise.fr;27/11/1965;01/10/2013;CDI;VENTES;Directeurtrice commercial;Cadre dirigeant;5350.89;1.0;18.9;3.8;1094;MANAGER;Bac+5;Gestion de comptes|Prospection|Management|Salesforce;
1047;CHEVALIER;Pierre;p.chevalier@entreprise.fr;11/03/1981;01/12/2018;CDI;VENTES;Commercial terrain;TAM N1;2387.06;1.0;11.2;3.2;1046;COLLABORATEUR;Bac+5;Anglais|Négociation|Prospection;
1048;DUBOIS;Sebastien;s.dubois@entreprise.fr;02/07/1992;01/09/2013;CDI;VENTES;Ingénieur commercial;Employé N2;1430.42;0.8;18.9;0.0;1043;COLLABORATEUR;Bac+5;CRM|Salesforce|Prospection|Gestion de comptes;
1049;FOURNIER;Justine;j.fournier@entreprise.fr;20/11/1978;01/12/2023;Freelance;VENTES;Chargée de comptes;TAM N2;2572.09;1.0;2.4;4.4;1044;COLLABORATEUR;Bac+2;Négociation|Anglais|CRM;
1050;LACROIX;Mathilde;m.lacroix@entreprise.fr;08/08/1993;01/09/2024;CDD;VENTES;Commerciale terrain;TAM N1;2334.65;1.0;2.3;4.1;1044;COLLABORATEUR;Bac+2;Gestion de comptes|PowerPoint|Prospection;28/03/2025
1051;MARTIN;Thierry;t.martin@entreprise.fr;16/11/1996;01/08/2023;Freelance;VENTES;Commercial terrain;TAM N1;2407.26;1.0;1.8;4.4;1044;COLLABORATEUR;Bac+5;Anglais|Excel|PowerPoint|Négociation;
1052;ROUSSEAU;Manon;m.rousseau@entreprise.fr;26/12/1993;01/07/2017;CDI;VENTES;Responsable commerciale;TAM N3;3423.53;1.0;16.2;5.2;1043;COLLABORATEUR;Bac+2;CRM|Prospection|Gestion de comptes|PowerPoint;
1053;DURAND;Benoit;b.durand@entreprise.fr;24/01/1992;01/07/2023;CDD;VENTES;Ingénieur commercial;Employé N2;1347.7;0.8;4.2;0.0;1044;COLLABORATEUR;Bac+3;PowerPoint|Négociation|Management|Prospection;28/01/2024
1054;GUERIN;Sebastien;s.guerin@entreprise.fr;21/04/1967;01/05/2025;CDD;VENTES;Responsable grands comptes;Cadre confirmé;4624.23;1.0;0.3;0.8;1046;COLLABORATEUR;Bac+5;Négociation|Anglais|Management|Excel|Prospection;28/11/2025
1055;BONNET;Claire;c.bonnet@entreprise.fr;05/07/1989;01/09/2014;CDI;VENTES;Ingénieure commerciale;TAM N1;2347.99;1.0;17.0;1.4;1043;COLLABORATEUR;Bac+2;PowerPoint|Salesforce|Anglais;
1056;GARNIER;Camille;c.garnier@entreprise.fr;10/08/1975;01/03/2022;CDI;VENTES;Responsable grands comptes;Cadre;3368.55;1.0;8.3;7.9;1044;COLLABORATEUR;Bac+3;PowerPoint|Gestion de comptes|Salesforce|Prospection|Négociation;
1057;CHEVALIER;Benoit;b.chevalier@entreprise.fr;10/10/1976;01/01/2014;CDI;VENTES;Directeurtrice commercial;Cadre dirigeant;6432.22;1.0;16.5;2.2;1043;COLLABORATEUR;Bac+5;CRM|Anglais|PowerPoint|Prospection|Négociation;
1058;GUERIN;Adrien;a.guerin@entreprise.fr;21/11/1999;01/09/2022;Alternance;VENTES;Responsable commercial;Employé N2;1120.41;1.0;5.8;0.0;1044;COLLABORATEUR;Bac+5;Négociation|Gestion de comptes|Prospection;
1059;LEFEVRE;Alexandre;a.lefevre@entreprise.fr;09/03/1983;01/05/2024;CDD;VENTES;Responsable commercial;Cadre;3115.95;0.8;1.5;0.0;1046;COLLABORATEUR;Bac+2;Salesforce|PowerPoint|Anglais;28/05/2025
1060;VINCENT;Pierre;p.vincent@entreprise.fr;12/08/1968;01/10/2013;CDI;VENTES;Directeurtrice commercial;Cadre dirigeant;4595.1;0.8;16.0;0.0;1043;COLLABORATEUR;Bac+3;Salesforce|Anglais|CRM;
1061;MATHIEU;Florian;f.mathieu@entreprise.fr;10/12/2004;04/07/2025;Stage;LOG;Cheffe d'entrepôt;Employé N1;611.16;1.0;10.0;0.0;1094;MANAGER;CAP/BEP;Logistique|Gestion des stocks|Transport;28/11/2025
1062;GARCIA;Francois;f.garcia@entreprise.fr;21/07/1982;01/08/2022;Freelance;LOG;Agent logistique;TAM N2;2819.27;1.0;7.2;2.2;1064;COLLABORATEUR;Bac+3;Logistique|SST|Transport|ERP;
1063;BLANC;Antoine;a.blanc@entreprise.fr;07/05/1990;01/08/2023;CDD;LOG;Préparateurtrice de commandes;TAM N1;2465.44;1.0;3.3;4.8;1065;COLLABORATEUR;CAP/BEP;Excel|Logistique|ERP;28/02/2024
1064;NOEL;Marie;m.noel@entreprise.fr;25/06/1972;01/10/2009;CDI;LOG;Coordinateurtrice transport;Cadre confirmé;3980.83;1.0;21.5;1.2;1094;MANAGER;CAP/BEP;Supply Chain|Gestion des stocks|WMS|Excel|CACES;
1065;LAMBERT;Sophie;s.lambert@entreprise.fr;02/05/2000;01/09/2022;Alternance;LOG;Cheffe d'entrepôt;Employé N2;1163.04;1.0;7.5;0.0;1094;MANAGER;Bac+2;Excel|ERP|Logistique|Supply Chain;
1066;THOMAS;Sarah;s.thomas@entreprise.fr;21/08/2003;16/01/2023;Stage;LOG;Agent logistique;Employé N1;632.39;1.0;7.1;0.0;1061;COLLABORATEUR;Bac+2;ERP|Excel|Supply Chain;28/06/2023
1067;MOREAU;Marie;m.moreau@entreprise.fr;10/09/2003;01/09/2023;Alternance;LOG;Préparateurtrice de commandes;Employé N2;1115.1;1.0;7.9;0.0;1065;COLLABORATEUR;CAP/BEP;Transport|Logistique|SST|CACES|ERP;
1068;GARNIER;Sebastien;s.garnier@entreprise.fr;22/06/1991;01/06/2013;CDI;LOG;Gestionnaire stocks;Employé N2;2001.29;1.0;17.2;3.8;1064;COLLABORATEUR;CAP/BEP;ERP|CACES|WMS;
1069;MOREAU;Stephane;s.moreau@entreprise.fr;04/11/1975;01/06/2018;CDI;LOG;Coordinateurtrice transport;Cadre confirmé;3787.14;0.8;17.0;0.0;1061;COLLABORATEUR;Bac+2;WMS|Supply Chain|SST|Gestion des stocks|Excel;
1070;PERRIN;Manon;m.perrin@entreprise.fr;12/02/1972;01/06/2022;CDI;LOG;Cheffe d'entrepôt;Cadre confirmé;4077.73;1.0;2.3;1.8;1064;COLLABORATEUR;Bac+2;Transport|WMS|Supply Chain|Excel|Gestion des stocks;
1071;MOREL;Emma;e.morel@entreprise.fr;28/03/1978;01/10/2009;CDI;LOG;Agent logistique;TAM N1;2462.9;1.0;1.7;5.9;1061;COLLABORATEUR;CAP/BEP;Transport|Logistique|SST;
1072;DUPONT;Philippe;p.dupont@entreprise.fr;05/01/1977;01/10/2010;CDI;LOG;Cheffe d'entrepôt;Cadre;3351.18;1.0;2.0;3.5;1061;COLLABORATEUR;Bac+2;SST|CACES|Gestion des stocks|ERP;
1073;LECOMTE;Aurelie;a.lecomte@entreprise.fr;22/09/1980;01/01/2014;CDI;LOG;Responsable logistique;Cadre confirmé;2084.55;0.5;24.6;0.0;1065;COLLABORATEUR;CAP/BEP;Logistique|Supply Chain|ERP;
1074;BERTRAND;Stephanie;s.bertrand@entreprise.fr;14/12/1993;01/03/2013;CDI;LOG;Préparateurtrice de commandes;Employé N2;1794.67;1.0;17.6;4.0;1061;COLLABORATEUR;Bac+3;ERP|CACES|SST|Excel;
1075;BERNARD;Lea;l.bernard@entreprise.fr;13/10/1991;01/11/2020;CDI;LOG;Gestionnaire stocks;TAM N1;1175.31;0.5;1.4;0.0;1065;COLLABORATEUR;CAP/BEP;Gestion des stocks|SST|CACES|Excel;
1076;LECOMTE;Pierre;p.lecomte@entreprise.fr;03/09/1977;01/05/2017;CDI;MKT;Directeurtrice marketing;Cadre dirigeant;6164.53;1.0;4.6;6.2;1094;MANAGER;Bac+3;Google Ads|Canva|CRM|Adobe Suite|Inbound Marketing;
1077;DURAND;Camille;c.durand@entreprise.fr;25/03/1997;01/03/2016;CDI;MKT;Cheffe de produit;TAM N3;3400.79;1.0;14.9;3.7;1094;MANAGER;Bac+5;Analyse de données|Inbound Marketing|CRM|Anglais|Adobe Suite;
1078;ROBERT;Chloe;c.robert@entreprise.fr;02/10/1973;01/09/2024;CDD;MKT;Community Manager;Cadre confirmé;4246.83;1.0;1.1;0.5;1077;COLLABORATEUR;Bac+5;Google Ads|CRM|Canva;28/03/2025
1079;NICOLAS;Chloe;c.nicolas@entreprise.fr;05/09/1990;01/08/2009;CDI;MKT;Responsable digital;Cadre;1694.95;0.5;22.5;0.0;1076;COLLABORATEUR;Bac+5;Google Ads|Adobe Suite|SEO|Anglais|Canva;
1080;ROBIN;Jean;j.robin@entreprise.fr;14/07/1987;01/11/2015;CDI;MKT;Graphiste;TAM N3;3184.29;1.0;19.4;5.2;1076;COLLABORATEUR;Bac+3;Google Ads|CRM|Adobe Suite|Analyse de données;
1081;RICHARD;Nathalie;n.richard@entreprise.fr;21/05/2003;13/11/2025;Stage;MKT;Graphiste;Employé N1;881.4;1.0;3.1;0.0;1076;COLLABORATEUR;Bac+5;Inbound Marketing|Adobe Suite|Anglais|CRM|Réseaux sociaux;28/03/2026
1082;GARCIA;Elise;e.garcia@entreprise.fr;06/05/1986;01/06/2023;CDD;MKT;Community Manager;Cadre;3453.69;1.0;5.6;1.2;1076;COLLABORATEUR;Bac+5;Anglais|SEO|Inbound Marketing;28/06/2024
1083;BARON;Yannick;y.baron@entreprise.fr;06/03/1979;01/12/2010;CDI;MKT;Graphiste;Cadre;3630.75;1.0;10.3;5.4;1076;COLLABORATEUR;Bac+3;Réseaux sociaux|Analyse de données|Google Ads|Anglais;
1084;CHEVALIER;Isabelle;i.chevalier@entreprise.fr;25/08/1979;01/07/2014;CDI;MKT;Cheffe de produit;Cadre confirmé;2206.66;0.5;10.5;0.0;1076;COLLABORATEUR;Bac+3;Adobe Suite|Réseaux sociaux|SEO;
1085;FONTAINE;Benoit;b.fontaine@entreprise.fr;03/05/1978;01/05/2010;CDI;MKT;Graphiste;Cadre;2911.32;0.8;12.8;0.0;1077;COLLABORATEUR;Bac+5;Canva|Analyse de données|Adobe Suite;
1086;PETIT;Lea;l.petit@entreprise.fr;12/02/1990;01/01/2023;CDD;JUR;Paralégale;TAM N3;3388.25;1.0;5.6;5.2;1089;COLLABORATEUR;Bac+5;Droit des contrats|Droit des affaires|RGPD;28/01/2024
1087;LACROIX;Stephanie;s.lacroix@entreprise.fr;09/01/1977;01/03/2023;CDD;JUR;Paralégale;Cadre;3992.95;1.0;3.8;3.4;1089;COLLABORATEUR;Bac+5;Droit des affaires|Droit des contrats|Rédaction juridique;28/09/2024
1088;GUERIN;Lea;l.guerin@entreprise.fr;01/09/1997;01/10/2023;CDI;JUR;Paralégale;TAM N2;2617.26;1.0;0.7;3.4;1089;COLLABORATEUR;Bac+5;Rédaction juridique|RGPD|Droit social;
1089;FONTAINE;Pauline;p.fontaine@entreprise.fr;28/07/1965;01/01/2024;CDD;JUR;Directeurtrice juridique;Cadre dirigeant;5148.63;0.8;1.1;0.0;1094;MANAGER;Bac+5;Droit des contrats|Droit des affaires|Droit social|Rédaction juridique;28/01/2025
1090;HENRY;Stephanie;s.henry@entreprise.fr;27/06/1995;01/03/2023;CDI;JUR;Juriste contrats;TAM N2;2935.34;1.0;4.3;7.8;1089;COLLABORATEUR;Bac+5;Droit social|Anglais juridique|Droit des contrats|Droit des affaires|Rédaction juridique;
1091;LEFEVRE;Isabelle;i.lefevre@entreprise.fr;17/05/1975;01/09/2017;CDI;DIR;PDG;Cadre dirigeant;5850.4;1.0;0.7;5.2;;RH_ADMIN;Bac+5;Gestion de projet|Management|Excel|Anglais;
1092;FONTAINE;Helene;h.fontaine@entreprise.fr;16/03/1988;01/06/2021;CDI;DIR;Assistante de direction;TAM N2;2986.11;1.0;5.5;6.4;1094;COLLABORATEUR;Bac+3;Management|PowerPoint|Anglais|Stratégie;
1093;DURAND;Sebastien;s.durand@entreprise.fr;20/08/1974;01/03/2018;CDI;DIR;PDG;Cadre dirigeant;6099.9;1.0;6.6;0.3;;RH_ADMIN;Bac+5;PowerPoint|Excel|Management|Anglais|Communication;
1094;PERRIN;Francois;f.perrin@entreprise.fr;05/01/1979;01/04/2007;CDI;DIR;Directeurtrice général;Cadre dirigeant;6202.25;1.0;9.2;3.1;;MANAGER;Bac+3;Anglais|Stratégie|PowerPoint;
1095;FRANCOIS;Francois;f.francois@entreprise.fr;11/07/1976;01/04/2013;CDI;DIR;PDG;Cadre dirigeant;6412.12;1.0;0.6;1.5;;RH_ADMIN;Bac+3;Anglais|Management|Excel|Gestion de projet;
1096;MATHIEU;Maxime;m.mathieu@entreprise.fr;28/03/1978;01/08/2022;Freelance;ACHAT;Responsable sourcing;Cadre;3439.75;1.0;5.5;8.0;1094;MANAGER;Bac+5;Excel|Analyse des coûts|Négociation|Gestion fournisseurs|SAP;
1097;SIMON;Benoit;b.simon@entreprise.fr;08/03/1984;01/01/2020;CDI;ACHAT;Acheteuruse;Employé N3;2055.86;1.0;8.1;3.7;1098;COLLABORATEUR;Bac+3;ERP|Négociation|SAP|Sourcing|Gestion fournisseurs;
1098;MULLER;Emmanuel;e.muller@entreprise.fr;15/08/1967;01/06/2021;CDI;ACHAT;Directeurtrice achats;Cadre dirigeant;5452.49;1.0;8.8;4.4;1094;MANAGER;Bac+3;Anglais|Gestion fournisseurs|Négociation;
1099;LAURENT;Pauline;p.laurent@entreprise.fr;17/06/1985;01/02/2014;CDI;ACHAT;Responsable sourcing;TAM N3;2971.54;1.0;15.9;4.4;1096;COLLABORATEUR;Bac+3;Gestion fournisseurs|Analyse des coûts|Anglais|Négociation|ERP;
1100;GARCIA;Emma;e.garcia@entreprise.fr;21/01/1999;01/09/2024;Alternance;ACHAT;Responsable sourcing;Employé N1;1005.4;1.0;5.7;0.0;1098;COLLABORATEUR;Bac+3;Gestion fournisseurs|Excel|SAP|Sourcing;
`````

## `src/test/recette-gta.test.ts`

`````ts
// Recette minimale du socle GTA (cahier des charges, §5.5), jouée sur le vrai fichier CSV fictif.
// Ce test vérifie les règles métier. Les écrans, la base et la connexion se testent à la main
// (voir le plan de recette).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { analyserCsv, decoderTexte, remplacerLigne } from "@/lib/collaborateurs/import-csv";
import type { Collaborateur } from "@/lib/collaborateurs/types";
import {
  creerBrouillon,
  demandesATraiter,
  envoyer,
  valider,
  type Absence,
} from "@/lib/absences/demandes";
import {
  creerOrganigramme,
  peutTraiterDemande,
  peutVoirFiche,
  type Utilisateur,
} from "@/lib/droits";

// Chemin depuis la racine du projet (les tests sont lancés depuis la racine).
const fichier = readFileSync(resolve(process.cwd(), "src/test/fixtures/collaborateurs-cdc.csv"));
const resultat = analyserCsv(decoderTexte(new Uint8Array(fichier)));
const parId = new Map(resultat.collaborateurs.map((c) => [c.id, c]));
const organigramme = creerOrganigramme(resultat.collaborateurs);

function personne(id: string): Collaborateur {
  const c = parId.get(id);
  if (!c) throw new Error(`Collaborateur ${id} absent de l'import`);
  return c;
}
const utilisateur = (id: string): Utilisateur => ({ id, profil: personne(id).profilAcces });

describe("Recette GTA du cahier des charges (§5.5)", () => {
  // État partagé entre les étapes, comme dans la démonstration.
  let demande: Absence;
  let soldes = { soldeCp: 0, soldeRtt: 0 };

  it("1. le RH_ADMIN importe le CSV fourni : rapport d'import correct", () => {
    expect(resultat.colonnesManquantes).toEqual([]);
    expect(resultat.totalLignes).toBe(100);
    expect(resultat.collaborateurs).toHaveLength(98);
    expect(resultat.lignesRejetees).toBe(2);
    expect(resultat.erreurs.map((e) => [e.ligne, e.colonne])).toEqual([
      [39, "email"],
      [101, "email"],
    ]);
    expect(resultat.avertissements).toEqual([]);
    expect(personne("1001").niveauClassification).toBe("Employé N3"); // accents lus correctement
    expect(personne("1091").profilAcces).toBe("RH_ADMIN");
    // Les 2 personnes non importées sont identifiées, avec la ligne qui a déjà leur e-mail.
    expect(resultat.rejets.map((r) => r.identite)).toEqual([
      "Marine MULLER (1038)",
      "Emma GARCIA (1100)",
    ]);
    expect(resultat.rejets[0]?.problemes[0]?.message).toMatch(/déjà utilisé ligne 26 \(/);
  });

  it("1 bis. après correction à la main des 2 e-mails, les 100 collaborateurs sont importables", () => {
    // Décision de l'équipe (02/12/2026) : Marine MULLER → ma.muller@, Emma GARCIA → em.garcia@
    let texte = decoderTexte(new Uint8Array(fichier));
    for (const [ligne, email] of [
      [39, "ma.muller@entreprise.fr"],
      [101, "em.garcia@entreprise.fr"],
    ] as const) {
      const rejet = analyserCsv(texte).rejets.find((r) => r.ligne === ligne);
      texte = remplacerLigne(texte, ligne, { ...rejet!.valeurs!, email });
    }
    const corrige = analyserCsv(texte);
    expect(corrige.collaborateurs).toHaveLength(100);
    expect(corrige.rejets).toEqual([]);
    expect(corrige.avertissements).toEqual([]);
    const emails = new Map(corrige.collaborateurs.map((c) => [c.id, c.email]));
    expect(emails.get("1038")).toBe("ma.muller@entreprise.fr");
    expect(emails.get("1100")).toBe("em.garcia@entreprise.fr");
    expect(emails.get("1025")).toBe(resultat.collaborateurs.find((c) => c.id === "1025")?.email); // Mickael inchangé
  });

  it("2. un COLLABORATEUR pose 3 jours de CP : durée calculée, « En attente », solde inchangé", () => {
    const manon = personne("1052");
    soldes = { soldeCp: manon.soldeCp, soldeRtt: manon.soldeRtt };
    expect(soldes.soldeCp).toBe(16.2);

    const brouillon = creerBrouillon({
      id: "A1",
      idCollaborateur: manon.id,
      type: "CP",
      dateDebut: "2027-01-18",
      momentDebut: "MATIN",
      dateFin: "2027-01-20",
      momentFin: "SOIR",
      commentaire: "",
    });
    expect(brouillon.ok).toBe(true);
    if (!brouillon.ok) return;

    const envoi = envoyer(brouillon.valeur, { soldes, autresAbsences: [] });
    expect(envoi.ok).toBe(true);
    if (!envoi.ok) return;
    demande = envoi.valeur;

    expect(demande.duree).toBe(3);
    expect(demande.statut).toBe("EN_ATTENTE");
    expect(soldes.soldeCp).toBe(16.2);
  });

  it("3. son MANAGER voit la demande à traiter, un autre manager non", () => {
    const aTraiter = (id: string) =>
      demandesATraiter(utilisateur(id), [demande], parId).map((a) => a.id);
    expect(personne("1052").idManager).toBe("1043");
    expect(aTraiter("1043")).toEqual(["A1"]);
    expect(aTraiter("1046")).toEqual([]);
    expect(aTraiter("1052")).toEqual([]);
  });

  it("4. le MANAGER valide : le solde CP diminue de 3 jours, une seule fois", () => {
    expect(peutTraiterDemande(utilisateur("1043"), personne("1052"))).toBe(true);
    const validation = valider(demande, {
      soldes,
      autresAbsences: [],
      par: "1043",
      le: "2027-01-13T10:00:00Z",
    });
    expect(validation.ok).toBe(true);
    if (!validation.ok) return;
    expect(validation.valeur.absence.statut).toBe("VALIDEE");
    expect(validation.valeur.soldes.soldeCp).toBe(13.2);

    const doubleClic = valider(validation.valeur.absence, {
      soldes: validation.valeur.soldes,
      autresAbsences: [],
      par: "1043",
      le: "2027-01-13T10:00:01Z",
    });
    expect(doubleClic.ok).toBe(false);
  });

  it("5. le COLLABORATEUR ne peut pas ouvrir la fiche d'un collègue", () => {
    const manon = utilisateur("1052");
    expect(peutVoirFiche(manon, personne("1052"), organigramme)).toBe(true);
    expect(peutVoirFiche(manon, personne("1055"), organigramme)).toBe(false); // collègue de la même équipe
    expect(peutVoirFiche(manon, personne("1043"), organigramme)).toBe(false); // son propre manager
    // Les managers voient toute leur hiérarchie, jamais l'équipe d'un autre manager.
    expect(peutVoirFiche(utilisateur("1043"), personne("1052"), organigramme)).toBe(true);
    expect(peutVoirFiche(utilisateur("1094"), personne("1052"), organigramme)).toBe(true); // N+2
    expect(peutVoirFiche(utilisateur("1046"), personne("1052"), organigramme)).toBe(false);
  });
});
`````


---

# Partie B — fichiers existants à fusionner (ne pas coller à la place)

## `README.md`

**But :** Ajoute deux notes : les comptes administrateurs réels restent uniquement dans Lovable ; la page /simulation est réservée au mode développement.

`````diff
--- github/README.md
+++ claude/README.md
@@ -26,3 +26,21 @@
 npm i
 npm run dev
 ```
+
+## Comptes administrateurs et mots de passe
+
+Les comptes administrateurs qui ont reçu des autorisations sont ceux de vraies personnes, les membres de l'équipe. Ils sont stockés uniquement dans Lovable Cloud, avec leurs mots de passe. Ils ne figurent ni dans ce dépôt, ni dans le code, ni dans les prompts.
+
+Pour respecter le RGPD, ces comptes ne sont jamais copiés dans Claude Code, ni dans un autre outil d'IA. Le code n'en a pas besoin : il fonctionne avec les comptes fictifs du CSV.
+
+- Pour les tests et la démonstration, utilisez uniquement les comptes fictifs du CSV, par exemple i.lefevre@entreprise.fr (RH_ADMIN), a.garcia@entreprise.fr (MANAGER) et m.rousseau@entreprise.fr (COLLABORATEUR).
+- Le mot de passe de démonstration est enregistré dans les secrets de Lovable, sous le nom `MOT_DE_PASSE_DEMO`. Il n'est jamais écrit dans le code.
+- Les comptes réels seront supprimés avant l'envoi des livrables, le 10 janvier 2027. Seuls les comptes fictifs resteront.
+
+## Simulation de la recette GTA (développement uniquement)
+
+La page `/simulation` rejoue la recette du cahier des charges (§5.5) avec le CSV fictif de `src/test/fixtures/` et les vraies règles de `src/lib`. Elle ne nécessite ni base de données ni connexion : un bouton permet de choisir le compte simulé.
+
+- Elle fonctionne uniquement en mode développement (`npm run dev`, puis http://localhost:8080/simulation).
+- Sur l'application publiée, elle répond « page introuvable » et le CSV de test n'est pas publié. Sinon, n'importe qui pourrait se faire passer pour un RH_ADMIN et télécharger les salaires.
+- La même recette est vérifiée automatiquement par `npm test`, dans `src/test/recette-gta.test.ts`.
`````

## `src/lib/config.ts`

**But :** Nom de la solution « RHéunis » (APP_NAME) et libellés des services IT, COMPTA, VENTES, JUR, ACHAT.

`````diff
--- github/src/lib/config.ts
+++ claude/src/lib/config.ts
@@ -1,5 +1,5 @@
 // Réglages généraux de l'application (nom, entreprise fictive, libellés des services).
-export const APP_NAME = "Équipage";
+export const APP_NAME = "RHéunis";
 export const ENTREPRISE = "Atelier Norde";
 
 /** Libellés lisibles des codes service. Un code inconnu s'affiche tel quel. */
@@ -12,6 +12,12 @@
   SI: "Systèmes d'information",
   PROD: "Production",
   LOG: "Logistique",
+  // Codes du fichier CSV fourni par l'enseignant
+  IT: "Informatique",
+  COMPTA: "Comptabilité",
+  VENTES: "Ventes",
+  JUR: "Juridique",
+  ACHAT: "Achats",
 };
 
 export function libelleService(code: string) {
`````

## `src/lib/collaborateurs/types.ts`

**But :** Colonnes facultatives du CSV (COLONNES_FACULTATIVES) et champs niveauFormation, competencesCles, dateFinContrat.

`````diff
--- github/src/lib/collaborateurs/types.ts
+++ claude/src/lib/collaborateurs/types.ts
@@ -27,8 +27,15 @@
 ] as const;
 export type ColonneCsv = (typeof COLONNES_CSV)[number];
 
+/** Colonnes facultatives : l'import n'est pas refusé si elles manquent. */
+export const COLONNES_FACULTATIVES = [
+  "niveau_formation",
+  "competences_cles",
+  "date_fin_contrat",
+] as const;
+
 export interface Collaborateur {
-  id: string;
+  id: string; // entier positif écrit en chiffres, ex. "1042"
   nom: string;
   prenom: string;
   email: string;
@@ -44,4 +51,7 @@
   soldeRtt: number; // en jours
   idManager: string | null;
   profilAcces: ProfilAcces;
+  niveauFormation: string | null;
+  competencesCles: string[]; // « Excel|SIRH » devient ["Excel", "SIRH"]
+  dateFinContrat: string | null; // AAAA-MM-JJ, pour les CDD et les stages
 }
`````

## `src/lib/collaborateurs/import-csv.ts`

**But :** Règles du CDC §4.2 : identifiants entiers, identifiant ou e-mail en double rejeté avec la ligne d'origine, manager introuvable = avertissement, colonnes facultatives, lignes mal formées, numéros de ligne réels, détail des rejets (pour la correction à la main).

`````diff
--- github/src/lib/collaborateurs/import-csv.ts
+++ claude/src/lib/collaborateurs/import-csv.ts
@@ -1,4 +1,4 @@
-// Lecture et vérification du fichier CSV des collaborateurs.
+// Lecture et vérification du fichier CSV des collaborateurs (cahier des charges, §4.2).
 // Chaque ligne est contrôlée : les lignes en erreur sont écartées, les autres sont importées.
 import Papa from "papaparse";
 import {
@@ -16,12 +16,22 @@
   message: string;
 }
 
+/** Une personne du fichier qui ne sera pas importée, avec les raisons, pour l'afficher et la corriger. */
+export interface LigneRejetee {
+  ligne: number;
+  identite: string; // ex. « Marine MULLER (1038) », ou « Ligne 39 » si le nom est illisible
+  valeurs: Record<string, string> | null; // valeurs lues par colonne ; null si la ligne est mal découpée
+  problemes: Probleme[];
+}
+
 export interface ResultatImport {
   collaborateurs: Collaborateur[];
   erreurs: Probleme[];
   avertissements: Probleme[];
   colonnesManquantes: string[];
-  totalLignes: number;
+  totalLignes: number; // lignes de données non vides
+  lignesRejetees: number; // une ligne avec plusieurs erreurs compte une seule fois
+  rejets: LigneRejetee[]; // détail de chaque ligne rejetée, dans l'ordre du fichier
 }
 
 /* ---------- Petites fonctions de conversion ---------- */
@@ -32,7 +42,7 @@
     .trim()
     .toLowerCase()
     .normalize("NFD")
-    .replace(/[\u0300-\u036f]/g, "")
+    .replace(/[̀-ͯ]/g, "")
     .replace(/[\s-]+/g, "_");
 }
 
@@ -69,6 +79,15 @@
   return d.toISOString().slice(0, 10);
 }
 
+/** Identifiant : entier positif. "01042" devient "1042" ; renvoie null sinon. */
+export function parseIdentifiant(valeur: string): string | null {
+  const v = valeur.trim();
+  if (!/^\d+$/.test(v)) return null;
+  const n = Number(v);
+  if (n <= 0 || !Number.isSafeInteger(n)) return null;
+  return String(n);
+}
+
 /** "cdi" ou "Cdi" → "CDI". */
 export function normaliserTypeContrat(valeur: string): TypeContrat | null {
   const v = valeur.trim().toLowerCase();
@@ -77,141 +96,307 @@
 
 /** "rh admin" ou "Rh_Admin" → "RH_ADMIN". */
 export function normaliserProfil(valeur: string): ProfilAcces | null {
-  const v = valeur.trim().toUpperCase().replace(/[\s-]+/g, "_");
+  const v = valeur
+    .trim()
+    .toUpperCase()
+    .replace(/[\s-]+/g, "_");
   return PROFILS_ACCES.find((p) => p === v) ?? null;
 }
 
 const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
 
+/** Colonnes qui ne peuvent pas être vides (id_manager est vide pour la direction). */
+const OBLIGATOIRES_NON_VIDES = COLONNES_CSV.filter((c) => c !== "id_manager");
+
 /* ---------- Analyse complète du fichier ---------- */
 
 export function analyserCsv(texte: string): ResultatImport {
-  const resultat = Papa.parse<Record<string, string>>(texte.replace(/^\uFEFF/, ""), {
-    header: true,
-    skipEmptyLines: "greedy",
-    transformHeader: normaliserEntete,
+  // Sans en-tête automatique : chaque élément de `lignes` correspond à une ligne du fichier,
+  // vides comprises, ce qui donne le vrai numéro de ligne (index + 1).
+  // Limite : un champ entre guillemets contenant un retour à la ligne décale la numérotation.
+  const lecture = Papa.parse<string[]>(texte.replace(/^\uFEFF/, ""), {
+    header: false,
+    skipEmptyLines: false,
+    delimitersToGuess: [";", ","],
   });
-
-  const entetes = resultat.meta.fields ?? [];
+  const lignes = lecture.data;
+  const entetes = (lignes[0] ?? []).map(normaliserEntete);
   const colonnesManquantes = COLONNES_CSV.filter((c) => !entetes.includes(c));
-  const lignes = resultat.data;
+  const estVide = (cellules: string[]) => cellules.every((c) => c.trim() === "");
+  const totalLignes = lignes.slice(1).filter((l) => !estVide(l)).length;
 
   if (colonnesManquantes.length > 0) {
-    return { collaborateurs: [], erreurs: [], avertissements: [], colonnesManquantes, totalLignes: lignes.length };
+    return {
+      collaborateurs: [],
+      erreurs: [],
+      avertissements: [],
+      colonnesManquantes,
+      totalLignes,
+      lignesRejetees: 0,
+      rejets: [],
+    };
   }
 
+  // Lignes que la lecture n'a pas su découper correctement (guillemets mal fermés…).
+  const lignesMalFormees = new Map<number, string>();
+  lecture.errors.forEach((e) => {
+    if (e.row !== undefined && e.row > 0 && e.type === "Quotes") {
+      lignesMalFormees.set(e.row, "Ligne mal formée : guillemets mal fermés");
+    }
+  });
+
   const erreurs: Probleme[] = [];
   const avertissements: Probleme[] = [];
-  const collaborateurs: Collaborateur[] = [];
-  const idsVus = new Set<string>();
-  const emailsVus = new Set<string>();
-
-  lignes.forEach((brute, index) => {
-    const ligne = index + 2;
-    const val = (c: string) => (brute[c] ?? "").trim();
+  const rejets: LigneRejetee[] = [];
+  const acceptes: { collaborateur: Collaborateur; ligne: number }[] = [];
+  // Pour chaque identifiant et e-mail déjà accepté : la ligne et la personne concernées.
+  const idsAcceptes = new Map<string, string>();
+  const emailsAcceptes = new Map<string, string>();
+  const rejeter = (
+    ligne: number,
+    identite: string,
+    valeurs: LigneRejetee["valeurs"],
+    problemes: Probleme[],
+  ) => {
+    erreurs.push(...problemes);
+    rejets.push({ ligne, identite, valeurs, problemes });
+  };
+
+  lignes.forEach((cellules, index) => {
+    if (index === 0 || estVide(cellules)) return;
+    const ligne = index + 1;
+
+    const malFormee = lignesMalFormees.get(index);
+    if (malFormee) {
+      rejeter(ligne, `Ligne ${ligne}`, null, [{ ligne, message: malFormee }]);
+      return;
+    }
+    if (cellules.length !== entetes.length) {
+      const message = `Nombre de colonnes incorrect : ${cellules.length} au lieu de ${entetes.length}`;
+      rejeter(ligne, `Ligne ${ligne}`, null, [{ ligne, message }]);
+      return;
+    }
+
+    const val = (c: string) => {
+      const i = entetes.indexOf(c);
+      return i === -1 ? "" : (cellules[i] ?? "").trim();
+    };
     const erreursLigne: Probleme[] = [];
-    const erreur = (colonne: string, message: string) => erreursLigne.push({ ligne, colonne, message });
+    const erreur = (colonne: string, message: string) =>
+      erreursLigne.push({ ligne, colonne, message });
 
-    const id = val("id_collaborateur");
-    if (!id) erreur("id_collaborateur", "Identifiant manquant");
-    else if (idsVus.has(id)) erreur("id_collaborateur", `Identifiant « ${id} » en double`);
-
-    const nom = val("nom");
-    const prenom = val("prenom");
-    if (!nom) erreur("nom", "Nom manquant");
-    if (!prenom) erreur("prenom", "Prénom manquant");
+    const vides = new Set<string>(OBLIGATOIRES_NON_VIDES.filter((c) => val(c) === ""));
+    vides.forEach((c) => erreur(c, "Valeur obligatoire manquante"));
+    // Contrôle de format seulement quand la valeur est renseignée (sinon l'erreur est déjà notée).
+    const renseigne = (c: string) => !vides.has(c);
+
+    const id = parseIdentifiant(val("id_collaborateur"));
+    if (renseigne("id_collaborateur")) {
+      if (!id)
+        erreur(
+          "id_collaborateur",
+          `Identifiant « ${val("id_collaborateur")} » invalide (entier positif attendu)`,
+        );
+      else if (idsAcceptes.has(id))
+        erreur("id_collaborateur", `Identifiant « ${id} » déjà utilisé ${idsAcceptes.get(id)}`);
+    }
 
     const email = val("email").toLowerCase();
-    if (!EMAIL_REGEX.test(email)) erreur("email", `Adresse e-mail invalide « ${val("email")} »`);
+    if (renseigne("email")) {
+      if (!EMAIL_REGEX.test(email)) erreur("email", `Adresse e-mail invalide « ${val("email")} »`);
+      else if (emailsAcceptes.has(email))
+        erreur("email", `E-mail « ${email} » déjà utilisé ${emailsAcceptes.get(email)}`);
+    }
 
     const dateNaissance = parseDate(val("date_naissance"));
-    if (!dateNaissance) erreur("date_naissance", `Date invalide « ${val("date_naissance")} »`);
+    if (renseigne("date_naissance") && !dateNaissance) {
+      erreur(
+        "date_naissance",
+        `Date invalide « ${val("date_naissance")} » (AAAA-MM-JJ ou JJ/MM/AAAA)`,
+      );
+    }
     const dateEmbauche = parseDate(val("date_embauche"));
-    if (!dateEmbauche) erreur("date_embauche", `Date invalide « ${val("date_embauche")} »`);
+    if (renseigne("date_embauche") && !dateEmbauche) {
+      erreur(
+        "date_embauche",
+        `Date invalide « ${val("date_embauche")} » (AAAA-MM-JJ ou JJ/MM/AAAA)`,
+      );
+    }
     if (dateNaissance && dateEmbauche && dateEmbauche <= dateNaissance) {
       erreur("date_embauche", "La date d'embauche est avant la date de naissance");
     }
 
     const typeContrat = normaliserTypeContrat(val("type_contrat"));
-    if (!typeContrat) {
-      erreur("type_contrat", `Contrat « ${val("type_contrat")} » inconnu (attendu : ${TYPES_CONTRAT.join(", ")})`);
+    if (renseigne("type_contrat") && !typeContrat) {
+      erreur(
+        "type_contrat",
+        `Contrat « ${val("type_contrat")} » inconnu (attendu : ${TYPES_CONTRAT.join(", ")})`,
+      );
     }
 
-    const codeService = val("code_service").toUpperCase();
-    if (!codeService) erreur("code_service", "Code service manquant");
-
-    const intitulePoste = val("intitule_poste");
-    if (!intitulePoste) erreur("intitule_poste", "Intitulé de poste manquant");
-
     const salaire = parseNombre(val("salaire_brut_mensuel"));
-    if (salaire === null || salaire < 0) erreur("salaire_brut_mensuel", `Salaire invalide « ${val("salaire_brut_mensuel")} »`);
+    if (renseigne("salaire_brut_mensuel") && (salaire === null || salaire < 0)) {
+      erreur("salaire_brut_mensuel", `Salaire invalide « ${val("salaire_brut_mensuel")} »`);
+    }
 
     const taux = parseTauxTemps(val("taux_temps_travail"));
-    if (taux === null) erreur("taux_temps_travail", `Taux invalide « ${val("taux_temps_travail")} » (entre 1 et 100 %)`);
+    if (renseigne("taux_temps_travail") && taux === null) {
+      erreur(
+        "taux_temps_travail",
+        `Taux invalide « ${val("taux_temps_travail")} » (entre 1 et 100 %)`,
+      );
+    }
 
-    const soldeCp = val("solde_cp") === "" ? 0 : parseNombre(val("solde_cp"));
-    if (soldeCp === null) erreur("solde_cp", `Solde CP invalide « ${val("solde_cp")} »`);
-    const soldeRtt = val("solde_rtt") === "" ? 0 : parseNombre(val("solde_rtt"));
-    if (soldeRtt === null) erreur("solde_rtt", `Solde RTT invalide « ${val("solde_rtt")} »`);
+    const soldeCp = parseNombre(val("solde_cp"));
+    if (renseigne("solde_cp") && (soldeCp === null || soldeCp < 0)) {
+      erreur("solde_cp", `Solde CP invalide « ${val("solde_cp")} » (nombre positif attendu)`);
+    }
+    const soldeRtt = parseNombre(val("solde_rtt"));
+    if (renseigne("solde_rtt") && (soldeRtt === null || soldeRtt < 0)) {
+      erreur("solde_rtt", `Solde RTT invalide « ${val("solde_rtt")} » (nombre positif attendu)`);
+    }
+
+    const idManager = val("id_manager") === "" ? null : parseIdentifiant(val("id_manager"));
+    if (val("id_manager") !== "" && !idManager) {
+      erreur(
+        "id_manager",
+        `Identifiant de manager « ${val("id_manager")} » invalide (entier positif attendu)`,
+      );
+    }
 
     const profil = normaliserProfil(val("profil_acces"));
-    if (!profil) {
-      erreur("profil_acces", `Profil « ${val("profil_acces")} » inconnu (attendu : ${PROFILS_ACCES.join(", ")})`);
+    if (renseigne("profil_acces") && !profil) {
+      erreur(
+        "profil_acces",
+        `Profil « ${val("profil_acces")} » inconnu (attendu : ${PROFILS_ACCES.join(", ")})`,
+      );
+    }
+
+    const dateFinContrat =
+      val("date_fin_contrat") === "" ? null : parseDate(val("date_fin_contrat"));
+    if (val("date_fin_contrat") !== "" && !dateFinContrat) {
+      erreur(
+        "date_fin_contrat",
+        `Date invalide « ${val("date_fin_contrat")} » (AAAA-MM-JJ ou JJ/MM/AAAA)`,
+      );
     }
 
     if (erreursLigne.length > 0) {
-      erreurs.push(...erreursLigne);
+      const valeurs = Object.fromEntries(entetes.map((h, i) => [h, (cellules[i] ?? "").trim()]));
+      const nomComplet = [val("prenom"), val("nom")].filter(Boolean).join(" ");
+      const identite = nomComplet
+        ? `${nomComplet}${val("id_collaborateur") ? ` (${val("id_collaborateur")})` : ""}`
+        : `Ligne ${ligne}`;
+      rejeter(ligne, identite, valeurs, erreursLigne);
       return;
     }
 
-    if (emailsVus.has(email)) {
-      avertissements.push({ ligne, colonne: "email", message: `E-mail « ${email} » déjà utilisé par un autre collaborateur` });
+    if ((typeContrat === "CDD" || typeContrat === "Stage") && !dateFinContrat) {
+      avertissements.push({
+        ligne,
+        colonne: "date_fin_contrat",
+        message: `${typeContrat} sans date de fin de contrat`,
+      });
     }
-    idsVus.add(id);
-    emailsVus.add(email);
 
-    collaborateurs.push({
-      id,
-      nom,
-      prenom,
-      email,
-      dateNaissance: dateNaissance!,
-      dateEmbauche: dateEmbauche!,
-      typeContrat: typeContrat!,
-      codeService,
-      intitulePoste,
-      niveauClassification: val("niveau_classification"),
-      salaireBrutMensuel: salaire!,
-      tauxTempsTravail: taux!,
-      soldeCp: soldeCp!,
-      soldeRtt: soldeRtt!,
-      idManager: val("id_manager") || null,
-      profilAcces: profil!,
+    const reference = `ligne ${ligne} (${val("prenom")} ${val("nom")})`;
+    idsAcceptes.set(id!, reference);
+    emailsAcceptes.set(email, reference);
+    acceptes.push({
+      ligne,
+      collaborateur: {
+        id: id!,
+        nom: val("nom"),
+        prenom: val("prenom"),
+        email,
+        dateNaissance: dateNaissance!,
+        dateEmbauche: dateEmbauche!,
+        typeContrat: typeContrat!,
+        codeService: val("code_service").toUpperCase(),
+        intitulePoste: val("intitule_poste"),
+        niveauClassification: val("niveau_classification"),
+        salaireBrutMensuel: salaire!,
+        tauxTempsTravail: taux!,
+        soldeCp: soldeCp!,
+        soldeRtt: soldeRtt!,
+        idManager,
+        profilAcces: profil!,
+        niveauFormation: val("niveau_formation") || null,
+        competencesCles: val("competences_cles")
+          .split("|")
+          .map((c) => c.trim())
+          .filter(Boolean),
+        dateFinContrat,
+      },
     });
   });
 
-  // Vérifie que chaque manager existe bien dans le fichier.
-  const ids = new Set(collaborateurs.map((c) => c.id));
-  collaborateurs.forEach((c, i) => {
+  // Une fois toutes les lignes lues : chaque manager doit exister parmi les lignes acceptées.
+  // Sinon, le collaborateur est importé sans manager.
+  acceptes.forEach(({ collaborateur: c, ligne }) => {
     if (!c.idManager) return;
-    const ligne = lignes.findIndex((l) => (l["id_collaborateur"] ?? "").trim() === c.id) + 2 || i + 2;
     if (c.idManager === c.id) {
-      avertissements.push({ ligne, colonne: "id_manager", message: "Le collaborateur est indiqué comme son propre manager" });
-    } else if (!ids.has(c.idManager)) {
-      avertissements.push({ ligne, colonne: "id_manager", message: `Manager « ${c.idManager} » introuvable dans le fichier` });
+      avertissements.push({
+        ligne,
+        colonne: "id_manager",
+        message: "Indiqué comme son propre manager : importé sans manager",
+      });
+      c.idManager = null;
+    } else if (!idsAcceptes.has(c.idManager)) {
+      avertissements.push({
+        ligne,
+        colonne: "id_manager",
+        message: `Manager « ${c.idManager} » introuvable : importé sans manager`,
+      });
+      c.idManager = null;
     }
   });
 
   avertissements.sort((a, b) => a.ligne - b.ligne);
-  return { collaborateurs, erreurs, avertissements, colonnesManquantes: [], totalLignes: lignes.length };
+  return {
+    collaborateurs: acceptes.map((a) => a.collaborateur),
+    erreurs,
+    avertissements,
+    colonnesManquantes: [],
+    totalLignes,
+    lignesRejetees: rejets.length,
+    rejets,
+  };
 }
 
-/** Lit le fichier choisi : UTF-8 si possible, sinon l'encodage d'Excel (Windows-1252). */
-export async function lireFichierTexte(fichier: File): Promise<string> {
-  const buffer = await fichier.arrayBuffer();
+/**
+ * Correction à la main : renvoie le texte du fichier avec une ligne remplacée par de nouvelles valeurs
+ * (par colonne, avec les noms de colonnes normalisés). Les autres lignes, le séparateur et la numérotation
+ * ne changent pas : il suffit de relancer analyserCsv sur le résultat.
+ */
+export function remplacerLigne(
+  texte: string,
+  ligne: number,
+  valeurs: Record<string, string>,
+): string {
+  const lecture = Papa.parse<string[]>(texte.replace(/^\uFEFF/, ""), {
+    header: false,
+    skipEmptyLines: false,
+    delimitersToGuess: [";", ","],
+  });
+  const lignes = lecture.data;
+  const entetes = (lignes[0] ?? []).map(normaliserEntete);
+  if (ligne < 2 || ligne > lignes.length)
+    throw new Error(`Ligne ${ligne} introuvable dans le fichier`);
+  lignes[ligne - 1] = entetes.map((h) => valeurs[h] ?? "");
+  return Papa.unparse(lignes, { delimiter: lecture.meta.delimiter, newline: "\n" });
+}
+
+/** Décode le contenu du fichier : UTF-8 si possible, sinon l'encodage d'Excel (Windows-1252). */
+export function decoderTexte(octets: Uint8Array): string {
   try {
-    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
+    return new TextDecoder("utf-8", { fatal: true }).decode(octets);
   } catch {
-    return new TextDecoder("windows-1252").decode(buffer);
+    return new TextDecoder("windows-1252").decode(octets);
   }
 }
+
+/** Lit le fichier choisi dans la page d'import. */
+export async function lireFichierTexte(fichier: File): Promise<string> {
+  return decoderTexte(new Uint8Array(await fichier.arrayBuffer()));
+}
`````

## `src/lib/collaborateurs/import-csv.test.ts`

**But :** Tests des règles d'import ci-dessus.

`````diff
--- github/src/lib/collaborateurs/import-csv.test.ts
+++ claude/src/lib/collaborateurs/import-csv.test.ts
@@ -1,15 +1,43 @@
 import { describe, expect, it } from "vitest";
-import { analyserCsv, parseDate, parseNombre, parseTauxTemps } from "./import-csv";
-
-const ENTETE =
-  "id_collaborateur;nom;prenom;email;date_naissance;date_embauche;type_contrat;code_service;intitule_poste;niveau_classification;salaire_brut_mensuel;taux_temps_travail;solde_cp;solde_rtt;id_manager;profil_acces";
+import {
+  analyserCsv,
+  decoderTexte,
+  parseDate,
+  parseIdentifiant,
+  parseNombre,
+  parseTauxTemps,
+  remplacerLigne,
+} from "./import-csv";
+
+const COLONNES = [
+  "id_collaborateur",
+  "nom",
+  "prenom",
+  "email",
+  "date_naissance",
+  "date_embauche",
+  "type_contrat",
+  "code_service",
+  "intitule_poste",
+  "niveau_classification",
+  "salaire_brut_mensuel",
+  "taux_temps_travail",
+  "solde_cp",
+  "solde_rtt",
+  "id_manager",
+  "profil_acces",
+  "niveau_formation",
+  "competences_cles",
+  "date_fin_contrat",
+];
+const ENTETE = COLONNES.join(";");
 
 const ligne = (surcharges: Partial<Record<string, string>> = {}) => {
   const base: Record<string, string> = {
-    id_collaborateur: "C001",
-    nom: "Durand",
+    id_collaborateur: "1001",
+    nom: "DURAND",
     prenom: "Alice",
-    email: "alice.durand@exemple.fr",
+    email: "a.durand@exemple.fr",
     date_naissance: "1990-04-12",
     date_embauche: "2020-09-01",
     type_contrat: "CDI",
@@ -17,64 +45,207 @@
     intitule_poste: "Chargée RH",
     niveau_classification: "Cadre",
     salaire_brut_mensuel: "3200",
-    taux_temps_travail: "100",
+    taux_temps_travail: "1.0",
     solde_cp: "12,5",
     solde_rtt: "4",
     id_manager: "",
     profil_acces: "RH_ADMIN",
+    niveau_formation: "Bac+5",
+    competences_cles: "Excel|SIRH| Paie",
+    date_fin_contrat: "",
     ...surcharges,
   };
-  return ENTETE.split(";").map((c) => base[c]).join(";");
+  return COLONNES.map((c) => base[c]).join(";");
 };
+const csv = (...lignes: string[]) => [ENTETE, ...lignes].join("\n");
 
-describe("import CSV des collaborateurs", () => {
-  it("importe une ligne valide séparée par des points-virgules", () => {
-    const r = analyserCsv(`${ENTETE}\n${ligne()}`);
+describe("import CSV : formats acceptés", () => {
+  it("importe une ligne valide séparée par des points-virgules, avec les colonnes facultatives", () => {
+    const r = analyserCsv(csv(ligne()));
     expect(r.erreurs).toEqual([]);
+    expect(r.avertissements).toEqual([]);
     expect(r.collaborateurs).toHaveLength(1);
-    expect(r.collaborateurs[0]?.soldeCp).toBe(12.5);
+    expect(r.collaborateurs[0]).toMatchObject({
+      id: "1001",
+      soldeCp: 12.5,
+      tauxTempsTravail: 100,
+      niveauFormation: "Bac+5",
+      competencesCles: ["Excel", "SIRH", "Paie"],
+      dateFinContrat: null,
+    });
+  });
+
+  it("accepte aussi un fichier séparé par des virgules, avec des dates JJ/MM/AAAA", () => {
+    const texte = csv(ligne({ solde_cp: "12", date_naissance: "12/04/1990" })).replaceAll(";", ",");
+    const r = analyserCsv(texte);
+    expect(r.erreurs).toEqual([]);
+    expect(r.collaborateurs[0]?.dateNaissance).toBe("1990-04-12");
   });
 
-  it("accepte aussi un fichier séparé par des virgules", () => {
-    const csv = `${ENTETE.replaceAll(";", ",")}\n${ligne({ solde_cp: "12" }).replaceAll(";", ",")}`;
-    expect(analyserCsv(csv).collaborateurs).toHaveLength(1);
+  it("n'exige pas les colonnes facultatives", () => {
+    const sansFacultatives = COLONNES.slice(0, 16);
+    const texte = [sansFacultatives.join(";"), ligne().split(";").slice(0, 16).join(";")].join(
+      "\n",
+    );
+    const r = analyserCsv(texte);
+    expect(r.colonnesManquantes).toEqual([]);
+    expect(r.collaborateurs[0]?.competencesCles).toEqual([]);
   });
 
-  it("accepte les 5 types de contrat CDI, CDD, Alternance, Stage et Freelance", () => {
+  it("lit l'UTF-8 et, à défaut, l'encodage d'Excel (Windows-1252) sans abîmer les accents", () => {
+    expect(decoderTexte(new TextEncoder().encode("Employé"))).toBe("Employé");
+    expect(decoderTexte(new Uint8Array([0x45, 0x6d, 0x70, 0x6c, 0x6f, 0x79, 0xe9]))).toBe(
+      "Employé",
+    );
+  });
+
+  it("accepte les 5 types de contrat", () => {
     const types = ["CDI", "CDD", "Alternance", "Stage", "Freelance"];
-    const csv = [ENTETE, ...types.map((t, i) => ligne({ id_collaborateur: `C${i}`, email: `p${i}@x.fr`, type_contrat: t }))].join("\n");
-    expect(analyserCsv(csv).collaborateurs.map((c) => c.typeContrat)).toEqual(types);
+    const r = analyserCsv(
+      csv(
+        ...types.map((t, i) =>
+          ligne({
+            id_collaborateur: `${1001 + i}`,
+            email: `p${i}@x.fr`,
+            type_contrat: t,
+            date_fin_contrat: "2027-06-30",
+          }),
+        ),
+      ),
+    );
+    expect(r.collaborateurs.map((c) => c.typeContrat)).toEqual(types);
   });
+});
 
-  it("refuse un type de contrat inconnu", () => {
-    const r = analyserCsv(`${ENTETE}\n${ligne({ type_contrat: "Intérim" })}`);
+describe("import CSV : règles de rejet (ligne écartée, les autres importées)", () => {
+  it("refuse tout l'import si une colonne obligatoire manque", () => {
+    const r = analyserCsv("id_collaborateur;nom\n1001;DURAND");
+    expect(r.colonnesManquantes).toContain("email");
     expect(r.collaborateurs).toHaveLength(0);
+  });
+
+  it("rejette une valeur obligatoire vide, y compris classification et soldes", () => {
+    for (const colonne of ["nom", "niveau_classification", "solde_cp", "solde_rtt"]) {
+      const r = analyserCsv(csv(ligne({ [colonne]: "" })));
+      expect(r.collaborateurs).toHaveLength(0);
+      expect(r.erreurs[0]).toMatchObject({
+        ligne: 2,
+        colonne,
+        message: "Valeur obligatoire manquante",
+      });
+    }
+  });
+
+  it("exige des identifiants entiers positifs", () => {
+    expect(analyserCsv(csv(ligne({ id_collaborateur: "C001" }))).erreurs[0]?.colonne).toBe(
+      "id_collaborateur",
+    );
+    expect(analyserCsv(csv(ligne({ id_manager: "M12" }))).erreurs[0]?.colonne).toBe("id_manager");
+  });
+
+  it("rejette une date impossible en rappelant la valeur fautive", () => {
+    const r = analyserCsv(csv(ligne({ date_embauche: "2015-13-01" })));
+    expect(r.erreurs[0]?.message).toContain("2015-13-01");
+  });
+
+  it("rejette un contrat inconnu en rappelant les valeurs autorisées", () => {
+    const r = analyserCsv(csv(ligne({ type_contrat: "Interim" })));
     expect(r.erreurs[0]?.colonne).toBe("type_contrat");
+    expect(r.erreurs[0]?.message).toContain("CDI, CDD, Alternance, Stage, Freelance");
   });
 
   it("n'accepte que les profils RH_ADMIN, MANAGER et COLLABORATEUR", () => {
-    const ok = analyserCsv(`${ENTETE}\n${ligne({ profil_acces: "MANAGER" })}`);
-    const ko = analyserCsv(`${ENTETE}\n${ligne({ profil_acces: "DIRECTEUR" })}`);
-    expect(ok.collaborateurs).toHaveLength(1);
-    expect(ko.erreurs[0]?.colonne).toBe("profil_acces");
+    expect(analyserCsv(csv(ligne({ profil_acces: "MANAGER" }))).collaborateurs).toHaveLength(1);
+    expect(analyserCsv(csv(ligne({ profil_acces: "DIRECTEUR" }))).erreurs[0]?.colonne).toBe(
+      "profil_acces",
+    );
   });
 
-  it("signale les colonnes manquantes", () => {
-    const r = analyserCsv("id_collaborateur;nom\nC1;Durand");
-    expect(r.colonnesManquantes).toContain("email");
-    expect(r.colonnesManquantes).toContain("profil_acces");
+  it("rejette la seconde occurrence d'un identifiant ou d'un e-mail (sans tenir compte des majuscules)", () => {
+    const r = analyserCsv(
+      csv(
+        ligne(),
+        ligne({ email: "autre@x.fr" }),
+        ligne({ id_collaborateur: "1002", email: "A.Durand@Exemple.fr" }),
+      ),
+    );
+    expect(r.collaborateurs).toHaveLength(1);
+    expect(r.erreurs.map((e) => [e.ligne, e.colonne])).toEqual([
+      [3, "id_collaborateur"],
+      [4, "email"],
+    ]);
+    expect(r.lignesRejetees).toBe(2);
+  });
+
+  it("compte une seule fois une ligne qui a plusieurs erreurs", () => {
+    const r = analyserCsv(csv(ligne({ nom: "", type_contrat: "Interim" })));
+    expect(r.erreurs).toHaveLength(2);
+    expect(r.lignesRejetees).toBe(1);
   });
 
-  it("refuse un identifiant en double", () => {
-    const r = analyserCsv(`${ENTETE}\n${ligne()}\n${ligne({ email: "autre@x.fr" })}`);
+  it("rejette une ligne qui n'a pas le bon nombre de colonnes", () => {
+    const r = analyserCsv(csv(ligne(), "1002;MARTIN;Paul"));
     expect(r.collaborateurs).toHaveLength(1);
-    expect(r.erreurs[0]?.ligne).toBe(3);
+    expect(r.erreurs[0]).toMatchObject({ ligne: 3 });
+    expect(r.erreurs[0]?.message).toContain("Nombre de colonnes incorrect");
   });
 
-  it("avertit quand le manager n'existe pas dans le fichier", () => {
-    const r = analyserCsv(`${ENTETE}\n${ligne({ id_manager: "C999" })}`);
+  it("rejette une date de fin de contrat invalide", () => {
+    expect(analyserCsv(csv(ligne({ date_fin_contrat: "31/02/2027" }))).erreurs[0]?.colonne).toBe(
+      "date_fin_contrat",
+    );
+  });
+
+  it("donne le vrai numéro de ligne même s'il y a des lignes vides", () => {
+    const r = analyserCsv(
+      [
+        ENTETE,
+        ligne(),
+        "",
+        ";;;",
+        ligne({ id_collaborateur: "1002", email: "b@x.fr", nom: "" }),
+      ].join("\n"),
+    );
+    expect(r.totalLignes).toBe(2);
+    expect(r.erreurs[0]?.ligne).toBe(5);
+  });
+});
+
+describe("import CSV : avertissements (ligne importée)", () => {
+  it("importe sans manager quand le manager n'existe pas dans le fichier", () => {
+    const r = analyserCsv(csv(ligne({ id_manager: "9999" })));
+    expect(r.collaborateurs[0]?.idManager).toBeNull();
+    expect(r.avertissements[0]).toMatchObject({ ligne: 2, colonne: "id_manager" });
+  });
+
+  it("importe sans manager quand la personne est son propre manager", () => {
+    const r = analyserCsv(csv(ligne({ id_manager: "1001" })));
+    expect(r.collaborateurs[0]?.idManager).toBeNull();
+    expect(r.avertissements).toHaveLength(1);
+  });
+
+  it("garde le manager quand il apparaît plus loin dans le fichier", () => {
+    const r = analyserCsv(
+      csv(ligne({ id_manager: "1002" }), ligne({ id_collaborateur: "1002", email: "b@x.fr" })),
+    );
+    expect(r.collaborateurs[0]?.idManager).toBe("1002");
+    expect(r.avertissements).toEqual([]);
+  });
+
+  it("ne rattache pas au manager dont la ligne a été rejetée", () => {
+    const r = analyserCsv(
+      csv(
+        ligne({ id_manager: "1002" }),
+        ligne({ id_collaborateur: "1002", email: "b@x.fr", nom: "" }),
+      ),
+    );
+    expect(r.collaborateurs[0]?.idManager).toBeNull();
+  });
+
+  it("avertit pour un CDD ou un stage sans date de fin", () => {
+    const r = analyserCsv(csv(ligne({ type_contrat: "CDD" })));
     expect(r.collaborateurs).toHaveLength(1);
-    expect(r.avertissements[0]?.colonne).toBe("id_manager");
+    expect(r.avertissements[0]?.colonne).toBe("date_fin_contrat");
   });
 });
 
@@ -87,6 +258,7 @@
   it("convertit le temps de travail en pourcentage", () => {
     expect(parseTauxTemps("80")).toBe(80);
     expect(parseTauxTemps("0,8")).toBe(80);
+    expect(parseTauxTemps("1.0")).toBe(100);
     expect(parseTauxTemps("80%")).toBe(80);
     expect(parseTauxTemps("120")).toBeNull();
   });
@@ -96,4 +268,73 @@
     expect(parseDate("1990-04-12")).toBe("1990-04-12");
     expect(parseDate("31/02/2020")).toBeNull();
   });
+
+  it("lit les identifiants entiers", () => {
+    expect(parseIdentifiant("01042")).toBe("1042");
+    expect(parseIdentifiant("0")).toBeNull();
+    expect(parseIdentifiant("10.5")).toBeNull();
+  });
+});
+
+describe("import CSV : personnes non importées et correction à la main", () => {
+  const fichier = csv(
+    ligne(),
+    ligne({
+      id_collaborateur: "1002",
+      prenom: "Marine",
+      nom: "MULLER",
+      email: "A.DURAND@exemple.fr",
+    }),
+    ligne({ id_collaborateur: "1003", email: "c@x.fr", type_contrat: "Interim", nom: "" }),
+  );
+
+  it("donne pour chaque personne non importée son identité, ses valeurs et toutes ses raisons", () => {
+    const r = analyserCsv(fichier);
+    expect(r.totalLignes - r.collaborateurs.length).toBe(2);
+    expect(r.rejets.map((x) => [x.ligne, x.identite, x.problemes.length])).toEqual([
+      [3, "Marine MULLER (1002)", 1],
+      [4, "Alice (1003)", 2],
+    ]);
+    expect(r.rejets[0]?.valeurs?.["email"]).toBe("A.DURAND@exemple.fr");
+  });
+
+  it("indique la ligne et la personne qui ont déjà l'e-mail", () => {
+    const r = analyserCsv(fichier);
+    expect(r.rejets[0]?.problemes[0]?.message).toBe(
+      "E-mail « a.durand@exemple.fr » déjà utilisé ligne 2 (Alice DURAND)",
+    );
+  });
+
+  it("importe la personne après correction à la main, sans toucher aux autres lignes", () => {
+    const avant = analyserCsv(fichier);
+    const corrige = remplacerLigne(fichier, 3, {
+      ...avant.rejets[0]!.valeurs!,
+      email: "m.muller2@exemple.fr",
+    });
+    const apres = analyserCsv(corrige);
+    expect(apres.collaborateurs.map((c) => c.id)).toEqual(["1001", "1002"]);
+    expect(apres.collaborateurs[1]?.email).toBe("m.muller2@exemple.fr");
+    expect(apres.rejets.map((x) => x.ligne)).toEqual([4]);
+    expect(corrige.split("\n")[1]).toBe(fichier.split("\n")[1]);
+  });
+
+  it("garde le séparateur et les numéros de ligne, même avec des lignes vides", () => {
+    const texte = [ENTETE, "", ligne({ nom: "" })].join("\n");
+    const r = analyserCsv(texte);
+    expect(r.rejets[0]?.ligne).toBe(3);
+    const corrige = remplacerLigne(texte, 3, { ...r.rejets[0]!.valeurs!, nom: "DURAND" });
+    expect(corrige.split("\n")[2]).toContain(";DURAND;");
+    expect(analyserCsv(corrige).collaborateurs).toHaveLength(1);
+  });
+
+  it("garde les valeurs qui contiennent le séparateur", () => {
+    const base = csv(ligne({ nom: "" }));
+    const r = analyserCsv(base);
+    const corrige = remplacerLigne(base, 2, {
+      ...r.rejets[0]!.valeurs!,
+      nom: "DURAND",
+      intitule_poste: "Chargée RH; paie",
+    });
+    expect(analyserCsv(corrige).collaborateurs[0]?.intitulePoste).toBe("Chargée RH; paie");
+  });
 });
`````

## `src/lib/collaborateurs/store.tsx`

**But :** Historique des imports (10 derniers) et suppression du dernier import, qui rétablit la liste d'avant.

`````diff
--- github/src/lib/collaborateurs/store.tsx
+++ claude/src/lib/collaborateurs/store.tsx
@@ -1,33 +1,78 @@
-// Mémoire de l'application : la liste des collaborateurs importés.
+// Mémoire de l'application : la liste des collaborateurs importés et l'historique des imports.
 // Étape 1 : enregistrée dans le navigateur. Étape 2 : elle passera dans la base de données.
 import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
+import { ajouterImport, supprimerDernierImport, type ImportEnregistre } from "./historique-imports";
 import type { Collaborateur } from "./types";
 
-const CLE_STOCKAGE = "sirh.collaborateurs.v1";
+// v2 : identifiants entiers et colonnes facultatives. Les données v1 ne sont pas relues.
+const CLE_STOCKAGE = "sirh.collaborateurs.v2";
+const ANCIENNE_CLE = "sirh.collaborateurs.v1";
+
+interface Donnees {
+  collaborateurs: Collaborateur[];
+  dateImport: string | null;
+  historique: ImportEnregistre[];
+}
+
+export interface InfosImport {
+  fichier: string;
+  rejetes?: number;
+  corrigees?: number;
+}
 
 interface EtatCollaborateurs {
   collaborateurs: Collaborateur[];
   charge: boolean; // false tant que le navigateur n'a pas relu les données
   dateImport: string | null;
+  historique: ImportEnregistre[]; // le plus récent d'abord
   parId: (id: string | null) => Collaborateur | undefined;
-  remplacer: (liste: Collaborateur[]) => void;
-  vider: () => void;
+  /** Enregistre un import : la liste remplace l'actuelle, qui est gardée dans l'historique. */
+  remplacer: (liste: Collaborateur[], infos: InfosImport) => void;
+  /** Supprime le dernier import et rétablit la liste d'avant. Renvoie l'import supprimé. */
+  supprimerDernier: () => ImportEnregistre | null;
 }
 
 const Contexte = createContext<EtatCollaborateurs | null>(null);
 
+function enregistrer(d: Donnees) {
+  try {
+    window.localStorage.setItem(CLE_STOCKAGE, JSON.stringify(d));
+  } catch {
+    // Stockage indisponible ou plein : les données restent en mémoire pour cette visite.
+  }
+}
+
 export function CollaborateursProvider({ children }: { children: ReactNode }) {
-  const [collaborateurs, setCollaborateurs] = useState<Collaborateur[]>([]);
-  const [dateImport, setDateImport] = useState<string | null>(null);
+  const [donnees, setDonnees] = useState<Donnees>({
+    collaborateurs: [],
+    dateImport: null,
+    historique: [],
+  });
   const [charge, setCharge] = useState(false);
 
   useEffect(() => {
     try {
+      window.localStorage.removeItem(ANCIENNE_CLE);
       const brut = window.localStorage.getItem(CLE_STOCKAGE);
       if (brut) {
-        const donnees = JSON.parse(brut) as { collaborateurs: Collaborateur[]; dateImport: string };
-        setCollaborateurs(donnees.collaborateurs);
-        setDateImport(donnees.dateImport);
+        const lu = JSON.parse(brut) as Partial<Donnees>;
+        const collaborateurs = lu.collaborateurs ?? [];
+        let historique = lu.historique ?? [];
+        // Données importées avant l'historique : on les enregistre comme un import pour pouvoir le supprimer.
+        if (collaborateurs.length > 0 && historique.length === 0) {
+          historique = [
+            {
+              id: "I-precedent",
+              date: lu.dateImport ?? new Date().toISOString(),
+              fichier: "Import précédent (avant l'historique)",
+              importes: collaborateurs.length,
+              rejetes: 0,
+              corrigees: 0,
+              avant: [],
+            },
+          ];
+        }
+        setDonnees({ collaborateurs, dateImport: lu.dateImport ?? null, historique });
       }
     } catch {
       window.localStorage.removeItem(CLE_STOCKAGE);
@@ -36,25 +81,43 @@
   }, []);
 
   const valeur = useMemo<EtatCollaborateurs>(() => {
-    const index = new Map(collaborateurs.map((c) => [c.id, c]));
+    const index = new Map(donnees.collaborateurs.map((c) => [c.id, c]));
     return {
-      collaborateurs,
+      ...donnees,
       charge,
-      dateImport,
       parId: (id) => (id ? index.get(id) : undefined),
-      remplacer: (liste) => {
+      remplacer: (liste, infos) => {
         const date = new Date().toISOString();
-        setCollaborateurs(liste);
-        setDateImport(date);
-        window.localStorage.setItem(CLE_STOCKAGE, JSON.stringify({ collaborateurs: liste, dateImport: date }));
+        const nouvelles: Donnees = {
+          collaborateurs: liste,
+          dateImport: date,
+          historique: ajouterImport(donnees.historique, {
+            id: `I${Date.now()}`,
+            date,
+            fichier: infos.fichier,
+            importes: liste.length,
+            rejetes: infos.rejetes ?? 0,
+            corrigees: infos.corrigees ?? 0,
+            avant: donnees.collaborateurs,
+          }),
+        };
+        setDonnees(nouvelles);
+        enregistrer(nouvelles);
       },
-      vider: () => {
-        setCollaborateurs([]);
-        setDateImport(null);
-        window.localStorage.removeItem(CLE_STOCKAGE);
+      supprimerDernier: () => {
+        const r = supprimerDernierImport(donnees.historique);
+        if (!r) return null;
+        const nouvelles: Donnees = {
+          collaborateurs: r.collaborateurs,
+          dateImport: r.historique[0]?.date ?? null,
+          historique: r.historique,
+        };
+        setDonnees(nouvelles);
+        enregistrer(nouvelles);
+        return r.supprime;
       },
     };
-  }, [collaborateurs, charge, dateImport]);
+  }, [donnees, charge]);
 
   return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
 }
`````

## `src/routes/import.tsx`

**But :** Alerte « X collaborateurs sur Y ne seront pas importés » avec les raisons, correction à la main, téléchargement du fichier corrigé, historique et suppression du dernier import.

`````diff
--- github/src/routes/import.tsx
+++ claude/src/routes/import.tsx
@@ -1,22 +1,43 @@
 import { createFileRoute, useNavigate } from "@tanstack/react-router";
-import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Trash2, Upload, XCircle } from "lucide-react";
+import {
+  AlertTriangle,
+  CheckCircle2,
+  Download,
+  FileSpreadsheet,
+  PencilLine,
+  Trash2,
+  Upload,
+  XCircle,
+} from "lucide-react";
 import { useRef, useState } from "react";
 import { toast } from "sonner";
 import { Button } from "@/components/ui/button";
+import { Input } from "@/components/ui/input";
 import { ContratPill } from "@/components/hr/contrat-pill";
 import { PageHeader } from "@/components/hr/page-header";
-import { analyserCsv, lireFichierTexte, type Probleme, type ResultatImport } from "@/lib/collaborateurs/import-csv";
+import {
+  analyserCsv,
+  lireFichierTexte,
+  remplacerLigne,
+  type LigneRejetee,
+  type Probleme,
+  type ResultatImport,
+} from "@/lib/collaborateurs/import-csv";
+import { effetSuppression, type ImportEnregistre } from "@/lib/collaborateurs/historique-imports";
 import { useCollaborateurs } from "@/lib/collaborateurs/store";
-import { COLONNES_CSV } from "@/lib/collaborateurs/types";
+import type { Collaborateur } from "@/lib/collaborateurs/types";
+import type { Absence } from "@/lib/absences/demandes";
+import { useGtaLocale } from "@/lib/absences/stockage-local";
+import { COLONNES_CSV, COLONNES_FACULTATIVES } from "@/lib/collaborateurs/types";
 import { libelleService } from "@/lib/config";
 import { cn } from "@/lib/utils";
 
 export const Route = createFileRoute("/import")({
   head: () => ({
     meta: [
-      { title: "Import CSV — Équipage SIRH" },
+      { title: "Import CSV — RHéunis SIRH" },
       { name: "description", content: "Importez le fichier CSV des collaborateurs : vérification ligne par ligne avant l'import." },
-      { property: "og:title", content: "Import CSV — Équipage SIRH" },
+      { property: "og:title", content: "Import CSV — RHéunis SIRH" },
       { property: "og:description", content: "Import du fichier des collaborateurs avec contrôle des erreurs." },
       { property: "og:type", content: "website" },
       { name: "twitter:card", content: "summary_large_image" },
@@ -26,7 +47,7 @@
 });
 
 const AIDE_COLONNES: Record<(typeof COLONNES_CSV)[number], string> = {
-  id_collaborateur: "Identifiant unique (ex. C001)",
+  id_collaborateur: "Identifiant unique, nombre entier (ex. 1042)",
   nom: "Nom de famille",
   prenom: "Prénom",
   email: "Adresse e-mail",
@@ -35,22 +56,31 @@
   type_contrat: "CDI, CDD, Alternance, Stage ou Freelance",
   code_service: "Code du service (ex. RH, SI)",
   intitule_poste: "Intitulé du poste",
-  niveau_classification: "Ex. Cadre, Employé (facultatif)",
+  niveau_classification: "Ex. Cadre, TAM N2, Employé N3",
   salaire_brut_mensuel: "En euros (ex. 2500 ou 2500,50)",
   taux_temps_travail: "En % (100, 80…) ou 1 / 0,8",
   solde_cp: "Jours de congés payés restants",
   solde_rtt: "Jours de RTT restants",
-  id_manager: "Identifiant du manager (vide si aucun)",
+  id_manager: "Identifiant du manager (vide pour la direction)",
   profil_acces: "RH_ADMIN, MANAGER ou COLLABORATEUR",
 };
 
+const AIDE_FACULTATIVES: Record<(typeof COLONNES_FACULTATIVES)[number], string> = {
+  niveau_formation: "Dernier diplôme (ex. Bac+3)",
+  competences_cles: "Compétences séparées par « | »",
+  date_fin_contrat: "Pour les CDD et stages, JJ/MM/AAAA ou AAAA-MM-JJ",
+};
+
 function PageImport() {
-  const { collaborateurs, remplacer, vider } = useCollaborateurs();
+  const { collaborateurs, remplacer, historique, supprimerDernier } = useCollaborateurs();
+  const { donnees: gta } = useGtaLocale();
   const navigate = useNavigate();
   const inputRef = useRef<HTMLInputElement>(null);
   const [survol, setSurvol] = useState(false);
   const [nomFichier, setNomFichier] = useState<string | null>(null);
   const [resultat, setResultat] = useState<ResultatImport | null>(null);
+  const [texte, setTexte] = useState<string | null>(null); // contenu du fichier, corrections comprises
+  const [lignesCorrigees, setLignesCorrigees] = useState<number[]>([]);
 
   async function traiterFichier(fichier: File | undefined) {
     if (!fichier) return;
@@ -58,20 +88,65 @@
       toast.error("Choisissez un fichier .csv");
       return;
     }
-    const texte = await lireFichierTexte(fichier);
+    const contenu = await lireFichierTexte(fichier);
     setNomFichier(fichier.name);
-    setResultat(analyserCsv(texte));
+    setTexte(contenu);
+    setLignesCorrigees([]);
+    setResultat(analyserCsv(contenu));
+  }
+
+  /** Correction à la main d'une ligne rejetée : le fichier en mémoire est modifié puis revérifié. */
+  function corrigerLigne(rejet: LigneRejetee, valeurs: Record<string, string>) {
+    if (texte === null) return;
+    const nouveauTexte = remplacerLigne(texte, rejet.ligne, valeurs);
+    const nouveau = analyserCsv(nouveauTexte);
+    setTexte(nouveauTexte);
+    setResultat(nouveau);
+    setLignesCorrigees((l) => (l.includes(rejet.ligne) ? l : [...l, rejet.ligne]));
+    const encore = nouveau.rejets.find((r) => r.ligne === rejet.ligne);
+    if (encore) toast.error(`Ligne ${rejet.ligne} : il reste ${encore.problemes.length} erreur(s) à corriger`);
+    else toast.success(`Ligne ${rejet.ligne} corrigée : ${rejet.identite} sera importé(e)`);
+  }
+
+  function telechargerFichierCorrige() {
+    if (texte === null) return;
+    const lien = document.createElement("a");
+    lien.href = URL.createObjectURL(new Blob([texte], { type: "text/csv;charset=utf-8" }));
+    lien.download = (nomFichier ?? "collaborateurs.csv").replace(/\.csv$/i, "") + "-corrige.csv";
+    lien.click();
+    URL.revokeObjectURL(lien.href);
   }
 
   function confirmerImport() {
     if (!resultat) return;
-    remplacer(resultat.collaborateurs);
-    toast.success(`${resultat.collaborateurs.length} collaborateurs importés`);
+    const exclus = resultat.rejets;
+    if (
+      exclus.length > 0 &&
+      !window.confirm(
+        `${exclus.length} personne(s) sur ${resultat.totalLignes} ne seront pas importées :\n` +
+          exclus.map((r) => `- ligne ${r.ligne} : ${r.identite}`).join("\n") +
+          "\n\nImporter quand même les autres ?",
+      )
+    ) {
+      return;
+    }
+    remplacer(resultat.collaborateurs, {
+      fichier: nomFichier ?? "fichier CSV",
+      rejetes: resultat.lignesRejetees,
+      corrigees: lignesCorrigees.length,
+    });
+    toast.success(
+      `${resultat.collaborateurs.length} collaborateurs importés` +
+        (exclus.length > 0 ? ` · ${exclus.length} non importé(s)` : "") +
+        (lignesCorrigees.length > 0 ? ` · ${lignesCorrigees.length} ligne(s) corrigée(s) à la main` : ""),
+    );
     navigate({ to: "/collaborateurs" });
   }
 
   function recommencer() {
     setResultat(null);
+    setTexte(null);
+    setLignesCorrigees([]);
     setNomFichier(null);
     if (inputRef.current) inputRef.current.value = "";
   }
@@ -131,7 +206,10 @@
 
           <div className="surface p-6 lg:col-span-2">
             <h2 className="font-display text-xl">Colonnes attendues</h2>
-            <p className="mt-1 text-sm text-muted-foreground">La première ligne du fichier doit contenir ces 16 noms.</p>
+            <p className="mt-1 text-sm text-muted-foreground">
+              La première ligne du fichier doit contenir ces 16 noms. Toutes les valeurs sont obligatoires, sauf
+              id_manager.
+            </p>
             <ul className="mt-4 space-y-2 text-sm">
               {COLONNES_CSV.map((c) => (
                 <li key={c} className="flex flex-col">
@@ -140,19 +218,45 @@
                 </li>
               ))}
             </ul>
+            <p className="mt-5 text-sm text-muted-foreground">Colonnes facultatives :</p>
+            <ul className="mt-2 space-y-2 text-sm">
+              {COLONNES_FACULTATIVES.map((c) => (
+                <li key={c} className="flex flex-col">
+                  <code className="font-mono text-xs font-semibold text-primary">{c}</code>
+                  <span className="text-xs text-muted-foreground">{AIDE_FACULTATIVES[c]}</span>
+                </li>
+              ))}
+            </ul>
           </div>
         </div>
       )}
 
-      {resultat && <Verification resultat={resultat} nomFichier={nomFichier} />}
+      {resultat && (
+        <Verification
+          resultat={resultat}
+          nomFichier={nomFichier}
+          lignesCorrigees={lignesCorrigees}
+          onCorriger={corrigerLigne}
+          onTelecharger={telechargerFichierCorrige}
+        />
+      )}
 
       {resultat && (
         <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-lift">
           <p className="text-sm">
             {resultat.collaborateurs.length > 0 ? (
               <>
-                <span className="font-semibold">{resultat.collaborateurs.length} collaborateurs</span> prêts à être
-                importés
+                <span className="font-semibold">
+                  {resultat.collaborateurs.length} sur {resultat.totalLignes} collaborateurs
+                </span>{" "}
+                prêts à être importés
+                {resultat.rejets.length > 0 && (
+                  <span className="font-semibold text-destructive">
+                    {" "}
+                    · {resultat.rejets.length} ne {resultat.rejets.length > 1 ? "seront" : "sera"} pas
+                    importé{resultat.rejets.length > 1 ? "s" : ""}
+                  </span>
+                )}
                 {collaborateurs.length > 0 && (
                   <span className="text-muted-foreground"> · remplaceront les {collaborateurs.length} actuels</span>
                 )}
@@ -166,35 +270,98 @@
               Choisir un autre fichier
             </Button>
             <Button onClick={confirmerImport} disabled={resultat.collaborateurs.length === 0}>
-              <CheckCircle2 /> Importer
+              <CheckCircle2 />
+              {resultat.rejets.length > 0
+                ? `Importer ${resultat.collaborateurs.length} sur ${resultat.totalLignes}`
+                : "Importer"}
             </Button>
           </div>
         </div>
       )}
 
-      {!resultat && collaborateurs.length > 0 && (
-        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4 text-sm">
-          <p className="text-muted-foreground">
-            {collaborateurs.length} collaborateurs sont actuellement enregistrés dans ce navigateur.
-          </p>
-          <Button
-            variant="ghost"
-            className="text-destructive hover:text-destructive"
-            onClick={() => {
-              if (window.confirm("Supprimer tous les collaborateurs importés ?")) {
-                vider();
-                toast("Données supprimées");
-              }
-            }}
-          >
-            <Trash2 /> Tout supprimer
-          </Button>
-        </div>
+      {!resultat && historique.length > 0 && (
+        <HistoriqueImports
+          historique={historique}
+          actuels={collaborateurs}
+          absences={gta.absences}
+          onSupprimerDernier={() => {
+            const supprime = supprimerDernier();
+            if (supprime) toast.success(`Import « ${supprime.fichier} » supprimé : la liste précédente est rétablie`);
+          }}
+        />
       )}
     </div>
   );
 }
 
+/** Historique des imports : le plus récent peut être supprimé, ce qui rétablit la liste d'avant. */
+function HistoriqueImports({
+  historique,
+  actuels,
+  absences,
+  onSupprimerDernier,
+}: {
+  historique: ImportEnregistre[];
+  actuels: Collaborateur[];
+  absences: Absence[];
+  onSupprimerDernier: () => void;
+}) {
+  const dernier = historique[0]!;
+  const effet = effetSuppression(dernier, actuels);
+  const idsRetires = new Set(effet.retires.map((c) => c.id));
+  const absencesConcernees = absences.filter((a) => idsRetires.has(a.idCollaborateur)).length;
+
+  function confirmer() {
+    const lignes = [
+      `Supprimer l'import « ${dernier.fichier} » du ${new Date(dernier.date).toLocaleString("fr-FR")} ?`,
+      "",
+      `La liste reviendra à ${effet.total} collaborateur(s).`,
+      effet.retires.length > 0 ? `${effet.retires.length} personne(s) disparaîtront de la liste.` : "",
+      effet.retablis > 0 ? `${effet.retablis} personne(s) de l'import précédent reviendront.` : "",
+      absencesConcernees > 0
+        ? `Attention : ${absencesConcernees} absence(s) saisie(s) concernent des personnes qui disparaîtront. Elles ne seront plus affichées.`
+        : "",
+    ].filter((l, i) => l !== "" || i === 1);
+    if (window.confirm(lignes.join("\n"))) onSupprimerDernier();
+  }
+
+  return (
+    <section className="surface overflow-hidden" aria-label="Historique des imports">
+      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
+        <div>
+          <h2 className="font-display text-xl">Historique des imports</h2>
+          <p className="text-sm text-muted-foreground">
+            {actuels.length} collaborateurs actuellement. Supprimer le dernier import rétablit la liste d'avant ; on
+            peut recommencer pour remonter l'historique.
+          </p>
+        </div>
+      </div>
+      <ul className="divide-y divide-border">
+        {historique.map((h, i) => (
+          <li key={h.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
+            <FileSpreadsheet className="size-4 text-muted-foreground" />
+            <span className="min-w-0 flex-1">
+              <span className="font-medium">{h.fichier}</span>
+              <span className="block text-xs text-muted-foreground">
+                {new Date(h.date).toLocaleString("fr-FR")} · {h.importes} importé(s)
+                {h.rejetes > 0 ? ` · ${h.rejetes} rejeté(s)` : ""}
+                {h.corrigees > 0 ? ` · ${h.corrigees} ligne(s) corrigée(s) à la main` : ""}
+              </span>
+            </span>
+            {i === 0 ? (
+              <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={confirmer}>
+                <Trash2 /> Supprimer cet import
+              </Button>
+            ) : (
+              <span className="text-xs text-muted-foreground">Supprimez d'abord les imports plus récents</span>
+            )}
+          </li>
+        ))}
+      </ul>
+    </section>
+  );
+}
+
 function Etapes({ active }: { active: 1 | 2 }) {
   const etapes = ["Choisir le fichier", "Vérifier", "Importer"];
   return (
@@ -220,7 +387,19 @@
   );
 }
 
-function Verification({ resultat, nomFichier }: { resultat: ResultatImport; nomFichier: string | null }) {
+function Verification({
+  resultat,
+  nomFichier,
+  lignesCorrigees,
+  onCorriger,
+  onTelecharger,
+}: {
+  resultat: ResultatImport;
+  nomFichier: string | null;
+  lignesCorrigees: number[];
+  onCorriger: (rejet: LigneRejetee, valeurs: Record<string, string>) => void;
+  onTelecharger: () => void;
+}) {
   if (resultat.colonnesManquantes.length > 0) {
     return (
       <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6">
@@ -244,17 +423,46 @@
     );
   }
 
-  const lignesEnErreur = new Set(resultat.erreurs.map((e) => e.ligne)).size;
 
   return (
     <div className="space-y-6">
-      <div className="flex items-center gap-2 text-sm text-muted-foreground">
+      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
         <FileSpreadsheet className="size-4" /> {nomFichier}
+        {lignesCorrigees.length > 0 && (
+          <>
+            <span>
+              · {lignesCorrigees.length} ligne(s) corrigée(s) à la main (lignes {lignesCorrigees.join(", ")})
+            </span>
+            <Button size="sm" variant="outline" onClick={onTelecharger}>
+              <Download /> Télécharger le fichier corrigé
+            </Button>
+          </>
+        )}
       </div>
+
+      {resultat.rejets.length > 0 && (
+        <div
+          role="alert"
+          className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-5"
+        >
+          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
+          <div>
+            <p className="font-semibold text-destructive">
+              {resultat.rejets.length} collaborateur{resultat.rejets.length > 1 ? "s" : ""} sur{" "}
+              {resultat.totalLignes} ne {resultat.rejets.length > 1 ? "seront" : "sera"} pas importé
+              {resultat.rejets.length > 1 ? "s" : ""}.
+            </p>
+            <p className="mt-1 text-sm">
+              Les raisons sont détaillées ci-dessous. Vous pouvez corriger chaque ligne à la main, ou
+              importer les autres sans elles.
+            </p>
+          </div>
+        </div>
+      )}
       <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
         <Compteur label="Lignes lues" valeur={resultat.totalLignes} />
         <Compteur label="Lignes valides" valeur={resultat.collaborateurs.length} ton="succes" />
-        <Compteur label="Lignes écartées" valeur={lignesEnErreur} ton={lignesEnErreur ? "erreur" : undefined} />
+        <Compteur label="Lignes écartées" valeur={resultat.lignesRejetees} ton={resultat.lignesRejetees ? "erreur" : undefined} />
         <Compteur
           label="Avertissements"
           valeur={resultat.avertissements.length}
@@ -262,12 +470,18 @@
         />
       </div>
 
-      {resultat.erreurs.length > 0 && (
-        <ListeProblemes
-          titre="Erreurs — ces lignes ne seront pas importées"
-          problemes={resultat.erreurs}
-          icone={<XCircle className="size-5 text-destructive" />}
-        />
+      {resultat.rejets.length > 0 && (
+        <section className="surface overflow-hidden" aria-label="Collaborateurs non importés">
+          <div className="flex items-center gap-2 border-b border-border p-5">
+            <XCircle className="size-5 text-destructive" />
+            <h2 className="font-display text-xl">Collaborateurs non importés et raisons</h2>
+          </div>
+          <ul className="divide-y divide-border">
+            {resultat.rejets.map((rejet) => (
+              <PersonneNonImportee key={`${rejet.ligne}-${rejet.problemes.map((p) => p.message).join()}`} rejet={rejet} onCorriger={onCorriger} />
+            ))}
+          </ul>
+        </section>
       )}
       {resultat.avertissements.length > 0 && (
         <ListeProblemes
@@ -321,6 +535,83 @@
   );
 }
 
+/** Une personne rejetée : raisons, et formulaire pour corriger à la main les colonnes en erreur. */
+function PersonneNonImportee({
+  rejet,
+  onCorriger,
+}: {
+  rejet: LigneRejetee;
+  onCorriger: (rejet: LigneRejetee, valeurs: Record<string, string>) => void;
+}) {
+  const [ouvert, setOuvert] = useState(false);
+  const [valeurs, setValeurs] = useState<Record<string, string>>(rejet.valeurs ?? {});
+  const colonnesEnErreur = [
+    ...new Set(rejet.problemes.map((p) => p.colonne).filter((c): c is string => !!c)),
+  ];
+
+  return (
+    <li className="p-5">
+      <div className="flex flex-wrap items-start justify-between gap-3">
+        <div>
+          <p className="font-medium">
+            {rejet.identite} <span className="text-sm text-muted-foreground">· ligne {rejet.ligne}</span>
+          </p>
+          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
+            {rejet.problemes.map((p, i) => (
+              <li key={i}>
+                {p.colonne && <code className="font-mono text-xs">{p.colonne}</code>}
+                {p.colonne && " : "}
+                {p.message}
+              </li>
+            ))}
+          </ul>
+        </div>
+        {rejet.valeurs ? (
+          <Button size="sm" variant={ouvert ? "ghost" : "outline"} onClick={() => setOuvert((o) => !o)}>
+            <PencilLine /> {ouvert ? "Fermer" : "Corriger à la main"}
+          </Button>
+        ) : (
+          <p className="max-w-xs text-sm text-muted-foreground">
+            Ligne mal découpée : corrigez-la directement dans le fichier, puis importez-le de nouveau.
+          </p>
+        )}
+      </div>
+
+      {ouvert && rejet.valeurs && (
+        <form
+          className="mt-4 rounded-xl border border-border bg-muted/40 p-4"
+          onSubmit={(e) => {
+            e.preventDefault();
+            onCorriger(rejet, valeurs);
+          }}
+        >
+          <div className="grid gap-3 sm:grid-cols-2">
+            {colonnesEnErreur.map((colonne) => (
+              <label key={colonne} className="flex flex-col gap-1 text-sm">
+                <code className="font-mono text-xs font-semibold">{colonne}</code>
+                <Input
+                  value={valeurs[colonne] ?? ""}
+                  onChange={(e) => setValeurs((v) => ({ ...v, [colonne]: e.target.value }))}
+                  className="bg-card"
+                />
+              </label>
+            ))}
+          </div>
+          <p className="mt-3 text-xs text-muted-foreground">
+            La correction s'applique à cet import, pas au fichier d'origine. Pensez à télécharger le
+            fichier corrigé pour les prochains imports.
+          </p>
+          <div className="mt-3 flex gap-2">
+            <Button type="submit" size="sm">
+              <CheckCircle2 /> Revérifier la ligne
+            </Button>
+          </div>
+        </form>
+      )}
+    </li>
+  );
+}
+
 function Compteur({ label, valeur, ton }: { label: string; valeur: number; ton?: "succes" | "erreur" | "alerte" | undefined }) {
   return (
     <div className="surface p-5">
@@ -361,7 +652,7 @@
               <tr key={i}>
                 <td className="px-5 py-2.5 tabular-nums">{p.ligne}</td>
                 <td className="px-5 py-2.5">
-                  <code className="font-mono text-xs">{p.colonne}</code>
+                  <code className="font-mono text-xs">{p.colonne ?? "—"}</code>
                 </td>
                 <td className="px-5 py-2.5">{p.message}</td>
               </tr>
`````

## `src/routes/collaborateurs.tsx`

**But :** La fiche affiche le niveau de formation, les compétences clés et la date de fin de contrat ; titre de page avec le nouveau nom.

`````diff
--- github/src/routes/collaborateurs.tsx
+++ claude/src/routes/collaborateurs.tsx
@@ -16,9 +16,9 @@
 export const Route = createFileRoute("/collaborateurs")({
   head: () => ({
     meta: [
-      { title: "Collaborateurs — Équipage SIRH" },
+      { title: "Collaborateurs — RHéunis SIRH" },
       { name: "description", content: "Liste des collaborateurs importés, filtrable par service et par type de contrat." },
-      { property: "og:title", content: "Collaborateurs — Équipage SIRH" },
+      { property: "og:title", content: "Collaborateurs — RHéunis SIRH" },
       { property: "og:description", content: "Annuaire des collaborateurs avec filtres par service et type de contrat." },
       { property: "og:type", content: "website" },
       { name: "twitter:card", content: "summary_large_image" },
@@ -290,6 +290,23 @@
           <Champ label="Salaire brut mensuel" valeur={fmtEuros(c.salaireBrutMensuel)} />
         </Bloc>
 
+        <Bloc titre="Parcours">
+          <Champ label="Niveau de formation" valeur={c.niveauFormation || "—"} />
+          <Champ label="Fin de contrat" valeur={c.dateFinContrat ? fmtLongDate(c.dateFinContrat) : "—"} />
+          <div className="col-span-2">
+            <dt className="text-xs text-muted-foreground">Compétences clés</dt>
+            <dd className="mt-1 flex flex-wrap gap-1.5">
+              {c.competencesCles.length > 0
+                ? c.competencesCles.map((competence) => (
+                    <span key={competence} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium">
+                      {competence}
+                    </span>
+                  ))
+                : "—"}
+            </dd>
+          </div>
+        </Bloc>
+
         <Bloc titre="Soldes de congés">
           <Champ label="Congés payés" valeur={`${fmtNombre(c.soldeCp)} jours`} />
           <Champ label="RTT" valeur={`${fmtNombre(c.soldeRtt)} jours`} />
`````

## `src/components/hr/app-shell.tsx`

**But :** Menu « Temps et absences » (/absences) ; sur les pages de la GTA, toute l'interface prend la couleur du module (classe module-gta) ; nom via APP_NAME.

`````diff
--- github/src/components/hr/app-shell.tsx
+++ claude/src/components/hr/app-shell.tsx
@@ -1,26 +1,44 @@
-import { Link } from "@tanstack/react-router";
-import { Banknote, Briefcase, Clock, FileUp, Users } from "lucide-react";
+import { Link, useRouterState } from "@tanstack/react-router";
+import { Banknote, Briefcase, CalendarDays, FileUp, Users } from "lucide-react";
 import type { ReactNode } from "react";
 import { APP_NAME, ENTREPRISE } from "@/lib/config";
 import { useCollaborateurs } from "@/lib/collaborateurs/store";
+import { cn } from "@/lib/utils";
 
-const NAV = [
+const NAV: {
+  to: "/collaborateurs" | "/absences" | "/import";
+  label: string;
+  icon: typeof Users;
+  module?: boolean;
+}[] = [
   { to: "/collaborateurs", label: "Collaborateurs", icon: Users },
+  // Module GTA : repéré dans le menu par sa couleur #C96740 (variable --gta-marque, styles.css).
+  { to: "/absences", label: "Temps et absences", icon: CalendarDays, module: true },
   { to: "/import", label: "Import CSV", icon: FileUp },
-] as const;
+];
 
 // Espaces métier prévus pour les prochaines étapes.
 const MODULES_A_VENIR = [
-  { label: "GTA — temps & absences", icon: Clock },
   { label: "Paie", icon: Banknote },
   { label: "Recrutement", icon: Briefcase },
 ];
 
+/** Pages du module GTA : toute l'interface y prend la couleur du module (décision D19). */
+const PAGES_GTA = ["/absences", "/simulation"];
+
 export function AppShell({ children }: { children: ReactNode }) {
   const { collaborateurs, charge } = useCollaborateurs();
+  const chemin = useRouterState({ select: (s) => s.location.pathname });
+  const moduleGta = PAGES_GTA.some((p) => chemin === p || chemin.startsWith(`${p}/`));
 
   return (
-    <div className="min-h-screen md:grid md:grid-cols-[16rem_1fr]">
+    <div
+      className={cn(
+        "min-h-screen bg-background md:grid md:grid-cols-[16rem_1fr]",
+        moduleGta && "module-gta",
+      )}
+      data-module={moduleGta ? "gta" : undefined}
+    >
       <aside className="sticky top-0 hidden h-screen flex-col bg-sidebar text-sidebar-foreground md:flex">
         <div className="px-6 pt-7 pb-8">
           <Link to="/collaborateurs" className="block">
@@ -33,13 +51,23 @@
         </div>
 
         <nav className="flex flex-col gap-1 px-3">
-          {NAV.map(({ to, label, icon: Icon }) => (
+          {NAV.map(({ to, label, icon: Icon, module }) => (
             <Link
               key={to}
               to={to}
-              className="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground"
+              className={cn(
+                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground",
+                module &&
+                  "border-l-4 border-transparent data-[status=active]:border-[var(--gta-marque)]",
+              )}
             >
-              <Icon className="size-4 text-sidebar-foreground/50 group-data-[status=active]:text-sidebar-primary" />
+              <Icon
+                className={cn(
+                  "size-4 text-sidebar-foreground/50 group-data-[status=active]:text-sidebar-primary",
+                  module &&
+                    "text-[var(--gta-marque)] group-data-[status=active]:text-[var(--gta-marque)]",
+                )}
+              />
               <span className="flex-1">{label}</span>
               {to === "/collaborateurs" && charge && collaborateurs.length > 0 && (
                 <span className="rounded-full bg-sidebar-accent px-2 py-0.5 text-[0.7rem] font-semibold text-sidebar-accent-foreground group-data-[status=active]:bg-sidebar-primary group-data-[status=active]:text-sidebar-primary-foreground">
@@ -84,7 +112,7 @@
             <Link
               key={to}
               to={to}
-              className="shrink-0 rounded-md px-2 py-1 text-sm text-sidebar-foreground/70 data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground"
+              className="shrink-0 rounded-md px-2 py-1 text-sm text-sidebar-foreground/70 data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground data-[status=active]:shadow-[inset_0_-2px_0_var(--gta-marque)]"
             >
               {label}
             </Link>
`````

## `src/routes/__root.tsx`

**But :** Remplace seulement « Équipage » par « RHéunis » dans le titre, la description et l'auteur.

`````diff
--- github/src/routes/__root.tsx
+++ claude/src/routes/__root.tsx
@@ -83,11 +83,11 @@
     meta: [
       { charSet: "utf-8" },
       { name: "viewport", content: "width=device-width, initial-scale=1" },
-      { title: "Équipage — SIRH" },
-      { name: "description", content: "Équipage, le SIRH : import des collaborateurs, temps, paie et recrutement." },
-      { name: "author", content: "Équipage" },
-      { property: "og:title", content: "Équipage — SIRH" },
-      { property: "og:description", content: "Équipage, le SIRH : import des collaborateurs, temps, paie et recrutement." },
+      { title: "RHéunis — SIRH" },
+      { name: "description", content: "RHéunis, le SIRH : import des collaborateurs, temps, paie et recrutement." },
+      { name: "author", content: "RHéunis" },
+      { property: "og:title", content: "RHéunis — SIRH" },
+      { property: "og:description", content: "RHéunis, le SIRH : import des collaborateurs, temps, paie et recrutement." },
       { property: "og:type", content: "website" },
       { name: "twitter:card", content: "summary_large_image" },
     ],
`````

## `src/styles.css`

**But :** Ajoute, après les thèmes, les variables --gta (#C96740) et la classe .module-gta. Rien d'autre ne change.

`````diff
--- github/src/styles.css
+++ claude/src/styles.css
@@ -5,7 +5,7 @@
 @custom-variant dark (&:is(.dark *));
 
 /*
- * Équipage design system — warm editorial HR.
+ * RHéunis design system — warm editorial HR.
  * Paper background, deep forest ink, terracotta accent, serif display headings.
  */
 
@@ -144,6 +144,54 @@
   --sidebar-ring: oklch(0.72 0.13 50);
 }
 
+/* Couleur du module GTA (Temps et absences) : terracotta #C96740, choisie par l'équipe (D16, D19).
+   Quand on est sur le module, TOUTE l'interface passe en terracotta : AppShell pose .module-gta sur
+   l'application entière (menu, bandeau mobile, fond, boutons, onglets, cases, contours de focus).
+   Contrastes vérifiés (WCAG AA, 4,5:1 pour le texte) :
+   - texte foncé #1C1917 sur #C96740 : 4,58:1 ; du blanc n'atteindrait que 3,82:1 ;
+   - élément actif du menu #D9876A (plus clair) avec texte foncé : 6,35:1 ;
+   - contour de focus #A9512E sur le fond #FBF1EC : 4,84:1.
+   Les couleurs des types d'absence ne changent pas. */
+:root {
+  --gta: #c96740;
+  --gta-fonce: #a9512e;
+  --gta-clair: #d9876a;
+  --gta-foreground: #1c1917;
+  --gta-marque: var(--gta); /* repère du module dans le menu, hors du module */
+}
+
+.module-gta {
+  --primary: var(--gta);
+  --primary-foreground: var(--gta-foreground);
+  --accent: var(--gta);
+  --accent-foreground: var(--gta-foreground);
+  --ring: var(--gta-fonce);
+  --background: #fbf1ec;
+  --secondary: #f6e3da;
+  --secondary-foreground: var(--gta-foreground);
+  --muted: #f6e3da;
+  --border: #ebc7b6;
+  --input: #dda58c;
+  --sidebar: var(--gta);
+  --sidebar-foreground: var(--gta-foreground);
+  --sidebar-primary: var(--gta-foreground);
+  --sidebar-primary-foreground: var(--gta);
+  --sidebar-accent: var(--gta-clair);
+  --sidebar-accent-foreground: var(--gta-foreground);
+  --sidebar-border: rgb(28 25 23 / 25%);
+  --sidebar-ring: var(--gta-foreground);
+  --gta-marque: var(--gta-foreground); /* dans le module, le menu est déjà terracotta */
+}
+
+/* Sur le terracotta, le texte foncé n'a que 4,58:1 : les petits textes du menu ne sont donc pas
+   atténués, pour rester lisibles. Seuls les modules « à venir » (inactifs) restent pâles. */
+.module-gta .text-sidebar-foreground\/45,
+.module-gta .text-sidebar-foreground\/60,
+.module-gta .text-sidebar-foreground\/70,
+.module-gta .text-sidebar-foreground\/75 {
+  color: var(--sidebar-foreground);
+}
+
 @layer base {
   * {
     border-color: var(--color-border);
@@ -166,7 +214,9 @@
 
 @utility font-display {
   font-family: var(--font-display);
-  font-variation-settings: "SOFT" 50, "opsz" 72;
+  font-variation-settings:
+    "SOFT" 50,
+    "opsz" 72;
 }
 
 @utility shadow-soft {
`````

## `public/exemple-collaborateurs.csv`

**But :** Fichier d'exemple : les identifiants C001… deviennent 1001… (entiers, comme l'exige le CDC). Contenu complet ci-dessous.

`````csv
﻿id_collaborateur;nom;prenom;email;date_naissance;date_embauche;type_contrat;code_service;intitule_poste;niveau_classification;salaire_brut_mensuel;taux_temps_travail;solde_cp;solde_rtt;id_manager;profil_acces
1001;Chevalier;Thomas;thomas.chevalier@ateliernorde.fr;04/05/1977;30/06/2010;CDI;DIR;Directeur général;Cadre;9500,00;100;1;3;;MANAGER
1002;Bernard;Elise;elise.bernard@ateliernorde.fr;17/06/1996;11/02/2023;CDD;DIR;Assistante de direction;Technicien;2803,00;100;5;3;1001;COLLABORATEUR
1003;Michel;Manon;manon.michel@ateliernorde.fr;16/01/1982;04/03/2007;CDI;DIR;Directrice administrative;Technicien;2470,00;100;3,5;3;1001;COLLABORATEUR
1004;Morin;Clara;clara.morin@ateliernorde.fr;29/09/1992;10/02/2021;CDI;RH;Responsable RH;Cadre;6164,00;100;8,5;1;1001;RH_ADMIN
1005;Dupont;Maxime;maxime.dupont@ateliernorde.fr;14/05/1981;25/08/2008;CDI;RH;Chargé de recrutement;Technicien;2886,00;90;19,5;4;1004;RH_ADMIN
1006;Fontaine;Yanis;yanis.fontaine@ateliernorde.fr;08/01/1982;21/01/2011;CDI;RH;Gestionnaire paie;Agent de maîtrise;2824,00;80;24;3;1004;RH_ADMIN
1007;Henry;Sarah;sarah.henry@ateliernorde.fr;25/05/1987;15/11/2016;CDI;RH;Chargée de recrutement;Agent de maîtrise;2746,00;100;16;5;1004;COLLABORATEUR
1008;Lambert;Samuel;samuel.lambert@ateliernorde.fr;17/03/1971;06/06/2016;CDI;RH;Chargé de recrutement;Technicien;2248,00;100;24;3;1004;COLLABORATEUR
1009;Dupont;Louis;louis.dupont@ateliernorde.fr;26/10/1989;05/04/2010;CDI;RH;Assistant RH;Agent de maîtrise;3298,00;100;3,5;3;1004;COLLABORATEUR
1010;Fontaine;Alice;alice.fontaine@ateliernorde.fr;06/01/1973;21/05/2016;Freelance;RH;Chargée de recrutement;Employé;4407,00;100;0;0;1004;COLLABORATEUR
1011;Guerin;Inès;ines.guerin@ateliernorde.fr;02/12/1986;09/06/2007;CDI;RH;Chargée RH;Employé;1909,00;80;28,5;0;1004;COLLABORATEUR
1012;Robin;Lucas;lucas.robin@ateliernorde.fr;23/11/1988;06/03/2026;CDI;FIN;Responsable financier;Cadre;4315,00;100;16;9;1001;MANAGER
1013;Guerin;Sarah;sarah.guerin@ateliernorde.fr;24/12/1996;30/06/2020;CDI;FIN;Assistante comptable;Technicien;2648,00;100;6,5;2;1012;COLLABORATEUR
1014;Garcia;Nina;nina.garcia@ateliernorde.fr;09/03/1968;16/11/2020;CDI;FIN;Assistante comptable;Agent de maîtrise;2834,00;100;7;5;1012;COLLABORATEUR
1015;Leroy;Nina;nina.leroy@ateliernorde.fr;15/03/2004;14/08/2026;Stage;FIN;Assistante comptable;Stagiaire;620,00;100;0;0;1012;COLLABORATEUR
1016;André;Margaux;margaux.andre@ateliernorde.fr;15/09/1997;10/08/2018;CDI;FIN;Contrôleuse de gestion;Cadre;6476,00;100;24;1;1012;COLLABORATEUR
1017;Laurent;Margaux;margaux.laurent@ateliernorde.fr;20/05/1968;10/12/2014;CDI;FIN;Contrôleuse de gestion;Cadre;6054,00;90;25,5;2;1012;COLLABORATEUR
1018;Michel;Jade;jade.michel@ateliernorde.fr;04/12/2001;24/01/2026;Stage;FIN;Contrôleuse de gestion;Stagiaire;620,00;100;0;0;1012;COLLABORATEUR
1019;Clement;Nina;nina.clement@ateliernorde.fr;09/07/1973;28/08/2011;CDI;FIN;Assistante comptable;Employé;1912,00;100;1,5;3;1012;COLLABORATEUR
1020;Simon;Mathis;mathis.simon@ateliernorde.fr;05/08/1968;05/02/2024;Freelance;FIN;Comptable;Employé;4245,00;100;0;0;1012;COLLABORATEUR
1021;David;Samuel;samuel.david@ateliernorde.fr;21/12/1990;02/05/2024;CDI;COM;Directeur commercial;Cadre;3962,00;100;15,5;4;1001;MANAGER
1022;David;Zoé;zoe.david@ateliernorde.fr;17/02/1995;28/03/2023;CDI;COM;Chargée d'affaires;Technicien;2274,00;100;17;0;1021;COLLABORATEUR
1023;Rousseau;Sarah;sarah.rousseau@ateliernorde.fr;28/08/1980;04/10/2024;CDI;COM;Chargée d'affaires;Employé;2011,00;80;21;4;1021;COLLABORATEUR
1024;Martin;Mathis;mathis.martin@ateliernorde.fr;07/06/1978;24/11/2025;CDD;COM;Assistant commercial;Agent de maîtrise;2737,00;100;4,5;2;1021;COLLABORATEUR
1025;Michel;Mehdi;mehdi.michel@ateliernorde.fr;04/11/1976;03/05/2016;CDI;COM;Assistant commercial;Technicien;2294,00;100;10;1;1021;COLLABORATEUR
1026;Simon;Paul;paul.simon@ateliernorde.fr;27/08/1996;18/10/2021;CDI;COM;Assistant commercial;Agent de maîtrise;2714,00;100;11;4;1021;COLLABORATEUR
1027;Dubois;Manon;manon.dubois@ateliernorde.fr;16/10/1966;28/02/2025;CDI;COM;Chargée d'affaires;Technicien;2455,00;100;26,5;3;1021;COLLABORATEUR
1028;David;Julien;julien.david@ateliernorde.fr;10/12/1972;08/10/2024;Freelance;COM;Commercial;Technicien;5769,00;100;0;0;1021;COLLABORATEUR
1029;Roux;Antoine;antoine.roux@ateliernorde.fr;07/11/1969;31/07/2013;CDD;COM;Commercial;Employé;2321,00;100;24;1;1021;COLLABORATEUR
1030;Lambert;Sarah;sarah.lambert@ateliernorde.fr;12/02/1968;08/09/2026;CDI;COM;Chargée d'affaires;Technicien;2721,00;50;16;0;1021;COLLABORATEUR
1031;Laurent;Julie;julie.laurent@ateliernorde.fr;28/11/1976;10/11/2005;Freelance;COM;Assistante commerciale;Employé;5241,00;100;0;0;1021;COLLABORATEUR
1032;Bertrand;Karim;karim.bertrand@ateliernorde.fr;28/01/1965;30/08/2016;CDD;COM;Commercial;Agent de maîtrise;2972,00;90;18,5;5;1021;COLLABORATEUR
1033;Rousseau;Romain;romain.rousseau@ateliernorde.fr;20/08/1979;10/01/2014;CDI;COM;Chargé d'affaires;Agent de maîtrise;3167,00;100;11,5;5;1021;COLLABORATEUR
1034;Henry;Bastien;bastien.henry@ateliernorde.fr;07/01/1965;26/10/2011;CDI;COM;Chargé d'affaires;Technicien;2793,00;100;20,5;4;1021;COLLABORATEUR
1035;Clement;Inès;ines.clement@ateliernorde.fr;12/10/1994;08/07/2022;CDI;COM;Commerciale;Employé;2080,00;100;1,5;3;1021;COLLABORATEUR
1036;Legrand;Lucas;lucas.legrand@ateliernorde.fr;24/03/2004;19/07/2025;Alternance;COM;Chargé d'affaires;Alternant;1075,00;100;19,5;0;1021;COLLABORATEUR
1037;Masson;Chloé;chloe.masson@ateliernorde.fr;20/03/1996;23/10/2022;CDI;COM;Chargée d'affaires;Technicien;2455,00;100;14;4;1021;COLLABORATEUR
1038;Morel;Bastien;bastien.morel@ateliernorde.fr;07/04/1997;30/08/2023;CDI;COM;Chargé d'affaires;Technicien;2362,00;100;7,5;5;1021;COLLABORATEUR
1039;Faure;Louise;louise.faure@ateliernorde.fr;11/02/1993;14/05/2019;CDI;MKT;Responsable marketing;Cadre;4924,00;100;9,5;8;1001;MANAGER
1040;Garcia;Manon;manon.garcia@ateliernorde.fr;08/09/1996;27/05/2019;CDI;MKT;Community manager;Employé;2327,00;100;25;3;1039;COLLABORATEUR
1041;Dumont;Samuel;samuel.dumont@ateliernorde.fr;17/04/2005;13/08/2026;Alternance;MKT;Chargé de marketing;Alternant;1385,00;100;11,5;0;1039;COLLABORATEUR
1042;Guerin;Arthur;arthur.guerin@ateliernorde.fr;23/01/1992;12/12/2017;CDD;MKT;Graphiste;Technicien;2646,00;100;20;6;1039;COLLABORATEUR
1043;Legrand;Inès;ines.legrand@ateliernorde.fr;17/12/1988;09/08/2009;Freelance;MKT;Chargée de marketing;Technicien;5316,00;100;0;0;1039;COLLABORATEUR
1044;Laurent;Eva;eva.laurent@ateliernorde.fr;08/09/1979;30/09/2009;CDI;MKT;Chargée de marketing;Technicien;2588,00;90;12,5;6;1039;COLLABORATEUR
1045;Chevalier;Alice;alice.chevalier@ateliernorde.fr;12/09/1980;11/01/2010;CDI;MKT;Graphiste;Agent de maîtrise;3399,00;100;7,5;6;1039;COLLABORATEUR
1046;David;Manon;manon.david@ateliernorde.fr;18/02/1970;26/08/2017;CDI;MKT;Chargée de marketing;Employé;2227,00;100;29;5;1039;COLLABORATEUR
1047;Fournier;Inès;ines.fournier@ateliernorde.fr;07/11/1969;24/12/2017;CDI;SI;DSI;Cadre;3905,00;90;6;9;1001;MANAGER
1048;Petit;Antoine;antoine.petit@ateliernorde.fr;14/05/2004;04/05/2025;Alternance;SI;Technicien support;Alternant;1338,00;100;11;0;1047;COLLABORATEUR
1049;Martin;Mehdi;mehdi.martin@ateliernorde.fr;05/08/2001;20/03/2026;Alternance;SI;Chef de projet SI;Alternant;1222,00;100;5,5;0;1047;COLLABORATEUR
1050;Perrin;Paul;paul.perrin@ateliernorde.fr;17/10/1997;23/08/2024;CDI;SI;Chef de projet SI;Cadre;4899,00;80;7,5;7;1047;COLLABORATEUR
1051;Girard;Louis;louis.girard@ateliernorde.fr;01/08/1979;29/01/2009;CDI;SI;Développeur;Cadre;5797,00;100;18;4;1047;COLLABORATEUR
1052;Lefebvre;Mathis;mathis.lefebvre@ateliernorde.fr;26/03/1983;17/12/2015;CDI;SI;Développeur;Cadre;6074,00;100;13,5;0;1047;COLLABORATEUR
1053;Lambert;Emma;emma.lambert@ateliernorde.fr;02/02/1991;11/04/2020;CDI;SI;Administratrice systèmes;Technicien;2552,00;100;10,5;3;1047;COLLABORATEUR
1054;Garcia;Julie;julie.garcia@ateliernorde.fr;26/02/1979;07/09/2007;CDD;SI;Développeuse;Cadre;5994,00;100;8,5;9;1047;COLLABORATEUR
1055;Nicolas;Mathis;mathis.nicolas@ateliernorde.fr;16/09/1973;24/08/2011;Freelance;SI;Technicien support;Employé;5093,00;100;0;0;1047;COLLABORATEUR
1056;Thomas;Camille;camille.thomas@ateliernorde.fr;31/08/1970;23/04/2019;CDI;SI;Technicienne support;Technicien;2787,00;100;10;0;1047;COLLABORATEUR
1057;Durand;Jade;jade.durand@ateliernorde.fr;28/04/1968;10/12/2017;CDI;SI;Développeuse;Cadre;6378,00;100;28,5;1;1047;COLLABORATEUR
1058;Muller;Maxime;maxime.muller@ateliernorde.fr;28/09/1992;23/01/2018;CDI;SI;Chef de projet SI;Cadre;5940,00;80;29,5;4;1047;COLLABORATEUR
1059;Perrin;Hugo;hugo.perrin@ateliernorde.fr;02/03/2002;01/10/2026;Stage;SI;Développeur;Stagiaire;620,00;100;0;0;1047;COLLABORATEUR
1060;Robert;Nina;nina.robert@ateliernorde.fr;18/03/1985;18/06/2021;CDI;SI;Administratrice systèmes;Agent de maîtrise;2898,00;100;21;3;1047;COLLABORATEUR
1061;Bertrand;Emma;emma.bertrand@ateliernorde.fr;06/06/1989;16/01/2015;CDI;SI;Administratrice systèmes;Agent de maîtrise;2872,00;100;9;5;1047;COLLABORATEUR
1062;Martinez;Romain;romain.martinez@ateliernorde.fr;23/08/1978;11/09/2020;CDI;SI;Développeur;Cadre;5448,00;100;1;6;1047;COLLABORATEUR
1063;Bertrand;Bastien;bastien.bertrand@ateliernorde.fr;28/02/1966;19/01/2007;CDI;PROD;Responsable de production;Cadre;4737,00;100;8;0;1001;MANAGER
1064;Garnier;Nathan;nathan.garnier@ateliernorde.fr;24/06/1977;26/01/2009;CDI;PROD;Responsable qualité;Agent de maîtrise;3250,00;100;10;5;1063;COLLABORATEUR
1065;Girard;Inès;ines.girard@ateliernorde.fr;06/12/1977;11/11/2019;CDI;PROD;Technicienne de production;Technicien;2665,00;100;3,5;6;1063;COLLABORATEUR
1066;Martin;Louise;louise.martin@ateliernorde.fr;05/08/2003;28/02/2026;Alternance;PROD;Responsable qualité;Alternant;1320,00;100;13,5;0;1063;COLLABORATEUR
1067;Muller;Julie;julie.muller@ateliernorde.fr;17/06/2003;01/10/2026;Stage;PROD;Opératrice;Stagiaire;620,00;100;0;0;1063;COLLABORATEUR
1068;Martin;Nina;nina.martin@ateliernorde.fr;30/01/1975;15/11/2023;CDI;PROD;Responsable qualité;Employé;2007,00;90;9;5;1063;COLLABORATEUR
1069;Garnier;Jade;jade.garnier@ateliernorde.fr;28/06/1971;09/08/2013;CDI;PROD;Opératrice;Employé;1921,00;100;25,5;2;1063;COLLABORATEUR
1070;Roux;Mathis;mathis.roux@ateliernorde.fr;24/05/1978;14/10/2023;CDI;PROD;Opérateur;Agent de maîtrise;3275,00;100;10,5;4;1063;COLLABORATEUR
1071;Legrand;Louis;louis.legrand@ateliernorde.fr;29/11/2004;02/09/2025;Alternance;PROD;Technicien de production;Alternant;1162,00;100;22,5;0;1063;COLLABORATEUR
1072;Faure;Julien;julien.faure@ateliernorde.fr;23/06/1991;12/06/2019;CDI;PROD;Opérateur;Employé;2317,00;100;12,5;5;1063;COLLABORATEUR
1073;Garnier;Lucas;lucas.garnier@ateliernorde.fr;28/01/1996;17/06/2021;CDI;PROD;Technicien de production;Agent de maîtrise;2936,00;90;19;6;1063;COLLABORATEUR
1074;Dubois;Nina;nina.dubois@ateliernorde.fr;24/04/1993;12/06/2020;CDI;PROD;Responsable qualité;Employé;1952,00;100;9;0;1063;COLLABORATEUR
1075;Vincent;Camille;camille.vincent@ateliernorde.fr;14/07/1971;24/06/2010;CDI;PROD;Technicienne de production;Agent de maîtrise;3179,00;100;18,5;3;1063;COLLABORATEUR
1076;Faure;Antoine;antoine.faure@ateliernorde.fr;08/09/1985;22/04/2020;CDI;PROD;Responsable qualité;Technicien;2882,00;80;20,5;1;1063;COLLABORATEUR
1077;Roussel;Lucie;lucie.roussel@ateliernorde.fr;13/01/1984;26/06/2020;CDI;PROD;Technicienne de production;Technicien;2403,00;100;11,5;2;1063;COLLABORATEUR
1078;Bernard;Romain;romain.bernard@ateliernorde.fr;13/05/1965;11/09/2017;CDI;PROD;Responsable qualité;Agent de maîtrise;3220,00;100;18;2;1063;COLLABORATEUR
1079;Perrin;Sarah;sarah.perrin@ateliernorde.fr;04/05/1997;10/08/2026;CDI;PROD;Technicienne de production;Agent de maîtrise;3243,00;100;1;2;1063;COLLABORATEUR
1080;Vincent;Lucas;lucas.vincent@ateliernorde.fr;17/11/1972;03/07/2009;CDD;PROD;Technicien de production;Employé;2363,00;80;7,5;6;1063;COLLABORATEUR
1081;Chevalier;Romain;romain.chevalier@ateliernorde.fr;04/01/1986;08/09/2008;CDD;PROD;Technicien de production;Employé;2256,00;100;23,5;0;1063;COLLABORATEUR
1082;Legrand;Chloé;chloe.legrand@ateliernorde.fr;28/02/1995;09/12/2018;CDI;PROD;Technicienne de production;Agent de maîtrise;3253,00;100;1;4;1063;COLLABORATEUR
1083;Garcia;Elise;elise.garcia@ateliernorde.fr;29/10/1985;25/05/2026;CDI;PROD;Responsable qualité;Agent de maîtrise;3264,00;100;1;3;1063;COLLABORATEUR
1084;Guerin;Emma;emma.guerin@ateliernorde.fr;23/08/1981;15/01/2020;CDI;PROD;Opératrice;Agent de maîtrise;3029,00;100;25;4;1063;COLLABORATEUR
1085;Dubois;Julie;julie.dubois@ateliernorde.fr;21/11/1984;22/12/2014;CDI;PROD;Responsable qualité;Employé;2217,00;100;5,5;0;1063;COLLABORATEUR
1086;Richard;Théo;theo.richard@ateliernorde.fr;08/09/1993;24/06/2014;CDI;PROD;Responsable qualité;Employé;2060,00;80;16,5;4;1063;COLLABORATEUR
1087;Girard;Emma;emma.girard@ateliernorde.fr;15/08/1971;09/09/2022;CDI;LOG;Responsable logistique;Cadre;6241,00;100;24;1;1001;MANAGER
1088;Leroy;Thomas;thomas.leroy@ateliernorde.fr;04/09/1975;17/03/2018;CDI;LOG;Magasinier;Technicien;2471,00;100;16;5;1087;COLLABORATEUR
1089;Masson;Eva;eva.masson@ateliernorde.fr;22/11/1969;20/02/2015;CDI;LOG;Préparatrice de commandes;Agent de maîtrise;3229,00;100;29;0;1087;COLLABORATEUR
1090;François;Louis;louis.francois@ateliernorde.fr;15/12/1996;22/12/2021;CDI;LOG;Gestionnaire de stock;Employé;2001,00;100;18,5;4;1087;COLLABORATEUR
1091;Dupont;Mehdi;mehdi.dupont@ateliernorde.fr;09/05/1985;04/05/2017;CDI;LOG;Gestionnaire de stock;Agent de maîtrise;2701,00;100;7;2;1087;COLLABORATEUR
1092;Bonnet;Louis;louis.bonnet@ateliernorde.fr;23/02/1984;05/01/2012;CDI;LOG;Gestionnaire de stock;Agent de maîtrise;2983,00;100;2,5;3;1087;COLLABORATEUR
1093;Leroy;Lucie;lucie.leroy@ateliernorde.fr;12/03/1990;07/08/2023;CDI;LOG;Gestionnaire de stock;Technicien;2562,00;100;8,5;2;1087;COLLABORATEUR
1094;Rousseau;Pauline;pauline.rousseau@ateliernorde.fr;19/08/1986;12/01/2012;CDI;LOG;Magasinière;Employé;1967,00;100;7;3;1087;COLLABORATEUR
1095;Perrin;Bastien;bastien.perrin@ateliernorde.fr;07/03/1966;29/08/2018;CDI;LOG;Gestionnaire de stock;Agent de maîtrise;2629,00;100;27,5;2;1087;COLLABORATEUR
1096;Henry;Manon;manon.henry@ateliernorde.fr;14/05/1971;15/08/2021;CDI;LOG;Gestionnaire de stock;Agent de maîtrise;2693,00;100;10;2;1087;COLLABORATEUR
1097;Masson;Zoé;zoe.masson@ateliernorde.fr;12/05/1967;28/06/2008;CDI;LOG;Gestionnaire de stock;Employé;1933,00;100;12,5;4;1087;COLLABORATEUR
1098;Michel;Julie;julie.michel@ateliernorde.fr;14/04/1984;28/06/2007;CDI;LOG;Gestionnaire de stock;Technicien;2739,00;100;29,5;0;1087;COLLABORATEUR
1099;Michel;Clara;clara.michel@ateliernorde.fr;26/12/1977;11/05/2012;CDD;LOG;Magasinière;Employé;2029,00;100;21;4;1087;COLLABORATEUR
1100;Robert;Victor;victor.robert@ateliernorde.fr;28/03/2001;23/03/2026;Alternance;LOG;Préparateur de commandes;Alternant;1293,00;100;12;0;1087;COLLABORATEUR
`````

