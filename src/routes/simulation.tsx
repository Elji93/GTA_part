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
