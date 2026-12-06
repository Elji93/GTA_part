// Résumé visuel de la fiche GTA d'une personne (décision D31) : l'essentiel en 4 cartes cliquables.
// - CP et RTT : solde disponible en grand, jauge, détail N-2 / N-1 / N dépliable ;
// - CET : jours épargnés ;
// - Demandes : demandes en attente et prochaine absence validée.
// Un clic sur une carte ouvre l'onglet correspondant (Compteurs ou Demandes).
import { CalendarClock, ChevronDown, PiggyBank } from "lucide-react";
import { useState } from "react";
import { libellesPeriodes, PERIODES, total, type Compteurs } from "@/lib/absences/compteurs";
import { soldeDisponible, type Absence, type Soldes } from "@/lib/absences/demandes";
import { DROITS_ANNUELS } from "@/lib/absences/suivi-mensuel";
import { estAbsence, infoAbsence } from "@/lib/absences/types-absence";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const nombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const j = (n: number) => `${nombre.format(n)} j`;

export type OngletFiche = "calendrier" | "heures" | "demandes" | "compteurs" | "historique";

export function ResumeFiche({
  compteurs,
  soldes,
  absences,
  aujourdhui,
  tauxTempsTravail,
  onOuvrir,
}: {
  compteurs: Compteurs;
  soldes: Soldes;
  absences: Absence[]; // absences de la personne
  aujourdhui: string;
  tauxTempsTravail: number;
  onOuvrir: (onglet: OngletFiche) => void;
}) {
  const enAttente = absences.filter((a) => a.statut === "EN_ATTENTE");
  const prochaine = absences
    .filter((a) => a.statut === "VALIDEE" && estAbsence(a.type) && a.dateFin >= aujourdhui)
    .sort((a, b) => a.dateDebut.localeCompare(b.dateDebut))[0];
  const libelles = libellesPeriodes(aujourdhui);

  return (
    <div className="grid grid-cols-2 gap-2 @2xl:grid-cols-4">
      <CarteSolde
        titre="Congés payés"
        court="CP"
        disponible={soldeDisponible(soldes, absences, "CP") ?? 0}
        detail={PERIODES.map((p) => ({ libelle: libelles.cp[p], valeur: compteurs.cp[p] }))}
        total={total(compteurs.cp)}
        reference={DROITS_ANNUELS.cp}
        onOuvrir={() => onOuvrir("compteurs")}
      />
      <CarteSolde
        titre="RTT"
        court="RTT"
        disponible={soldeDisponible(soldes, absences, "RTT") ?? 0}
        detail={PERIODES.map((p) => ({ libelle: libelles.rtt[p], valeur: compteurs.rtt[p] }))}
        total={total(compteurs.rtt)}
        reference={(DROITS_ANNUELS.rtt * tauxTempsTravail) / 100}
        onOuvrir={() => onOuvrir("compteurs")}
      />
      <button
        type="button"
        onClick={() => onOuvrir("compteurs")}
        className="surface flex flex-col items-start gap-1 p-3 text-left transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <PiggyBank className="size-3.5" aria-hidden /> Épargne (CET)
        </span>
        <span className="font-display text-2xl tabular-nums">{j(compteurs.cet)}</span>
        <span className="text-[0.7rem] text-muted-foreground">jours épargnés</span>
      </button>
      <button
        type="button"
        onClick={() => onOuvrir("demandes")}
        className={cn(
          "surface flex flex-col items-start gap-1 p-3 text-left transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          enAttente.length > 0 && "ring-2 ring-warning",
        )}
      >
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <CalendarClock className="size-3.5" aria-hidden /> Demandes
        </span>
        <span className="font-display text-2xl tabular-nums">{enAttente.length}</span>
        <span className="text-[0.7rem] leading-tight text-muted-foreground">
          {enAttente.length > 1 ? "demandes en attente" : "demande en attente"}
          {prochaine && (
            <span className="block text-foreground">
              Prochaine absence : {infoAbsence(prochaine.type).abreviation} le{" "}
              {fmtDate(prochaine.dateDebut)}
            </span>
          )}
        </span>
      </button>
    </div>
  );
}

function CarteSolde({
  titre,
  court,
  disponible,
  detail,
  total: totalCompteur,
  reference,
  onOuvrir,
}: {
  titre: string;
  court: string;
  disponible: number;
  detail: { libelle: string; valeur: number }[];
  total: number;
  reference: number; // droit annuel, pour la jauge
  onOuvrir: () => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const part = reference > 0 ? Math.min(1, Math.max(0, disponible / reference)) : 0;
  return (
    <div className="surface flex flex-col gap-1 p-3">
      <button
        type="button"
        onClick={onOuvrir}
        className="flex flex-col items-start gap-1 rounded-md text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        aria-label={`${titre} : ${j(disponible)} disponibles, voir les compteurs`}
      >
        <span className="text-xs text-muted-foreground">{titre}</span>
        <span className="font-display text-2xl tabular-nums">{j(disponible)}</span>
        <span className="text-[0.7rem] text-muted-foreground">disponibles</span>
      </button>
      {/* Jauge : solde disponible par rapport au droit d'une année complète. */}
      <span
        className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`${Math.round(part * 100)} % d'une année de ${court}`}
      >
        <span
          className="block h-full rounded-full bg-primary"
          style={{ width: `${part * 100}%` }}
        />
      </span>
      <button
        type="button"
        onClick={() => setOuvert((o) => !o)}
        aria-expanded={ouvert}
        className="mt-1 flex items-center gap-1 self-start text-[0.7rem] text-muted-foreground hover:text-foreground"
      >
        Détail <ChevronDown className={cn("size-3 transition-transform", ouvert && "rotate-180")} />
      </button>
      {ouvert && (
        <dl className="space-y-0.5 border-t border-border pt-1 text-[0.7rem]">
          {detail.map((d) => (
            <div key={d.libelle} className="flex justify-between gap-2">
              <dt className="text-muted-foreground">{d.libelle}</dt>
              <dd className="tabular-nums">{j(d.valeur)}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-2 font-medium">
            <dt>Total au compteur</dt>
            <dd className="tabular-nums">{j(totalCompteur)}</dd>
          </div>
        </dl>
      )}
    </div>
  );
}
