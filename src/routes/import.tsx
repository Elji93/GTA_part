import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  PencilLine,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ContratPill } from "@/components/hr/contrat-pill";
import { PageHeader } from "@/components/hr/page-header";
import {
  analyserCsv,
  lireFichierTexte,
  remplacerLigne,
  type LigneRejetee,
  type Probleme,
  type ResultatImport,
} from "@/lib/collaborateurs/import-csv";
import { effetSuppression, type ImportEnregistre } from "@/lib/collaborateurs/historique-imports";
import { useCollaborateurs } from "@/lib/collaborateurs/store";
import type { Collaborateur } from "@/lib/collaborateurs/types";
import type { Absence } from "@/lib/absences/demandes";
import { useGtaLocale } from "@/lib/absences/stockage-local";
import { COLONNES_CSV, COLONNES_FACULTATIVES } from "@/lib/collaborateurs/types";
import { libelleService } from "@/lib/config";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/import")({
  head: () => ({
    meta: [
      { title: "Import CSV — RHéunis SIRH" },
      { name: "description", content: "Importez le fichier CSV des collaborateurs : vérification ligne par ligne avant l'import." },
      { property: "og:title", content: "Import CSV — RHéunis SIRH" },
      { property: "og:description", content: "Import du fichier des collaborateurs avec contrôle des erreurs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PageImport,
});

const AIDE_COLONNES: Record<(typeof COLONNES_CSV)[number], string> = {
  id_collaborateur: "Identifiant unique, nombre entier (ex. 1042)",
  nom: "Nom de famille",
  prenom: "Prénom",
  email: "Adresse e-mail",
  date_naissance: "JJ/MM/AAAA ou AAAA-MM-JJ",
  date_embauche: "JJ/MM/AAAA ou AAAA-MM-JJ",
  type_contrat: "CDI, CDD, Alternance, Stage ou Freelance",
  code_service: "Code du service (ex. RH, SI)",
  intitule_poste: "Intitulé du poste",
  niveau_classification: "Ex. Cadre, TAM N2, Employé N3",
  salaire_brut_mensuel: "En euros (ex. 2500 ou 2500,50)",
  taux_temps_travail: "En % (100, 80…) ou 1 / 0,8",
  solde_cp: "Jours de congés payés restants",
  solde_rtt: "Jours de RTT restants",
  id_manager: "Identifiant du manager (vide pour la direction)",
  profil_acces: "RH_ADMIN, MANAGER ou COLLABORATEUR",
};

const AIDE_FACULTATIVES: Record<(typeof COLONNES_FACULTATIVES)[number], string> = {
  niveau_formation: "Dernier diplôme (ex. Bac+3)",
  competences_cles: "Compétences séparées par « | »",
  date_fin_contrat: "Pour les CDD et stages, JJ/MM/AAAA ou AAAA-MM-JJ",
};

function PageImport() {
  const { collaborateurs, remplacer, historique, supprimerDernier } = useCollaborateurs();
  const { donnees: gta } = useGtaLocale();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [survol, setSurvol] = useState(false);
  const [nomFichier, setNomFichier] = useState<string | null>(null);
  const [resultat, setResultat] = useState<ResultatImport | null>(null);
  const [texte, setTexte] = useState<string | null>(null); // contenu du fichier, corrections comprises
  const [lignesCorrigees, setLignesCorrigees] = useState<number[]>([]);

  async function traiterFichier(fichier: File | undefined) {
    if (!fichier) return;
    if (!/\.(csv|txt)$/i.test(fichier.name)) {
      toast.error("Choisissez un fichier .csv");
      return;
    }
    const contenu = await lireFichierTexte(fichier);
    setNomFichier(fichier.name);
    setTexte(contenu);
    setLignesCorrigees([]);
    setResultat(analyserCsv(contenu));
  }

  /** Correction à la main d'une ligne rejetée : le fichier en mémoire est modifié puis revérifié. */
  function corrigerLigne(rejet: LigneRejetee, valeurs: Record<string, string>) {
    if (texte === null) return;
    const nouveauTexte = remplacerLigne(texte, rejet.ligne, valeurs);
    const nouveau = analyserCsv(nouveauTexte);
    setTexte(nouveauTexte);
    setResultat(nouveau);
    setLignesCorrigees((l) => (l.includes(rejet.ligne) ? l : [...l, rejet.ligne]));
    const encore = nouveau.rejets.find((r) => r.ligne === rejet.ligne);
    if (encore) toast.error(`Ligne ${rejet.ligne} : il reste ${encore.problemes.length} erreur(s) à corriger`);
    else toast.success(`Ligne ${rejet.ligne} corrigée : ${rejet.identite} sera importé(e)`);
  }

  function telechargerFichierCorrige() {
    if (texte === null) return;
    const lien = document.createElement("a");
    lien.href = URL.createObjectURL(new Blob([texte], { type: "text/csv;charset=utf-8" }));
    lien.download = (nomFichier ?? "collaborateurs.csv").replace(/\.csv$/i, "") + "-corrige.csv";
    lien.click();
    URL.revokeObjectURL(lien.href);
  }

  function confirmerImport() {
    if (!resultat) return;
    const exclus = resultat.rejets;
    if (
      exclus.length > 0 &&
      !window.confirm(
        `${exclus.length} personne(s) sur ${resultat.totalLignes} ne seront pas importées :\n` +
          exclus.map((r) => `- ligne ${r.ligne} : ${r.identite}`).join("\n") +
          "\n\nImporter quand même les autres ?",
      )
    ) {
      return;
    }
    remplacer(resultat.collaborateurs, {
      fichier: nomFichier ?? "fichier CSV",
      rejetes: resultat.lignesRejetees,
      corrigees: lignesCorrigees.length,
    });
    toast.success(
      `${resultat.collaborateurs.length} collaborateurs importés` +
        (exclus.length > 0 ? ` · ${exclus.length} non importé(s)` : "") +
        (lignesCorrigees.length > 0 ? ` · ${lignesCorrigees.length} ligne(s) corrigée(s) à la main` : ""),
    );
    navigate({ to: "/collaborateurs" });
  }

  function recommencer() {
    setResultat(null);
    setTexte(null);
    setLignesCorrigees([]);
    setNomFichier(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Données"
        title="Import CSV"
        description="Choisissez votre fichier : chaque ligne est vérifiée avant l'import, rien n'est enregistré tant que vous n'avez pas confirmé."
        actions={
          <Button asChild variant="outline">
            <a href={`${import.meta.env.BASE_URL}exemple-collaborateurs.csv`} download>
              <Download /> Fichier d'exemple
            </a>
          </Button>
        }
      />

      <Etapes active={resultat ? 2 : 1} />

      {!resultat && (
        <div className="grid gap-6 lg:grid-cols-5">
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setSurvol(true);
            }}
            onDragLeave={() => setSurvol(false)}
            onDrop={(e) => {
              e.preventDefault();
              setSurvol(false);
              void traiterFichier(e.dataTransfer.files[0]);
            }}
            className={cn(
              "flex min-h-72 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition-colors lg:col-span-3",
              survol ? "border-primary bg-primary/5" : "border-input bg-card hover:border-primary/60",
            )}
          >
            <div className="flex size-16 items-center justify-center rounded-full bg-secondary">
              <Upload className="size-7 text-primary" />
            </div>
            <p className="mt-5 font-display text-2xl">Déposez votre fichier ici</p>
            <p className="mt-1 text-muted-foreground">ou cliquez pour le choisir sur votre ordinateur</p>
            <p className="mt-4 text-xs text-muted-foreground">
              Format .csv · séparateur « ; » ou « , » · export Excel accepté
            </p>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              aria-label="Choisir un fichier CSV"
              onChange={(e) => void traiterFichier(e.target.files?.[0])}
            />
          </label>

          <div className="surface p-6 lg:col-span-2">
            <h2 className="font-display text-xl">Colonnes attendues</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              La première ligne du fichier doit contenir ces 16 noms. Toutes les valeurs sont obligatoires, sauf
              id_manager.
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              {COLONNES_CSV.map((c) => (
                <li key={c} className="flex flex-col">
                  <code className="font-mono text-xs font-semibold text-primary">{c}</code>
                  <span className="text-xs text-muted-foreground">{AIDE_COLONNES[c]}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm text-muted-foreground">Colonnes facultatives :</p>
            <ul className="mt-2 space-y-2 text-sm">
              {COLONNES_FACULTATIVES.map((c) => (
                <li key={c} className="flex flex-col">
                  <code className="font-mono text-xs font-semibold text-primary">{c}</code>
                  <span className="text-xs text-muted-foreground">{AIDE_FACULTATIVES[c]}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {resultat && (
        <Verification
          resultat={resultat}
          nomFichier={nomFichier}
          lignesCorrigees={lignesCorrigees}
          onCorriger={corrigerLigne}
          onTelecharger={telechargerFichierCorrige}
        />
      )}

      {resultat && (
        <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-lift">
          <p className="text-sm">
            {resultat.collaborateurs.length > 0 ? (
              <>
                <span className="font-semibold">
                  {resultat.collaborateurs.length} sur {resultat.totalLignes} collaborateurs
                </span>{" "}
                prêts à être importés
                {resultat.rejets.length > 0 && (
                  <span className="font-semibold text-destructive">
                    {" "}
                    · {resultat.rejets.length} ne {resultat.rejets.length > 1 ? "seront" : "sera"} pas
                    importé{resultat.rejets.length > 1 ? "s" : ""}
                  </span>
                )}
                {collaborateurs.length > 0 && (
                  <span className="text-muted-foreground"> · remplaceront les {collaborateurs.length} actuels</span>
                )}
              </>
            ) : (
              <span className="text-destructive">Aucune ligne valide à importer.</span>
            )}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={recommencer}>
              Choisir un autre fichier
            </Button>
            <Button onClick={confirmerImport} disabled={resultat.collaborateurs.length === 0}>
              <CheckCircle2 />
              {resultat.rejets.length > 0
                ? `Importer ${resultat.collaborateurs.length} sur ${resultat.totalLignes}`
                : "Importer"}
            </Button>
          </div>
        </div>
      )}

      {!resultat && historique.length > 0 && (
        <HistoriqueImports
          historique={historique}
          actuels={collaborateurs}
          absences={gta.absences}
          onSupprimerDernier={() => {
            const supprime = supprimerDernier();
            if (supprime) toast.success(`Import « ${supprime.fichier} » supprimé : la liste précédente est rétablie`);
          }}
        />
      )}
    </div>
  );
}

/** Historique des imports : le plus récent peut être supprimé, ce qui rétablit la liste d'avant. */
function HistoriqueImports({
  historique,
  actuels,
  absences,
  onSupprimerDernier,
}: {
  historique: ImportEnregistre[];
  actuels: Collaborateur[];
  absences: Absence[];
  onSupprimerDernier: () => void;
}) {
  const dernier = historique[0]!;
  const effet = effetSuppression(dernier, actuels);
  const idsRetires = new Set(effet.retires.map((c) => c.id));
  const absencesConcernees = absences.filter((a) => idsRetires.has(a.idCollaborateur)).length;

  function confirmer() {
    const lignes = [
      `Supprimer l'import « ${dernier.fichier} » du ${new Date(dernier.date).toLocaleString("fr-FR")} ?`,
      "",
      `La liste reviendra à ${effet.total} collaborateur(s).`,
      effet.retires.length > 0 ? `${effet.retires.length} personne(s) disparaîtront de la liste.` : "",
      effet.retablis > 0 ? `${effet.retablis} personne(s) de l'import précédent reviendront.` : "",
      absencesConcernees > 0
        ? `Attention : ${absencesConcernees} absence(s) saisie(s) concernent des personnes qui disparaîtront. Elles ne seront plus affichées.`
        : "",
    ].filter((l, i) => l !== "" || i === 1);
    if (window.confirm(lignes.join("\n"))) onSupprimerDernier();
  }

  return (
    <section className="surface overflow-hidden" aria-label="Historique des imports">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
        <div>
          <h2 className="font-display text-xl">Historique des imports</h2>
          <p className="text-sm text-muted-foreground">
            {actuels.length} collaborateurs actuellement. Supprimer le dernier import rétablit la liste d'avant ; on
            peut recommencer pour remonter l'historique.
          </p>
        </div>
      </div>
      <ul className="divide-y divide-border">
        {historique.map((h, i) => (
          <li key={h.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
            <FileSpreadsheet className="size-4 text-muted-foreground" />
            <span className="min-w-0 flex-1">
              <span className="font-medium">{h.fichier}</span>
              <span className="block text-xs text-muted-foreground">
                {new Date(h.date).toLocaleString("fr-FR")} · {h.importes} importé(s)
                {h.rejetes > 0 ? ` · ${h.rejetes} rejeté(s)` : ""}
                {h.corrigees > 0 ? ` · ${h.corrigees} ligne(s) corrigée(s) à la main` : ""}
              </span>
            </span>
            {i === 0 ? (
              <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={confirmer}>
                <Trash2 /> Supprimer cet import
              </Button>
            ) : (
              <span className="text-xs text-muted-foreground">Supprimez d'abord les imports plus récents</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Etapes({ active }: { active: 1 | 2 }) {
  const etapes = ["Choisir le fichier", "Vérifier", "Importer"];
  return (
    <ol className="flex flex-wrap items-center gap-2 text-sm">
      {etapes.map((e, i) => {
        const n = i + 1;
        return (
          <li key={e} className="flex items-center gap-2">
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-full text-xs font-semibold",
                n <= active ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground",
              )}
            >
              {n}
            </span>
            <span className={n <= active ? "font-medium" : "text-muted-foreground"}>{e}</span>
            {n < etapes.length && <span className="mx-2 h-px w-8 bg-border" />}
          </li>
        );
      })}
    </ol>
  );
}

function Verification({
  resultat,
  nomFichier,
  lignesCorrigees,
  onCorriger,
  onTelecharger,
}: {
  resultat: ResultatImport;
  nomFichier: string | null;
  lignesCorrigees: number[];
  onCorriger: (rejet: LigneRejetee, valeurs: Record<string, string>) => void;
  onTelecharger: () => void;
}) {
  if (resultat.colonnesManquantes.length > 0) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6">
        <div className="flex items-start gap-3">
          <XCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
          <div>
            <h2 className="font-display text-xl">Le fichier ne contient pas toutes les colonnes</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Colonnes manquantes dans « {nomFichier} » (vérifiez l'orthographe de la première ligne) :
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {resultat.colonnesManquantes.map((c) => (
                <code key={c} className="rounded-md bg-card px-2 py-1 font-mono text-xs text-destructive">
                  {c}
                </code>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }


  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <FileSpreadsheet className="size-4" /> {nomFichier}
        {lignesCorrigees.length > 0 && (
          <>
            <span>
              · {lignesCorrigees.length} ligne(s) corrigée(s) à la main (lignes {lignesCorrigees.join(", ")})
            </span>
            <Button size="sm" variant="outline" onClick={onTelecharger}>
              <Download /> Télécharger le fichier corrigé
            </Button>
          </>
        )}
      </div>

      {resultat.rejets.length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-5"
        >
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
          <div>
            <p className="font-semibold text-destructive">
              {resultat.rejets.length} collaborateur{resultat.rejets.length > 1 ? "s" : ""} sur{" "}
              {resultat.totalLignes} ne {resultat.rejets.length > 1 ? "seront" : "sera"} pas importé
              {resultat.rejets.length > 1 ? "s" : ""}.
            </p>
            <p className="mt-1 text-sm">
              Les raisons sont détaillées ci-dessous. Vous pouvez corriger chaque ligne à la main, ou
              importer les autres sans elles.
            </p>
          </div>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Compteur label="Lignes lues" valeur={resultat.totalLignes} />
        <Compteur label="Lignes valides" valeur={resultat.collaborateurs.length} ton="succes" />
        <Compteur label="Lignes écartées" valeur={resultat.lignesRejetees} ton={resultat.lignesRejetees ? "erreur" : undefined} />
        <Compteur
          label="Avertissements"
          valeur={resultat.avertissements.length}
          ton={resultat.avertissements.length ? "alerte" : undefined}
        />
      </div>

      {resultat.rejets.length > 0 && (
        <section className="surface overflow-hidden" aria-label="Collaborateurs non importés">
          <div className="flex items-center gap-2 border-b border-border p-5">
            <XCircle className="size-5 text-destructive" />
            <h2 className="font-display text-xl">Collaborateurs non importés et raisons</h2>
          </div>
          <ul className="divide-y divide-border">
            {resultat.rejets.map((rejet) => (
              <PersonneNonImportee key={`${rejet.ligne}-${rejet.problemes.map((p) => p.message).join()}`} rejet={rejet} onCorriger={onCorriger} />
            ))}
          </ul>
        </section>
      )}
      {resultat.avertissements.length > 0 && (
        <ListeProblemes
          titre="Avertissements — ces lignes seront importées, à vérifier"
          problemes={resultat.avertissements}
          icone={<AlertTriangle className="size-5 text-warning" />}
        />
      )}

      {resultat.collaborateurs.length > 0 && (
        <div className="surface overflow-hidden">
          <div className="border-b border-border p-5">
            <h2 className="font-display text-xl">Aperçu</h2>
            <p className="text-sm text-muted-foreground">
              Les {Math.min(8, resultat.collaborateurs.length)} premières lignes valides
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/60 text-left">
                  <th className="eyebrow px-5 py-2.5 font-semibold">ID</th>
                  <th className="eyebrow px-5 py-2.5 font-semibold">Nom</th>
                  <th className="eyebrow px-5 py-2.5 font-semibold">Poste</th>
                  <th className="eyebrow px-5 py-2.5 font-semibold">Service</th>
                  <th className="eyebrow px-5 py-2.5 font-semibold">Contrat</th>
                  <th className="eyebrow px-5 py-2.5 font-semibold">Profil</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {resultat.collaborateurs.slice(0, 8).map((c) => (
                  <tr key={c.id}>
                    <td className="px-5 py-2.5 text-muted-foreground">{c.id}</td>
                    <td className="px-5 py-2.5 font-medium">
                      {c.prenom} {c.nom}
                    </td>
                    <td className="px-5 py-2.5">{c.intitulePoste}</td>
                    <td className="px-5 py-2.5">{libelleService(c.codeService)}</td>
                    <td className="px-5 py-2.5">
                      <ContratPill type={c.typeContrat} />
                    </td>
                    <td className="px-5 py-2.5 text-xs text-muted-foreground">{c.profilAcces}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/** Une personne rejetée : raisons, et formulaire pour corriger à la main les colonnes en erreur. */
function PersonneNonImportee({
  rejet,
  onCorriger,
}: {
  rejet: LigneRejetee;
  onCorriger: (rejet: LigneRejetee, valeurs: Record<string, string>) => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [valeurs, setValeurs] = useState<Record<string, string>>(rejet.valeurs ?? {});
  const colonnesEnErreur = [
    ...new Set(rejet.problemes.map((p) => p.colonne).filter((c): c is string => !!c)),
  ];

  return (
    <li className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-medium">
            {rejet.identite} <span className="text-sm text-muted-foreground">· ligne {rejet.ligne}</span>
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
            {rejet.problemes.map((p, i) => (
              <li key={i}>
                {p.colonne && <code className="font-mono text-xs">{p.colonne}</code>}
                {p.colonne && " : "}
                {p.message}
              </li>
            ))}
          </ul>
        </div>
        {rejet.valeurs ? (
          <Button size="sm" variant={ouvert ? "ghost" : "outline"} onClick={() => setOuvert((o) => !o)}>
            <PencilLine /> {ouvert ? "Fermer" : "Corriger à la main"}
          </Button>
        ) : (
          <p className="max-w-xs text-sm text-muted-foreground">
            Ligne mal découpée : corrigez-la directement dans le fichier, puis importez-le de nouveau.
          </p>
        )}
      </div>

      {ouvert && rejet.valeurs && (
        <form
          className="mt-4 rounded-xl border border-border bg-muted/40 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            onCorriger(rejet, valeurs);
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {colonnesEnErreur.map((colonne) => (
              <label key={colonne} className="flex flex-col gap-1 text-sm">
                <code className="font-mono text-xs font-semibold">{colonne}</code>
                <Input
                  value={valeurs[colonne] ?? ""}
                  onChange={(e) => setValeurs((v) => ({ ...v, [colonne]: e.target.value }))}
                  className="bg-card"
                />
              </label>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            La correction s'applique à cet import, pas au fichier d'origine. Pensez à télécharger le
            fichier corrigé pour les prochains imports.
          </p>
          <div className="mt-3 flex gap-2">
            <Button type="submit" size="sm">
              <CheckCircle2 /> Revérifier la ligne
            </Button>
          </div>
        </form>
      )}
    </li>
  );
}

function Compteur({ label, valeur, ton }: { label: string; valeur: number; ton?: "succes" | "erreur" | "alerte" | undefined }) {
  return (
    <div className="surface p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-2 font-display text-4xl font-medium",
          ton === "succes" && "text-success",
          ton === "erreur" && "text-destructive",
          ton === "alerte" && "text-warning",
        )}
      >
        {valeur}
      </p>
    </div>
  );
}

function ListeProblemes({ titre, problemes, icone }: { titre: string; problemes: Probleme[]; icone: React.ReactNode }) {
  const MAX = 50;
  return (
    <div className="surface overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border p-5">
        {icone}
        <h2 className="font-display text-xl">{titre}</h2>
      </div>
      <div className="max-h-80 overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-muted">
            <tr className="text-left">
              <th className="eyebrow w-20 px-5 py-2.5 font-semibold">Ligne</th>
              <th className="eyebrow w-48 px-5 py-2.5 font-semibold">Colonne</th>
              <th className="eyebrow px-5 py-2.5 font-semibold">Problème</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {problemes.slice(0, MAX).map((p, i) => (
              <tr key={i}>
                <td className="px-5 py-2.5 tabular-nums">{p.ligne}</td>
                <td className="px-5 py-2.5">
                  <code className="font-mono text-xs">{p.colonne ?? "—"}</code>
                </td>
                <td className="px-5 py-2.5">{p.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {problemes.length > MAX && (
          <p className="p-4 text-center text-sm text-muted-foreground">… et {problemes.length - MAX} autres</p>
        )}
      </div>
    </div>
  );
}
