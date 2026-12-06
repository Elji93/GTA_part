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
    // Repliée par défaut pour alléger l'écran (D31) ; ouverte quand une délégation est en cours.
    <details
      className="surface group p-4 [&[open]>summary]:mb-3"
      open={pourMoi.length > 0 || actives.some((a) => a.idManager === idManager)}
    >
      <summary
        id="titre-delegations"
        className="eyebrow flex cursor-pointer list-none items-center justify-between gap-2"
      >
        Délégation des validations
        <span aria-hidden className="transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="space-y-3">
        {pourMoi.length > 0 && (
          <div className="rounded-md border border-primary/50 bg-primary/10 p-2 text-xs">
            {pourMoi.map((a) => (
              <p key={a.idManager}>
                Vous validez pour <strong>{nomDe(parId.get(a.idManager))}</strong>{" "}
                {a.origine === "MANUELLE"
                  ? `jusqu'au ${fmtDate(a.jusquAu!)}`
                  : "(absence en cours)"}
                .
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
                  Aujourd'hui, <strong>{nomDe(parId.get(a.idDelegataire))}</strong> valide à la
                  place de {admin ? nomDe(parId.get(idManager)) : "vous"} (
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
                  Dates préremplies avec la prochaine absence validée (
                  {fmtDate(prochaine.dateDebut)} → {fmtDate(prochaine.dateFin)}).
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
      </div>
    </details>
  );
}
