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
import { alertesContingent, bilanHeures } from "@/lib/temps/bilan-heures";
import type { FeuilleTemps } from "@/lib/temps/feuilles";
import { CONTINGENT_ANNUEL } from "@/lib/temps/heures";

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
  feuilles = [],
  typesTempsEffectif = [],
}: {
  personnes: Collaborateur[];
  absences: Absence[];
  compteursDe: (c: Collaborateur) => Compteurs;
  aujourdhui: string;
  onOuvrirPersonne: (c: Collaborateur) => void;
  feuilles?: FeuilleTemps[];
  typesTempsEffectif?: string[];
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

      <SectionHeures
        bilan={bilanHeures(
          perimetre,
          absences,
          feuilles,
          periode.debut,
          periode.fin,
          typesTempsEffectif,
        )}
        alertes={alertesContingent(annee, perimetre, absences, feuilles, typesTempsEffectif)}
        titrePeriode={titrePeriode}
        annee={annee}
        onOuvrirPersonne={onOuvrirPersonne}
      />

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

/** Heures supplémentaires et complémentaires validées sur la période (D36). */
function SectionHeures({
  bilan,
  alertes,
  titrePeriode,
  annee,
  onOuvrirPersonne,
}: {
  bilan: ReturnType<typeof bilanHeures>;
  alertes: ReturnType<typeof alertesContingent>;
  titrePeriode: string;
  annee: number;
  onOuvrirPersonne: (c: Collaborateur) => void;
}) {
  const heures = (n: number) => `${fmtNombre(n)} h`;
  const max = Math.max(1, ...bilan.parService.map((s) => s.total));
  return (
    <section className="surface space-y-3 p-4" aria-labelledby="titre-heures">
      <h3 id="titre-heures" className="font-display text-lg">
        Heures supplémentaires · {titrePeriode}
      </h3>
      <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-4">
        <Tuile
          libelle="Majorées à 25 %"
          valeur={heures(bilan.hs25)}
          detail="36e à 43e heure de la semaine"
        />
        <Tuile
          libelle="Majorées à 50 %"
          valeur={heures(bilan.hs50)}
          detail="à partir de la 44e heure"
        />
        <Tuile
          libelle="Complémentaires"
          valeur={heures(bilan.hc10 + bilan.hc25)}
          detail={`temps partiel : ${heures(bilan.hc10)} à 10 %, ${heures(bilan.hc25)} à 25 %`}
        />
        <Tuile
          libelle="Feuilles à valider"
          valeur={String(bilan.enAttente)}
          detail={`${bilan.personnesConcernees} personne(s) avec des heures en plus`}
        />
      </div>
      {bilan.total === 0 ? (
        <p className="text-sm text-muted-foreground">
          Aucune heure supplémentaire validée sur la période.
        </p>
      ) : (
        <div className="grid gap-4 @3xl:grid-cols-2">
          <div>
            <p className="mb-1 text-sm font-medium">Par service</p>
            <ul className="space-y-1.5">
              {bilan.parService.map((s) => (
                <li
                  key={s.service}
                  className="grid grid-cols-[minmax(0,9rem)_1fr_3.5rem] items-center gap-2 text-sm"
                >
                  <span className="truncate">{libelleService(s.service)}</span>
                  <span className="h-2.5 rounded-r bg-muted/60" aria-hidden>
                    <span
                      className="block h-2.5 rounded-r bg-primary"
                      style={{ width: `${(s.total / max) * 100}%` }}
                    />
                  </span>
                  <span className="text-right tabular-nums">{heures(s.total)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-1 text-sm font-medium">Collaborateurs</p>
            <ol className="divide-y divide-border text-sm">
              {bilan.parPersonne.slice(0, 8).map((l) => (
                <li key={l.personne.id} className="flex items-center justify-between gap-2 py-1">
                  <button
                    type="button"
                    className="truncate text-left hover:underline"
                    onClick={() => onOuvrirPersonne(l.personne)}
                  >
                    {l.personne.prenom} {l.personne.nom}
                  </button>
                  <span className="text-xs tabular-nums">
                    {heures(l.total)}
                    {l.hs50 > 0 && (
                      <span className="text-muted-foreground"> · dont {heures(l.hs50)} à 50 %</span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
      <div className="space-y-1">
        <p className="text-sm font-medium">
          Contingent annuel {annee} ({CONTINGENT_ANNUEL} h)
        </p>
        {alertes.length === 0 ? (
          <p className="text-xs text-muted-foreground">Personne n'atteint 80 % du contingent.</p>
        ) : (
          alertes.map((a) => (
            <p
              key={a.personne.id}
              className={cn(
                "rounded-md p-2 text-xs",
                a.depassement > 0 ? "bg-destructive/15" : "bg-warning/15",
              )}
            >
              <strong>
                {a.personne.prenom} {a.personne.nom}
              </strong>{" "}
              : {heures(a.total)} ({Math.round(a.part * 100)} %)
              {a.depassement > 0
                ? ` · ${heures(a.depassement)} au-delà : contrepartie obligatoire en repos de 100 % (entreprise de plus de 20 salariés)`
                : " · proche du contingent"}
            </p>
          ))
        )}
        <p className="text-[0.7rem] text-muted-foreground">
          À défaut d'accord : 220 h par salarié et par an (C. trav., art. D3121-24).
        </p>
      </div>
    </section>
  );
}
