// Administration RH des heures (réservée à RH_ADMIN) :
// - codes rubriques de paie de chaque compteur GTA (D35) ;
// - absences assimilées à du temps de travail effectif pour les heures supplémentaires (D34) ;
// - variables de paie du mois, téléchargeables pour la Paie (D35) ;
// - historique des feuilles de temps, conservé 3 ans (D34).
import { Download, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Absence } from "@/lib/absences/demandes";
import { CATALOGUE_ABSENCES, estAbsence } from "@/lib/absences/types-absence";
import type { Collaborateur } from "@/lib/collaborateurs/types";
import { fmtDate } from "@/lib/format";
import {
  aSupprimer,
  finConservation,
  LIBELLES_ACTION,
  type EntreeHistoriqueHeures,
  type FeuilleTemps,
} from "@/lib/temps/feuilles";
import { JOUR_FERIE } from "@/lib/temps/heures";
import {
  COMPTEURS_PAIE,
  csvVariables,
  erreurCodes,
  RUBRIQUES,
  variablesDuMois,
  type CompteurPaie,
} from "@/lib/temps/paie";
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

const nombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

export function ParametresHeures({
  codes,
  typesTempsEffectif,
  onCodes,
  onTypes,
}: {
  codes: Record<CompteurPaie, string>;
  typesTempsEffectif: string[];
  onCodes: (c: Record<CompteurPaie, string>) => void;
  onTypes: (t: string[]) => void;
}) {
  const [brouillon, setBrouillon] = useState(codes);
  const modifie = JSON.stringify(brouillon) !== JSON.stringify(codes);
  const types = [
    { code: JOUR_FERIE, libelle: "Jours fériés chômés" },
    ...CATALOGUE_ABSENCES.filter((t) => estAbsence(t.code)).map((t) => ({
      code: t.code as string,
      libelle: t.libelle,
    })),
  ];
  return (
    <section className="surface @container space-y-4 p-4" aria-labelledby="titre-rubriques">
      <h3 id="titre-rubriques" className="font-display text-lg">
        Heures et Paie
      </h3>
      <div className="grid gap-6 @3xl:grid-cols-2">
        <div className="space-y-2">
          <p className="text-sm font-medium">Code rubrique de paie de chaque compteur</p>
          <p className="text-xs text-muted-foreground">
            Reprenez les codes du module Paie : la valorisation se fait alors sans ressaisie.
          </p>
          <table className="w-full text-sm">
            <tbody>
              {COMPTEURS_PAIE.map((c) => (
                <tr key={c} className="border-t border-border">
                  <td className="py-1 pr-2">
                    {RUBRIQUES[c].libelle}
                    <span className="block text-[0.7rem] text-muted-foreground">
                      en {RUBRIQUES[c].unite} · {RUBRIQUES[c].detail}
                    </span>
                  </td>
                  <td className="w-28">
                    <Input
                      className="h-8"
                      aria-label={`Code rubrique : ${RUBRIQUES[c].libelle}`}
                      value={brouillon[c]}
                      onChange={(e) => setBrouillon({ ...brouillon, [c]: e.target.value })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Button
            size="sm"
            disabled={!modifie}
            onClick={() => {
              const e = erreurCodes(brouillon);
              if (e) return void toast.error(e);
              onCodes(brouillon);
              toast.success("Codes rubriques enregistrés");
            }}
          >
            Enregistrer les codes
          </Button>
        </div>
        <fieldset className="space-y-1">
          <legend className="text-sm font-medium">Absences comptées comme travail effectif</legend>
          <p className="pb-1 text-xs text-muted-foreground">
            Règle légale : seules les heures réellement travaillées déclenchent des heures
            supplémentaires ; jours fériés chômés, congés payés, RTT ou maladie ne comptent pas,
            sauf accord collectif ou usage contraire (Cass. soc., 1er déc. 2004, n° 02-21.304 ; 17
            nov. 2021, n° 19-15.374). Cochez seulement ce qu'un accord de l'entreprise prévoit.
          </p>
          <div className="max-h-64 space-y-0.5 overflow-y-auto pr-1">
            {types.map((t) => (
              <label key={t.code} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="accent-primary"
                  checked={typesTempsEffectif.includes(t.code)}
                  onChange={(e) =>
                    onTypes(
                      e.target.checked
                        ? [...typesTempsEffectif, t.code]
                        : typesTempsEffectif.filter((x) => x !== t.code),
                    )
                  }
                />
                {t.libelle}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </section>
  );
}

export function VariablesPaie({
  personnes,
  absences,
  feuilles,
  codes,
  typesTempsEffectif,
  moisInitial,
}: {
  personnes: Collaborateur[];
  absences: Absence[];
  feuilles: FeuilleTemps[];
  codes: Record<CompteurPaie, string>;
  typesTempsEffectif: string[];
  moisInitial: string; // AAAA-MM
}) {
  const [mois, setMois] = useState(moisInitial);
  const lignes = variablesDuMois(mois, personnes, absences, feuilles, codes, typesTempsEffectif);
  const nom = new Map(personnes.map((p) => [p.id, `${p.prenom} ${p.nom}`]));
  function telecharger() {
    const url = URL.createObjectURL(
      new Blob(["﻿" + csvVariables(mois, lignes)], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `variables-paie-${mois}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <section className="surface space-y-3 p-4" aria-labelledby="titre-variables">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="titre-variables" className="font-display text-lg">
          Variables de paie du mois
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="month"
            className="h-9 w-40"
            aria-label="Mois"
            value={mois}
            onChange={(e) => setMois(e.target.value)}
          />
          <Button size="sm" variant="outline" disabled={lignes.length === 0} onClick={telecharger}>
            <Download /> Fichier pour la Paie (CSV)
          </Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Feuilles de temps et absences validées uniquement. Heures supplémentaires rattachées au mois
        du dimanche de la semaine ; absences pour leur partie comprise dans le mois.
      </p>
      {lignes.length === 0 ? (
        <p className="text-sm text-muted-foreground">Rien à transmettre pour ce mois.</p>
      ) : (
        <div className="max-h-96 overflow-auto">
          <table className="w-full text-xs">
            <thead className="text-left text-muted-foreground">
              <tr>
                <th className="py-1 pr-2 font-medium">Collaborateur</th>
                <th className="pr-2 font-medium">Code</th>
                <th className="pr-2 font-medium">Rubrique</th>
                <th className="text-right font-medium">Quantité</th>
              </tr>
            </thead>
            <tbody>
              {lignes.map((l) => (
                <tr key={`${l.idCollaborateur}-${l.compteur}`} className="border-t border-border">
                  <td className="py-1 pr-2">{nom.get(l.idCollaborateur) ?? l.idCollaborateur}</td>
                  <td className="pr-2 font-mono">{l.code}</td>
                  <td className="pr-2">{l.libelle}</td>
                  <td className="text-right tabular-nums">
                    {nombre.format(l.quantite)} {l.unite === "heures" ? "h" : "j"}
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

export function HistoriqueHeures({
  historique,
  personnes,
  aujourdhui,
  onPurger,
}: {
  historique: EntreeHistoriqueHeures[];
  personnes: Collaborateur[];
  aujourdhui: string;
  onPurger: (ids: string[]) => void;
}) {
  const [idPersonne, setIdPersonne] = useState("");
  const nom = (id: string) => {
    const p = personnes.find((x) => x.id === id);
    return p ? `${p.prenom} ${p.nom}` : id;
  };
  const lignes = historique
    .filter((e) => !idPersonne || e.idCollaborateur === idPersonne)
    .sort((a, b) => b.le.localeCompare(a.le));
  const perimees = historique.filter((e) => aSupprimer(e, aujourdhui));
  const concernes = [...new Set(historique.map((e) => e.idCollaborateur))];
  const ecart = (e: EntreeHistoriqueHeures) =>
    e.avant
      ? Object.keys(e.apres)
          .filter((d) => e.avant![d] !== e.apres[d])
          .map(
            (d) =>
              `${fmtDate(d)} : ${nombre.format(e.avant![d] ?? 0)} → ${nombre.format(e.apres[d] ?? 0)} h`,
          )
          .join(" ; ")
      : "";
  return (
    <section className="surface space-y-3 p-4" aria-labelledby="titre-historique-heures">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="titre-historique-heures" className="font-display text-lg">
          Historique des feuilles de temps
        </h3>
        <select
          className="h-8 rounded-md border border-input bg-card px-2 text-sm"
          aria-label="Collaborateur"
          value={idPersonne}
          onChange={(e) => setIdPersonne(e.target.value)}
        >
          <option value="">Tous les collaborateurs</option>
          {concernes.map((id) => (
            <option key={id} value={id}>
              {nom(id)}
            </option>
          ))}
        </select>
      </div>
      <p className="text-xs text-muted-foreground">
        Consultable uniquement par les administrateurs RH, en cas de contentieux. Conservé 3 ans,
        délai pour réclamer un salaire (C. trav., art. L3245-1) ; le minimum légal pour les
        documents de décompte des heures est d'un an (art. D3171-16).
      </p>
      {perimees.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md bg-warning/15 p-2 text-xs">
          {perimees.length} ligne(s) de plus de 3 ans à supprimer.
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (
                window.confirm(
                  `Supprimer définitivement ${perimees.length} ligne(s) de plus de 3 ans ?`,
                )
              )
                onPurger(perimees.map((e) => e.id));
            }}
          >
            <Trash2 /> Supprimer
          </Button>
        </div>
      )}
      {lignes.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucune action enregistrée.</p>
      ) : (
        <div className="max-h-96 overflow-auto">
          <table className="w-full text-xs">
            <thead className="text-left text-muted-foreground">
              <tr>
                <th className="py-1 pr-2 font-medium">Quand</th>
                <th className="pr-2 font-medium">Collaborateur</th>
                <th className="pr-2 font-medium">Semaine</th>
                <th className="pr-2 font-medium">Action</th>
                <th className="pr-2 font-medium">Par</th>
                <th className="pr-2 font-medium">Détail</th>
                <th className="font-medium">Garder jusqu'au</th>
              </tr>
            </thead>
            <tbody>
              {lignes.map((e) => (
                <tr
                  key={e.id}
                  className={cn(
                    "border-t border-border align-top",
                    aSupprimer(e, aujourdhui) && "text-muted-foreground",
                  )}
                >
                  <td className="py-1 pr-2 whitespace-nowrap">{fmtHorodatage(e.le)}</td>
                  <td className="pr-2">{nom(e.idCollaborateur)}</td>
                  <td className="pr-2 whitespace-nowrap">{fmtDate(e.lundi)}</td>
                  <td className="pr-2">{LIBELLES_ACTION[e.action]}</td>
                  <td className="pr-2">{nom(e.par)}</td>
                  <td className="pr-2">
                    {e.motif && <span className="block">Motif : {e.motif}</span>}
                    {ecart(e)}
                  </td>
                  <td className="whitespace-nowrap">{fmtDate(finConservation(e.le))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
