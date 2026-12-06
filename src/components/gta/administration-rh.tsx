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

/** Date et heure d'une action, à l'heure de Paris (les actions sont enregistrées en UTC). */
const fmtHorodatage = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));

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
                    <td className="py-1.5 pr-2 whitespace-nowrap">{fmtHorodatage(e.le)}</td>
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
