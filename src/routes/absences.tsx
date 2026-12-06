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
  Plus,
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
import { ResumeFiche, type OngletFiche } from "@/components/gta/resume-fiche";
import { FeuilleATraiter, FeuilleDeTemps } from "@/components/gta/feuille-temps";
import {
  HistoriqueHeures,
  ParametresHeures,
  VariablesPaie,
} from "@/components/gta/administration-heures";
import {
  entreeHistorique,
  envoyerFeuille,
  feuillesATraiter,
  modifierBrouillon,
  modifierEtValider,
  refuserFeuille,
  validerFeuille,
  type ActionHistorique,
  type FeuilleTemps,
} from "@/lib/temps/feuilles";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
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
  estJourOuvre,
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
import {
  cleNotification,
  notificationsDe,
  notificationsFeuilles,
  type Notification,
} from "@/lib/absences/notifications";
import { retirerSolidariteRtt } from "@/lib/absences/solidarite";
import {
  LIBELLES_ROLE,
  lignesDuPlanning,
  type FiltresPlanning,
  type TriPlanning,
} from "@/lib/absences/planning";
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
      {/* Notifications de la GTA (D26, D33) : en haut à droite, fonds foncés et texte blanc
          (contraste supérieur à 9:1). Placé en premier pour être prêt avant les notifications. */}
      <Toaster
        id={TOASTER_NOTIFICATIONS}
        position="top-right"
        offset={{ top: 16, right: 16 }}
        mobileOffset={{ top: 72, right: 12, left: 12 }}
        visibleToasts={4}
        expand
        toastOptions={{
          classNames: {
            toast: "!border-0 !shadow-xl !text-white",
            title: "!font-semibold",
            description: "!text-white/90",
            success: "!bg-[#14532D]",
            error: "!bg-[#7F1D1D]",
            warning: "!bg-[#1C1917] !border-l-4 !border-l-[var(--gta)]",
            info: "!bg-[#1E3A8A]",
            actionButton: "!bg-white !text-[#1C1917] !font-semibold",
          },
        }}
      />
      <ContenuAbsences />
    </div>
  );
}

// Démonstration : en développement, ou dans la démo publique (GitHub Pages, construite avec
// VITE_DEMO_PUBLIQUE=true). Cette démo n'a ni serveur ni base ni compte réel : données fictives
// du CSV, gardées dans le navigateur de chaque visiteur. Elle n'est JAMAIS activée dans Lovable.
const DEMO_PUBLIQUE = import.meta.env["VITE_DEMO_PUBLIQUE"] === "true";
/** Zone des notifications flottantes de la GTA (distincte des messages de confirmation). */
const TOASTER_NOTIFICATIONS = "notifications-gta";
/** Notifications déjà affichées pendant cette visite : chacune ne s'affiche qu'une fois. */
const notificationsDejaAffichees = new Set<string>();

const MODE_DEMO = import.meta.env.DEV || DEMO_PUBLIQUE;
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
const ONGLETS_FICHE: { valeur: OngletFiche; libelle: string }[] = [
  { valeur: "calendrier", libelle: "Calendrier" },
  { valeur: "heures", libelle: "Heures" },
  { valeur: "demandes", libelle: "Demandes" },
  { valeur: "compteurs", libelle: "Compteurs" },
  { valeur: "historique", libelle: "Historique" },
];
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
  // Fiche individuelle : un onglet à la fois (D31).
  const [ongletFiche, setOngletFiche] = useState<OngletFiche>("calendrier");
  // Sur téléphone et tablette, le formulaire s'ouvre dans un panneau par-dessus la page.
  const [petitEcran, setPetitEcran] = useState(false);
  useEffect(() => {
    const requete = window.matchMedia("(max-width: 1023px)");
    const maj = () => setPetitEcran(requete.matches);
    maj();
    // Vue par défaut du calendrier : le mois sur téléphone et tablette, l'année sur grand écran.
    if (requete.matches) setEchelle("mois");
    requete.addEventListener("change", maj);
    return () => requete.removeEventListener("change", maj);
  }, []);
  const [dateRef, setDateRef] = useState(aujourdhui);
  const annee = Number(dateRef.slice(0, 4));
  // Le planning a son propre mois, indépendant de l'année affichée dans le calendrier individuel.
  const [moisPlanning, setMoisPlanning] = useState({
    annee: Number(aujourdhui.slice(0, 4)),
    mois: Number(aujourdhui.slice(5, 7)),
  });
  const [service, setService] = useState(TOUS);
  const [role, setRole] = useState<FiltresPlanning["role"]>(TOUS);
  const [tri, setTri] = useState<TriPlanning>("service");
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
    if (!MODE_DEMO) return; // en production (Lovable), l'import ci-dessous est retiré : le CSV n'est pas publié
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
  // Filtres et tri du planning (D32) ; le rôle et le tri sont proposés aux administrateurs RH.
  const lignesPlanning = lignesDuPlanning(visibles, {
    service,
    role: estAdministrateur(utilisateur) ? role : TOUS,
    texte: recherche,
    tri: estAdministrateur(utilisateur) ? tri : "service",
  });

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

  // Feuilles de temps en attente que cet utilisateur peut valider (manager, délégataire ou RH, D34).
  const aTraiterFeuilles = feuillesATraiter(donnees.feuillesTemps, parIdMap, (p) =>
    peutTraiter(utilisateur, p),
  );

  // Notifications (D26) : décisions sur mes demandes et mes heures, et ce que je dois traiter.
  const lues = new Set(donnees.notificationsLues[utilisateur.id] ?? []);
  const notifications = [
    ...notificationsDe(utilisateur.id, donnees.absences, aTraiter, parIdMap, lues),
    ...notificationsFeuilles(
      utilisateur.id,
      donnees.feuillesTemps,
      aTraiterFeuilles,
      parIdMap,
      lues,
    ),
  ];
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
    setRole(TOUS);
    setTri("service");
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

  /** Enregistre une feuille de temps et, si besoin, la ligne d'historique (RH seulement). */
  const enregistrerFeuille = (
    avant: FeuilleTemps,
    apres: FeuilleTemps,
    action: ActionHistorique | null,
  ) =>
    modifier((d) => ({
      ...d,
      feuillesTemps: [...d.feuillesTemps.filter((x) => x.id !== apres.id), apres],
      historiqueHeures: action
        ? [
            ...d.historiqueHeures,
            entreeHistorique(action, avant, apres, utilisateur.id, new Date().toISOString()),
          ]
        : d.historiqueHeures,
    }));

  const majAbsence = (a: Absence) =>
    modifier((d) => ({ ...d, absences: d.absences.map((x) => (x.id === a.id ? a : x)) }));

  // Colonne de droite seulement si elle a quelque chose à montrer (sinon la fiche prend toute la largeur).
  const colonneDroite =
    vueActive !== "individuel" ||
    (!petitEcran && !!selection) ||
    aTraiter.length > 0 ||
    aTraiterFeuilles.length > 0 ||
    utilisateur.profil !== "COLLABORATEUR" ||
    actives.some((a) => a.idDelegataire === utilisateur.id);

  // Formulaire de saisie : colonne de droite sur grand écran, panneau sur téléphone et tablette.
  const formulaire = personneSelection && selection && (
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
  );

  /** Bouton « Poser une absence » : ouvre le formulaire au prochain jour ouvré (dates modifiables). */
  function poserAbsence(personne: Collaborateur) {
    let jour = aujourdhui;
    while (!estJourOuvre(jour)) jour = ajouterJours(jour, 1);
    setSelection({ idPersonne: personne.id, debut: jour, fin: jour });
    setAttendFin(false);
  }

  // Liste « Mes demandes » (actions : envoyer, annuler, marquer comme lu), affichée dans la colonne
  // de droite pour le planning, et dans l'onglet « Demandes » de sa propre fiche.
  const blocMesDemandes = (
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
                <Button size="sm" variant="ghost" onClick={() => marquerLues([cleNotification(a)])}>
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
  );

  return (
    <div className={cn("space-y-6", petitEcran && vueActive === "individuel" && "pb-20")}>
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
        <span className="font-medium">
          {DEMO_PUBLIQUE ? "Démonstration publique :" : "Mode développement :"}
        </span>
        <span>
          {DEMO_PUBLIQUE
            ? "comptes simulés et données fictives, gardées uniquement dans votre navigateur."
            : "compte simulé, absences gardées dans ce navigateur en attendant la connexion et la base."}
        </span>
        <label className="flex w-full min-w-0 items-center gap-2 sm:ml-auto sm:w-auto">
          Compte
          <select
            className="h-8 min-w-0 flex-1 rounded-md border border-input bg-card px-2 sm:flex-none"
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
      <div className={cn("grid gap-6", colonneDroite && "lg:grid-cols-[minmax(0,1fr)_21rem]")}>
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
              <ParametresHeures
                codes={donnees.codesPaie}
                typesTempsEffectif={donnees.typesTempsEffectif}
                onCodes={(codesPaie) => modifier((d) => ({ ...d, codesPaie }))}
                onTypes={(typesTempsEffectif) => modifier((d) => ({ ...d, typesTempsEffectif }))}
              />
              <VariablesPaie
                personnes={collaborateurs}
                absences={donnees.absences}
                feuilles={donnees.feuillesTemps}
                codes={donnees.codesPaie}
                typesTempsEffectif={donnees.typesTempsEffectif}
                moisInitial={aujourdhui.slice(0, 7)}
              />
              <HistoriqueHeures
                historique={donnees.historiqueHeures}
                personnes={collaborateurs}
                aujourdhui={aujourdhui}
                onPurger={(ids) =>
                  modifier((d) => ({
                    ...d,
                    historiqueHeures: d.historiqueHeures.filter((e) => !ids.includes(e.id)),
                  }))
                }
              />
            </>
          ) : vueActive === "bilan" ? (
            <BilanRh
              personnes={visibles}
              absences={donnees.absences}
              compteursDe={compteursDe}
              aujourdhui={aujourdhui}
              onOuvrirPersonne={ouvrirCalendrier}
              feuilles={donnees.feuillesTemps}
              typesTempsEffectif={donnees.typesTempsEffectif}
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
                {estAdministrateur(utilisateur) && (
                  <>
                    <select
                      className="h-9 rounded-md border border-input bg-card px-2 text-sm"
                      value={role}
                      onChange={(e) => setRole(e.target.value as FiltresPlanning["role"])}
                      aria-label="Filtrer par rôle"
                    >
                      <option value={TOUS}>Tous les rôles</option>
                      {(Object.keys(LIBELLES_ROLE) as (keyof typeof LIBELLES_ROLE)[]).map((r) => (
                        <option key={r} value={r}>
                          {LIBELLES_ROLE[r]}
                        </option>
                      ))}
                    </select>
                    <select
                      className="h-9 rounded-md border border-input bg-card px-2 text-sm"
                      value={tri}
                      onChange={(e) => setTri(e.target.value as TriPlanning)}
                      aria-label="Trier le planning"
                    >
                      <option value="service">Trier par service</option>
                      <option value="nom">Trier par nom</option>
                      <option value="role">Trier par rôle</option>
                    </select>
                  </>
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
              {/* Fiche GTA : en-tête, résumé en 4 cartes, puis un onglet à la fois (D31). */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-2xl leading-tight">
                    {personneAffichee.prenom} {personneAffichee.nom}
                    {personneAffichee.id === moi.id && (
                      <span className="ml-2 text-base text-muted-foreground">(moi)</span>
                    )}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {personneAffichee.intitulePoste} ·{" "}
                    {libelleService(personneAffichee.codeService)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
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
                  {!petitEcran && peutSaisirPour(utilisateur, personneAffichee) && (
                    <Button onClick={() => poserAbsence(personneAffichee)}>
                      <Plus /> Poser une absence
                    </Button>
                  )}
                </div>
              </div>

              <ResumeFiche
                compteurs={compteursDe(personneAffichee)}
                soldes={soldesDe(personneAffichee)}
                absences={absencesVisibles.filter((a) => a.idCollaborateur === personneAffichee.id)}
                aujourdhui={aujourdhui}
                tauxTempsTravail={personneAffichee.tauxTempsTravail}
                onOuvrir={setOngletFiche}
              />

              <div
                className="grid grid-cols-5 border-b border-border sm:flex sm:gap-1"
                role="tablist"
                aria-label="Fiche GTA"
              >
                {ONGLETS_FICHE.map((o) => (
                  <button
                    key={o.valeur}
                    type="button"
                    role="tab"
                    aria-selected={ongletFiche === o.valeur}
                    onClick={() => setOngletFiche(o.valeur)}
                    className={cn(
                      "-mb-px min-w-0 truncate border-b-2 px-1 py-2 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:px-3 sm:text-sm",
                      ongletFiche === o.valeur
                        ? "border-primary text-foreground"
                        : "border-transparent text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {o.libelle}
                  </button>
                ))}
              </div>

              {ongletFiche === "calendrier" && (
                <>
                  <div className="flex flex-wrap items-center gap-2">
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
                  </div>
                  <VueCalendrier
                    echelle={echelle}
                    dateRef={dateRef}
                    absences={absencesVisibles.filter(
                      (a) => a.idCollaborateur === personneAffichee.id,
                    )}
                    aujourdhui={aujourdhui}
                    selection={selection?.idPersonne === personneAffichee.id ? selection : null}
                    onClicJour={(jour) => clicJour(personneAffichee, jour)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Cliquez sur un jour pour commencer une absence, puis sur le dernier jour ; ou
                    utilisez « Poser une absence ».
                  </p>
                </>
              )}

              {ongletFiche === "heures" && (
                <FeuilleDeTemps
                  key={`heures-${personneAffichee.id}`}
                  personne={personneAffichee}
                  feuilles={donnees.feuillesTemps.filter(
                    (f) => f.idCollaborateur === personneAffichee.id,
                  )}
                  absences={absencesDe(personneAffichee.id)}
                  aujourdhui={aujourdhui}
                  typesTempsEffectif={donnees.typesTempsEffectif}
                  estSaFeuille={personneAffichee.id === moi.id}
                  onEnregistrer={(f, heures, commentaire) => {
                    const r = modifierBrouillon(f, heures, commentaire);
                    if (!r.ok) return void toast.error(r.erreur);
                    enregistrerFeuille(f, r.valeur, null);
                    toast.success("Feuille de temps enregistrée");
                  }}
                  onEnvoyer={(f, heures, commentaire) => {
                    const r = modifierBrouillon(f, heures, commentaire);
                    if (!r.ok) return void toast.error(r.erreur);
                    const e = envoyerFeuille(r.valeur, aujourdhui);
                    if (!e.ok) return void toast.error(e.erreur);
                    enregistrerFeuille(f, e.valeur, "ENVOI");
                    toast.success("Feuille envoyée à votre manager pour validation");
                  }}
                />
              )}

              {ongletFiche === "demandes" &&
                (personneAffichee.id === moi.id ? (
                  blocMesDemandes
                ) : (
                  <section className="surface space-y-3 p-4">
                    <p className="eyebrow">Demandes de {personneAffichee.prenom}</p>
                    {absencesVisibles
                      .filter(
                        (a) =>
                          a.idCollaborateur === personneAffichee.id &&
                          (a.statut === "EN_ATTENTE" || a.dateFin >= aujourdhui),
                      )
                      .sort((a, b) => a.dateDebut.localeCompare(b.dateDebut))
                      .map((a) => (
                        <LigneAbsence key={a.id} a={a} />
                      ))}
                    {!absencesVisibles.some(
                      (a) =>
                        a.idCollaborateur === personneAffichee.id &&
                        (a.statut === "EN_ATTENTE" || a.dateFin >= aujourdhui),
                    ) && (
                      <p className="text-sm text-muted-foreground">
                        Aucune demande en cours ou à venir.
                      </p>
                    )}
                  </section>
                ))}

              {ongletFiche === "compteurs" && (
                <>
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
                  <SuiviCompteurs
                    key={`suivi-${personneAffichee.id}`}
                    personne={personneAffichee}
                    absences={absencesVisibles.filter(
                      (a) => a.idCollaborateur === personneAffichee.id,
                    )}
                    aujourdhui={aujourdhui}
                  />
                </>
              )}

              {ongletFiche === "historique" && (
                <HistoriqueAbsences
                  personne={personneAffichee}
                  absences={absencesVisibles}
                  aujourdhui={aujourdhui}
                  nomDe={(id) => {
                    const c = parId(id);
                    return c ? `${c.prenom} ${c.nom}` : id;
                  }}
                />
              )}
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

        {colonneDroite && (
          <aside
            className="space-y-4 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:self-start lg:overflow-y-auto lg:pr-1"
            aria-label="Demandes"
          >
            {!petitEcran && selection && personneSelection && formulaire}

            {aTraiterFeuilles.length > 0 && (
              <section className="surface space-y-3 p-4" aria-label="Heures à valider">
                <p className="eyebrow">Heures à valider ({aTraiterFeuilles.length})</p>
                {aTraiterFeuilles.map((f) => {
                  const p = parId(f.idCollaborateur)!;
                  const decision = { par: utilisateur.id, le: new Date().toISOString() };
                  return (
                    <FeuilleATraiter
                      key={f.id}
                      feuille={f}
                      personne={p}
                      absences={absencesDe(p.id)}
                      typesTempsEffectif={donnees.typesTempsEffectif}
                      nouvelle={nonLues.has(`${f.id}:EN_ATTENTE`)}
                      onValider={() => {
                        const r = validerFeuille(f, decision);
                        if (!r.ok) return void toast.error(r.erreur);
                        enregistrerFeuille(f, r.valeur, "VALIDATION");
                        toast.success(`Heures de ${p.prenom} ${p.nom} validées`);
                      }}
                      onRefuser={(motif) => {
                        const r = refuserFeuille(f, { ...decision, motif });
                        if (!r.ok) return void toast.error(r.erreur);
                        enregistrerFeuille(f, r.valeur, "REFUS");
                        toast.success("Feuille refusée");
                      }}
                      onModifier={(heures, motif) => {
                        const r = modifierEtValider(f, heures, { ...decision, motif });
                        if (!r.ok) return void toast.error(r.erreur);
                        enregistrerFeuille(f, r.valeur, "MODIFICATION");
                        toast.success(`Heures de ${p.prenom} ${p.nom} modifiées et validées`);
                      }}
                    />
                  );
                })}
              </section>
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

            {vueActive !== "individuel" && blocMesDemandes}
          </aside>
        )}
      </div>

      {petitEcran && (
        <Sheet
          open={!!selection && !!personneSelection}
          onOpenChange={(ouvert) => {
            if (!ouvert) {
              setSelection(null);
              setAttendFin(false);
            }
          }}
        >
          <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto">
            <SheetTitle className="sr-only">Nouvelle saisie</SheetTitle>
            <SheetDescription className="sr-only">
              Choisissez le type et les dates, puis enregistrez.
            </SheetDescription>
            {formulaire}
          </SheetContent>
        </Sheet>
      )}

      {/* Sur téléphone : bouton flottant toujours accessible. */}
      {petitEcran &&
        vueActive === "individuel" &&
        !selection &&
        peutSaisirPour(utilisateur, personneAffichee) && (
          <Button
            className="fixed right-4 bottom-4 z-30 rounded-full shadow-lg"
            size="lg"
            onClick={() => poserAbsence(personneAffichee)}
          >
            <Plus /> Poser une absence
          </Button>
        )}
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
    const nouvelles = notifications.filter((n) => !notificationsDejaAffichees.has(n.cle));
    nouvelles.forEach((n) => notificationsDejaAffichees.add(n.cle));
    nouvelles.slice(0, 3).forEach((n) => {
      const options = {
        toasterId: TOASTER_NOTIFICATIONS,
        id: n.cle, // une notification n'est jamais affichée deux fois
        description: n.detail,
        duration: 10000,
        action: { label: "Lu", onClick: () => onLire([n.cle]) },
      };
      if (n.genre === "VALIDEE") toast.success(n.titre, options);
      else if (n.genre === "A_TRAITER") toast.warning(n.titre, options);
      else toast.error(n.titre, options);
    });
    if (nouvelles.length > 3)
      toast.info(
        `${nouvelles.length - 3} autre(s) notification(s) : voir la cloche en haut de la page`,
        { toasterId: TOASTER_NOTIFICATIONS, id: "notifications-autres", duration: 10000 },
      );
    // Une seule fois par compte affiché (la page remonte ce composant avec key = compte).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
