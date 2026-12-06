# Transférer le travail GTA dans Lovable

Le code de la GTA a été préparé et testé dans Claude Code, dans `Téléchargements/PROJET-SIRH-main` : 170 tests passent, recette comprise (mis à jour le 02/12 : correction des personnes non importées, calendrier annuel, types d'absences du droit français, planning de tous les collaborateurs, droits sur toute la hiérarchie, suppression d'un import, compteurs N-2/N-1/N/CET, complément RTT ↔ CP, télétravail, saisie pour autrui réservée aux RH, couleur #C96740 du module, télétravail validé automatiquement, tableau de bord RH, interface entière en terracotta sur la GTA et nouveau nom RHéunis). Lovable est le seul chemin vers GitHub. Il faut donc **recopier ces fichiers dans Lovable**. Lovable les enverra ensuite sur GitHub.

Les fichiers à recopier ne contiennent aucun compte réel ni mot de passe. Ces comptes restent uniquement dans Lovable.

---

## Étape 0 : vérifier que personne n'a modifié ces fichiers dans Lovable

**Fait le 02/12 avec le ZIP GitHub `PROJET-SIRH-main(1).zip` (téléchargé à 15 h 39).** Par rapport à la version du 29 novembre, l'équipe n'avait modifié que 5 fichiers : `AGENTS.md`, `package.json`, `bun.lock`, `drizzle.config.ts` et `roadmap.md`. Ma copie reprend ces 5 fichiers **tels quels**, `AGENTS.md` compris (les 2 règles que j'y avais ajoutées ont été retirées à ta demande). Aucun fichier de la liste ci-dessous n'avait été modifié par l'équipe. Une sauvegarde de ma copie d'avant la fusion est dans `sauvegarde_PROJET-SIRH-main_avant_fusion_zip_2026-12-02.tar.gz`.

**⛔ Transfert en attente d'un nouveau ZIP (confirmé le 02/12).** Le code décrit dans le `AGENTS.md` de l'équipe (`src/lib/collaborateurs/anomalies.ts`, `statut.ts`, archivage et réactivation des collaborateurs, fiches « À corriger ») **existe dans Lovable, mais n'est pas encore sur GitHub**. Coller mes fichiers maintenant l'effacerait. **Ne transfère rien** pour l'instant :
1. Dans Lovable, vérifie que la synchronisation GitHub est active et que le dernier travail y est envoyé (le dépôt GitHub doit contenir `src/lib/collaborateurs/anomalies.ts`).
2. Télécharge un nouveau ZIP depuis GitHub et donne-le-moi.
3. Je refais la fusion : le travail de l'équipe sera gardé tel quel, et j'y ajouterai la GTA. Les fichiers les plus exposés sont `import.tsx`, `collaborateurs.tsx`, `store.tsx`, `import-csv.ts`, `import-csv.test.ts`, `types.ts`, `config.ts`, `app-shell.tsx` et `__root.tsx`.

Si l'équipe modifie encore quelque chose avant le transfert, refais un ZIP et envoie-le-moi.

---

## Nouvelle méthode, conseillée (06/12) : cadrage 14 A, puis un seul fichier et le prompt 14 B

Commence par le **prompt 14 A** (cadrage de la GTA §5.3 à §5.5, sans aucune modification), avec le CDC et le fichier joints. Une fois le cadrage validé, envoie les étapes du découpage une par une. Pour l'intégration du code, joins le fichier **`GTA_RHeunis_pour_Lovable.md`** (dossier SIRH PROJECT) au **prompt 14 B** de `Prompts_Lovable_GTA.md`. L'import, la liste et la fiche collaborateur restent ceux de l'équipe, sauf décision contraire au cadrage. Lovable fusionne lui-même le code avec le travail de l'équipe qu'il a sous les yeux (anomalies, archivage…), après t'avoir posé ses questions sur chaque conflit. C'est la seule méthode qui ne demande pas d'attendre un nouveau ZIP GitHub. Ensuite, le **prompt 15** enregistre la GTA en base et la relie à la Paie.

Les méthodes A et B ci-dessous restent possibles en secours, **après** un nouveau ZIP (voir l'étape 0).

## Méthode A, conseillée : coller dans l'éditeur de code de Lovable

Le résultat est identique au code testé, sans consommer de crédits d'IA.

Pour chaque fichier de la liste, dans l'ordre :
1. Ouvre le fichier dans `Téléchargements/PROJET-SIRH-main`, avec un éditeur de texte qui garde l'UTF-8 (pas Word). Sélectionne tout et copie.
2. Dans Lovable, ouvre l'éditeur de code. Crée le fichier au même emplacement, ou ouvre celui qui existe.
3. Remplace **tout** son contenu par le texte copié, puis enregistre.

Pendant le transfert, l'aperçu peut afficher des erreurs : certains fichiers dépendent d'autres qui ne sont pas encore copiés. C'est normal jusqu'à la fin de la liste.

## Méthode B, de secours : un prompt par fichier

Si l'éditeur de code ne permet pas de modifier les fichiers, envoie ce prompt pour chaque fichier. Remplace le chemin et colle le contenu à la fin :

```text
Je te transmets un fichier préparé et testé en dehors de Lovable. Remplace entièrement le contenu du fichier [CHEMIN] par le texte ci-dessous, ou crée-le s'il n'existe pas. Recopie-le EXACTEMENT : ne reformate rien, ne corrige rien, ne renomme rien, et ne modifie aucun autre fichier. Si un problème t'empêche de le faire, arrête-toi et explique-le-moi.

[COLLER LE CONTENU DU FICHIER]
```

Les gros fichiers (`simulation.tsx`, `import-csv.ts`, `import.tsx`) risquent d'être modifiés par l'IA. Vérifie-les avec l'étape 5.

---

## Fichiers à transférer, dans l'ordre

| # | Fichier | Action |
|---|---|---|
| 1 | `src/lib/collaborateurs/types.ts` | Remplacer |
| 2 | `src/lib/config.ts` | Remplacer |
| 3 | `src/lib/collaborateurs/import-csv.ts` | Remplacer |
| 4 | `src/lib/collaborateurs/import-csv.test.ts` | Remplacer |
| 5 | `src/lib/absences/calendrier.ts` | Créer, avec le nouveau dossier `absences` |
| 6 | `src/lib/absences/periode.ts` | Créer |
| 7 | `src/lib/absences/periode.test.ts` | Créer |
| 8 | `src/lib/droits.ts` | Créer |
| 9 | `src/lib/droits.test.ts` | Créer |
| 10 | `src/lib/absences/compteurs.ts` | Créer. Compteurs CP et RTT par période (N-2, N-1, N) et CET. |
| 11 | `src/lib/absences/compteurs.test.ts` | Créer |
| 12 | `src/lib/absences/types-absence.ts` | Créer. Catalogue des 25 types d'absence du droit français, avec leurs couleurs et sources officielles. |
| 13 | `src/lib/absences/demandes.ts` | Créer |
| 14 | `src/lib/absences/demandes.test.ts` | Créer |
| 15 | `src/lib/absences/calendrier-annuel.ts` | Créer |
| 16 | `src/lib/absences/types-absence.test.ts` | Créer |
| 17 | `src/lib/absences/stockage-local.ts` | Créer. Stockage temporaire des absences dans le navigateur, en attendant la base. |
| 18 | `src/test/fixtures/collaborateurs-cdc.csv` | Créer, avec le nouveau dossier `fixtures`. Copie du CSV fictif, déjà convertie en UTF-8. |
| 19 | `src/test/recette-gta.test.ts` | Créer |
| 20 | `src/lib/collaborateurs/historique-imports.ts` | Créer. Historique et suppression des imports. |
| 21 | `src/lib/collaborateurs/historique-imports.test.ts` | Créer |
| 22 | `src/lib/collaborateurs/store.tsx` | Remplacer |
| 23 | `src/components/gta/style-statut.ts` | Créer, avec le nouveau dossier `gta` |
| 24 | `src/components/gta/calendrier-annuel.tsx` | Créer |
| 25 | `src/components/gta/choix-type-absence.tsx` | Créer. Choix du type par catégories déroulables. |
| 26 | `src/components/gta/planning-collaborateurs.tsx` | Créer. Planning de tous les collaborateurs. |
| 27 | `src/components/hr/app-shell.tsx` | Remplacer. Ajoute « Temps et absences » au menu. |
| 28 | `src/routes/import.tsx` | Remplacer |
| 29 | `src/routes/collaborateurs.tsx` | Remplacer |
| 30 | `src/routes/simulation.tsx` | Créer |
| 31 | `src/routes/absences.tsx` | Créer. Page « Temps et absences » avec le calendrier annuel. |
| 32 | `public/exemple-collaborateurs.csv` | Remplacer. Les identifiants `C001` deviennent `1001`. |
| 33 | `README.md` | Remplacer. Ajoute la note sur les comptes administrateurs et la simulation. |
| 34 | `AGENTS.md` | **Ne rien faire** : identique à la version de l'équipe. |
| 35 | `src/lib/leave.ts` | **Ne rien faire** : gardé tel qu'il est dans le ZIP (il n'est plus utilisé par la GTA, qui passe par `src/lib/absences/`). |
| 36 | `src/lib/leave.test.ts` | **Ne rien faire** : gardé tel quel. |
| 37 | `src/styles.css` | Remplacer, **après l'étape 0** (Lovable modifie souvent ce fichier). Ajoute seulement, à la fin des thèmes, la variable `--gta` (#C96740) et la classe `.module-gta`. Si Lovable l'a modifié, colle uniquement ce bloc à la fin du fichier. |
| 38 | `src/lib/absences/bilan.ts` | Créer. Calculs du tableau de bord RH (bilans GTA). |
| 39 | `src/lib/absences/bilan.test.ts` | Créer |
| 40 | `src/components/gta/bilan-rh.tsx` | Créer. Affichage du tableau de bord RH. |
| 41 | `src/routes/__root.tsx` | Modifier seulement les 5 textes « Équipage » en « RHéunis » (titre, description, auteur). Le reste du fichier appartient à Lovable : ne pas le remplacer. |
| 42 | `src/lib/absences/suivi-mensuel.ts` | Créer. Suivi mensuel des compteurs (acquis, à acquérir, pris). |
| 43 | `src/lib/absences/suivi-mensuel.test.ts` | Créer. Teste aussi les motifs de refus. |
| 44 | `src/lib/absences/motifs-refus.ts` | Créer. Motifs de refus prédéfinis et « Autre ». |
| 45 | `src/components/gta/suivi-compteurs.tsx` | Créer. Tableau de suivi mensuel avec filtres. |
| 46 | `src/lib/absences/delegations.ts` | Créer. Délégation des validations (manuelle et automatique). |
| 47 | `src/lib/absences/notifications.ts` | Créer. Notifications des demandes et décisions. |
| 48 | `src/lib/absences/journal-compteurs.ts` | Créer. Journal des modifications de compteurs. |
| 49 | `src/lib/absences/solidarite.ts` | Créer. Retrait des RTT pour la journée de solidarité. |
| 50 | `src/lib/absences/delegations-notifications.test.ts` | Créer |
| 51 | `src/lib/absences/jours-feries.test.ts` | Créer |
| 52 | `src/components/gta/vue-semaine.tsx` | Créer. Vue semaine du calendrier individuel. |
| 53 | `src/components/gta/notifications.tsx` | Créer. Cloche des notifications. |
| 54 | `src/components/gta/gestion-delegations.tsx` | Créer. Gestion des délégations. |
| 55 | `src/components/gta/administration-rh.tsx` | Créer. Jours fériés, journée de solidarité, journal des compteurs. |
| 56 | `src/lib/absences/historique.ts` | Créer. Historique des 12 derniers mois (CDC §5.3). |
| 57 | `src/lib/absences/historique.test.ts` | Créer |
| 58 | `src/components/gta/historique-absences.tsx` | Créer. Affichage de l'historique. |

**Ne copie pas `src/routeTree.gen.ts`.** Lovable le régénère lui-même quand les pages `simulation.tsx` et `absences.tsx` apparaissent.

---

## Après le transfert : vérifications

### 1. Faire lancer les tests par Lovable

```text
Lance tous les tests du projet (npm test), puis la vérification des types (npx tsc --noEmit). Donne-moi le résultat exact : nombre de tests réussis et échoués, et les messages d'erreur. Ne modifie aucun fichier, même si un test échoue.
```

Attendu : **170 tests réussis, 0 échec** et aucune erreur de types. En cas d'échec, envoie-moi le message exact. Ne laisse pas Lovable « corriger » un test.

### 2. Tester l'import dans l'aperçu

Ouvre `/import` et dépose le vrai `collaborateurs.csv`. Le rapport doit afficher **100 lignes lues, 98 valides, 2 écartées (lignes 39 et 101) et 0 avertissement**, avec l'alerte « 2 collaborateurs sur 100 ne seront pas importés » et leurs raisons. Corrige à la main la ligne 39 (ma.muller@entreprise.fr) et la ligne 101 (em.garcia@entreprise.fr) : le total doit passer à **100 sur 100**. Avec `collaborateurs_corrige.csv`, les 100 personnes sont importables directement.

### 3. Tester le calendrier dans l'aperçu

Ouvre « Temps et absences » dans le menu. Avec le compte Manon ROUSSEAU, passe en 2027, clique sur le 18 puis sur le 20 janvier, et envoie des congés payés : le formulaire indique 3 jours ouvrés, et les cases deviennent vertes hachurées. Avec le compte Alice GARCIA, valide la demande : le solde de Manon passe de 16,2 à 13,2 jours, et les cases deviennent vert plein. Sur l'adresse **publique**, cette page doit seulement afficher « La saisie des absences sera disponible après la mise en place de la connexion ».

Teste aussi :
- **les droits**, en changeant de compte : Alice GARCIA voit 7 lignes dans le planning (elle et son équipe) ; Olivier BERTRAND ne voit pas Manon ; Francois PERRIN, le N+2, voit Manon mais ne peut pas valider ses demandes ; Alice GARCIA (manager) ne peut **pas** cliquer sur les cases vides de son équipe, seulement sur sa propre ligne, alors qu'Isabelle LEFEVRE (RH_ADMIN) peut saisir pour tout le monde ; le menu « Temps et absences », les boutons et les onglets de la page sont en terracotta #C96740 ; Manon pose un télétravail : il passe directement « Validé (auto) » et n'apparaît pas chez Alice dans « Demandes à valider » ; Isabelle LEFEVRE voit l'onglet « Tableau de bord RH », les managers et Manon ne le voient pas ; sur « Temps et absences », le menu et le fond de page deviennent terracotta, puis redeviennent verts sur « Collaborateurs » ; le menu et l'onglet du navigateur affichent « RHéunis » ; dans la colonne de droite de la vue « Calendrier individuel », le « Suivi mensuel des compteurs » affiche pour décembre 2026 : 2,08 j acquis dans le mois, 14,58 j cumulés, 10,42 j à acquérir (CP, temps plein) ; pour refuser, Alice choisit un motif dans la liste, et « Autre » exige un texte ; sur un écran d'au moins 1 024 px de large, les demandes (formulaire, suivi mensuel des compteurs, « Demandes à valider », « Mes demandes ») sont dans une colonne à droite ; le calendrier individuel propose Semaine / Mois / Année ; avec une demande en attente, la cloche de notifications du valideur affiche un nombre, et le demandeur voit « Nouvelle décision » après la réponse ; Alice choisit Olivier comme délégataire par défaut : pendant un congé validé d'Alice, Olivier voit les demandes de son équipe « par délégation » ; Isabelle (RH) peut valider sa propre demande ; dans « Administration RH », la journée de solidarité est « fractionnée » par défaut (aucun jour férié travaillé) ; sous le calendrier individuel, l'« Historique des 12 derniers mois » liste les absences ; le type s'appelle « Absence non rémunérée (congé sans solde) » et le journal des compteurs liste chaque validation ; Manon ne voit que son calendrier ; un RH_ADMIN voit tout le monde ;
- **la saisie par le manager** : Alice clique sur 2 jours de Manon dans le planning, puis sur « Enregistrer et valider ». L'absence est validée directement ;
- **le complément RTT ↔ CP** : Manon pose 6 jours de RTT alors qu'il lui en reste 5,2. Une fenêtre propose 5 jours de RTT et 1 jour de CP. « Oui » crée les deux demandes ; « Non » n'enregistre rien ;
- **les compteurs** : la carte CP montre N-2, N-1 et N, et la carte RTT aussi. Après validation, les jours sont retirés des périodes les plus anciennes ;
- **le télétravail** : Manon pose 2 jours de télétravail. Les cases sont en teinte claire avec un contour, et dans le planning la colonne « TT » compte 2 jours, tandis que la colonne « Absences » ne change pas. Ces jours ne sont déduits d'aucun solde ;
- **la suppression d'un import** : réimporte le CSV, puis « Supprimer cet import » dans l'historique. La liste d'avant revient.

### 3 bis. Rejouer la recette dans l'aperçu

Ouvre `/simulation` dans l'aperçu de Lovable, puis refais les 5 étapes :
- **Manon ROUSSEAU** envoie des CP du 18 au 20/01/2027 : 3 jours, « En attente ».
- **Alice GARCIA** valide : le solde de Manon passe de 16,2 à 13,2 jours.
- **Manon** ouvre la fiche 1055 : accès refusé.

### 4. Vérifier l'adresse publique

Publie l'application, puis ouvre `/simulation` sur l'adresse **publique**, dans une fenêtre privée. Elle doit afficher « page introuvable ». **Si la simulation s'affiche, préviens-moi tout de suite** : elle permettrait de se faire passer pour un RH_ADMIN.

### 5. Vérifier que GitHub a reçu la bonne version

Télécharge de nouveau le ZIP du dépôt sur GitHub et indique-moi où il se trouve. Je compare chaque fichier avec la version testée.

---

## Pour le journal de prompts

Note la date du transfert, la méthode utilisée (A ou B), les prompts exacts envoyés à Lovable et ce que Lovable a modifié sans qu'on le lui demande. Note aussi le résultat des 5 vérifications.
