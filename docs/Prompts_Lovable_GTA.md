# Prompts Lovable pour la GTA

## Mode d'emploi

1. Valide les décisions ci-dessous avec ton équipe. Si l'une change, corrige les prompts concernés avant de les envoyer.
2. Envoie les prompts **dans l'ordre, un par un**. Ne passe au suivant que si toutes les vérifications sont bonnes.
3. Avant chaque prompt, vérifie que la version actuelle fonctionne et que tu sais y revenir. Préviens l'équipe avant les prompts 2 à 4 : ils modifient la base commune. Évitez d'envoyer des prompts à plusieurs en même temps.
4. Si quelque chose ne va pas, utilise le prompt de correction à la fin.
5. Note chaque échange dans le journal **le jour même** : prompt exact, résultat, problèmes que **tu** as constatés, prompt corrigé. Précise que ces prompts ont été préparés avec Claude Code (Opus 5.5), puis ce que tu as changé.

### Décisions à valider

Le CDC ne précise pas ces points, ou plusieurs lectures sont possibles. Les prompts appliquent la proposition.

| # | Question | Proposition |
|---|---|---|
| D1 | Le CSV fourni n'est pas au format du CDC (encodage, « ; », dates JJ/MM/AAAA) | Accepter les deux formats et l'expliquer dans le README |
| D2 | E-mails en double (lignes 39 et 101) | Rejeter la 2e occurrence comme le CDC, avec une alerte et les raisons (98 importés, 2 rejetés). **Décision du 02/12 : corriger à la main** Marine MULLER (1038) → `ma.muller@entreprise.fr` et Emma GARCIA (1100) → `em.garcia@entreprise.fr`, ce qui donne **100 importés**. Le fichier `collaborateurs_corrige.csv` contient ces 2 corrections. |
| D3 | Qui valide si la personne n'a pas de manager ? | Un RH_ADMIN. Il peut aussi traiter les autres demandes. **Personne ne traite sa propre demande.** |
| D4 | Qui voit les salaires ? | La personne concernée et les RH_ADMIN, **pas le manager**. À valider : le CDC dit aussi que la fiche affiche tous les champs. |
| D5 | Solde insuffisant | Alerte et envoi bloqué, en tenant compte des demandes déjà en attente. Nouveau contrôle à la validation. |
| D6 | Annulation | L'auteur peut annuler un brouillon ou une demande en attente. Une absence validée et pas encore commencée peut être annulée par le manager ou un RH_ADMIN (jamais la sienne), avec un motif. Le solde est alors recrédité. |
| D7 | Réimport du CSV | Il met à jour les fiches, **mais jamais les soldes existants**, pour ne pas effacer les congés déjà déduits. Les personnes absentes du fichier sont conservées. |
| D8 | Temps partiel | Décompte identique pour tous, sans tenir compte des jours habituellement non travaillés. Simplification à indiquer dans le README. |
| D9 | Ce que voit un manager | **Modifié le 02/12 :** un manager voit toute personne placée sous lui, à n'importe quel niveau (N+1, N+2…), jamais l'équipe d'un autre manager. Un RH_ADMIN voit toute l'entreprise, et un collaborateur seulement sa fiche. La **validation** reste au manager direct (N+1), ou à un RH_ADMIN si la personne n'a pas de manager. Règles dans `src/lib/droits.ts`. |
| D11 | Qui valide une absence | Demande saisie par le salarié : son manager direct la valide ou la refuse, ou un RH_ADMIN s'il n'a pas de manager. **Modifié le 02/12 (D15) :** seul un RH_ADMIN saisit une absence pour un collaborateur ; elle est validée aussitôt, car celui qui saisit est celui qui valide. Le manager ne saisit pas pour son équipe. Un N+2 voit l'absence mais ne la valide pas. **Modifié le 06/12 (D24) :** un manager ne valide jamais sa propre absence ; un RH_ADMIN peut tout valider, y compris ses propres demandes. Certains types ne peuvent pas être refusés (maladie, accident du travail, maternité, naissance, enfant malade, présence parentale, congés pour événements familiaux justifiés) : le manager en prend seulement acte. |
| D12 | Supprimer un import | Seul le dernier import peut être supprimé : la liste d'avant est rétablie, et on peut recommencer pour remonter l'historique. Avant de confirmer, l'application indique qui disparaîtra et combien d'absences sont concernées. |
| D13 | Compteurs et complément | Les compteurs CP et RTT sont détaillés par période : N-2 (reliquat), N-1 (acquis) et N (en cours ; juin à mai pour les CP, année civile pour les RTT), plus un compteur CET. Le CSV ne donne que des totaux : les CP sont placés en N-1 et les RTT en N, puis un RH ajuste. Une prise de jours utilise d'abord les périodes les plus anciennes, et l'absence garde la trace des périodes utilisées pour pouvoir les rendre. Si le solde RTT (ou CP) ne suffit pas mais que l'autre compteur suffit, l'application propose de compléter. « Oui » découpe la demande en deux parties ; « Non » n'enregistre rien. Règles dans `src/lib/absences/compteurs.ts` et `demandes.ts`. |
| D14 | Télétravail | Le télétravail est un **jour travaillé**, pas une absence. Il se saisit dans le même calendrier, avec le code TT et un style à part (teinte claire avec contour), **est validé automatiquement à l'envoi (D17)**, n'est déduit d'aucun solde et n'entre dans aucun total d'absence (tableau de bord, Paie, « qui est absent »). Il ne peut pas tomber sur une demi-journée d'absence. Source : C. trav., art. L1222-9 à L1222-11. Règle `estAbsence` dans `src/lib/absences/types-absence.ts`. |
| D15 | Qui saisit pour un autre | **Décidé le 02/12 :** un manager **ne pose pas** d'absence pour son équipe : il voit ses absences et valide ou refuse ses demandes. Seul un **RH_ADMIN** peut saisir une absence pour quelqu'un d'autre. Chacun saisit les siennes. Règle `peutSaisirPour` dans `src/lib/droits.ts`. |
| D16 | Couleur du module GTA | **Modifié le 02/12 : #C96740** (terracotta) pour tout le module GTA, au lieu de l'ambre #F59E0B choisi d'abord. Texte foncé (#1C1917) sur le terracotta : contraste 4,58:1 (niveau AA), alors que le blanc n'atteindrait que 3,82:1. Teintes dérivées : #D9876A (élément actif du menu, 6,35:1 avec le texte foncé), #A9512E (contours de focus), #FBF1EC (fond de page). Les couleurs des types d'absence ne changent pas. Variable `--gta` et classe `.module-gta` dans `src/styles.css`. |
| D17 | Télétravail sans validation | **Décidé le 02/12 :** le télétravail n'a pas besoin de validation. À l'envoi, il passe directement « Validé (auto) » (`decidePar = AUTOMATIQUE`) et n'apparaît jamais dans les demandes à valider. Le manager le voit dans le planning ; il peut l'annuler avec un motif avant son début. Le salarié peut annuler lui-même son télétravail tant qu'il n'a pas commencé. Saisi par un RH pour quelqu'un, il est aussi validé, sans toucher aux soldes. Règle `estValideAutomatiquement` dans `src/lib/absences/demandes.ts`. Point juridique à vérifier : le télétravail doit être prévu par un accord collectif ou une charte (C. trav., art. L1222-9). |
| D18 | Tableau de bord RH (bilans GTA) | **Décidé le 02/12 :** un tableau de bord d'analyse réservé aux RH_ADMIN, **en plus** du tableau de bord manager exigé par le CDC (§5.4, recette n° 3), qui reste. Par mois ou par année, filtrable par service : taux d'absentéisme, part santé, télétravail (à part), demandes en attente, évolution mensuelle, absences par type, taux par service, soldes moyens CP/RTT/CET et CP anciens à poser avant le 31 mai. Calculs testés dans `src/lib/absences/bilan.ts`. |
| D19 | Toute l'interface en terracotta sur la GTA | **Décidé le 02/12 :** quand on est dans le module GTA (/absences, et la page de recette en développement), **toute l'interface** passe en #C96740 : menu latéral, bandeau mobile, fond de page (terracotta très clair #FBF1EC), boutons, onglets, bordures. Le texte sur le terracotta est foncé (#1C1917) et n'est jamais atténué, pour rester lisible. Hors du module, l'interface garde ses couleurs ; seule l'icône « Temps et absences » du menu reste terracotta. Classe `.module-gta` posée par `AppShell` (`src/components/hr/app-shell.tsx`), variables dans `src/styles.css`. |
| D20 | Nom de la solution | **Décidé le 02/12 :** la solution s'appelle **RHéunis** (et non plus « Équipage »). Constante `APP_NAME` dans `src/lib/config.ts`, titres des pages et métadonnées dans `src/routes/`. Informer les autres modules (Paie, Recrutement, ADP) pour qu'ils utilisent le même nom. |
| D21 | Suivi mensuel des compteurs | **Décidé le 02/12 :** dans la colonne de droite de la vue « Calendrier individuel » (avec les demandes), un tableau compact filtrable par compteur (CP, RTT, CET) et par mois (ou toute la période) : acquis du mois, acquis cumulés, reste à acquérir, pris, en attente. Ce sont des **droits théoriques** : CP 25 jours ouvrés par période juin → mai (2,08 j par mois, même à temps partiel, C. trav. L3141-3 et L3123-5) ; RTT **10 jours par an (hypothèse, à faire confirmer selon l'accord d'entreprise)**, au prorata du temps de travail ; CET sans acquisition mensuelle. Un mois compte s'il est entièrement couvert par le contrat. Les soldes réels restent ceux des compteurs. Calculs dans `src/lib/absences/suivi-mensuel.ts`. |
| D22 | Motifs de refus | **Décidé le 02/12 :** menu déroulant de 7 motifs prédéfinis (nécessités de service, effectif minimum, forte activité, trop de collègues absents, délai de prévenance, ordre des départs, dates à revoir) et « Autre », qui demande un texte libre obligatoire. Un motif prédéfini accepte une précision facultative. Liste dans `src/lib/absences/motifs-refus.ts`. |
| D23 | Jours fériés et journée de solidarité | **Décidé le 06/12 :** calendrier paramétrable par les RH (onglet « Administration RH »). Chaque jour férié légal peut être chômé ou travaillé dans l'entreprise, sauf le 1er mai, toujours chômé (C. trav., art. L3133-4) ; on peut ajouter des jours chômés propres à l'entreprise (pont…). Journée de solidarité par année (L3133-7 à L3133-12) : **fractionnée par défaut** (sans effet sur le calendrier : tous les jours fériés restent hors du décompte, comme l'exige le CDC §5.3 ; modifié le 06/12), lundi de Pentecôte travaillé, autre jour férié travaillé (sauf 1er mai), ou un jour de RTT retiré (1 jour à temps plein, au prorata sinon, L3133-10 ; une seule fois par an, inscrit au journal). Les demandes déjà envoyées gardent leur durée. Code : `src/lib/absences/calendrier.ts`, `solidarite.ts`. |
| D24 | Qui valide les demandes des administrateurs | **Décidé le 06/12 :** Le RH_ADMIN (« le plus haut rôle » ; il n'existe pas de rôle SUPER_ADMIN dans Lovable) peut tout valider, **y compris ses propres demandes** (choix de l'équipe : pas de double contrôle). Un manager ne valide jamais sa propre demande. Règle `peutTraiterDemande` dans `src/lib/droits.ts`. |
| D25 | Délégation des validations | **Décidé le 06/12 :** un manager confie ses validations à un autre manager ou à un RH : (1) **délégataire par défaut**, qui prend la main automatiquement chaque jour où le manager a une absence validée (pas le télétravail) ; (2) **délégations manuelles** avec dates (préremplies avec ses prochains congés). Le délégataire traite l'équipe directe du manager (« par délégation de… »), jamais sa propre demande ; le manager garde ses droits. Un RH peut gérer les délégations de tout manager. Code : `src/lib/absences/delegations.ts`. |
| D26 | Notifications | **Décidé le 06/12 :** dans l'application uniquement. Cloche avec le nombre de notifications non lues, notifications flottantes à l'ouverture (3 au plus), décisions non lues mises en évidence dans « Mes demandes » (« Nouvelle décision ») et demandes nouvelles dans « Demandes à valider ». Demandeur : validée, refusée (avec le motif), annulée par quelqu'un d'autre. Valideur (et délégataire) : demandes à traiter. Pas de notification pour le télétravail validé automatiquement ni pour ses propres actions. Code : `src/lib/absences/notifications.ts`. |
| D27 | Journal des compteurs | **Décidé le 06/12 :** pour les administrateurs RH, journal de toutes les modifications de compteurs : qui, quand, quel compteur et quelle période (CP/RTT N-2, N-1, N ; CET), valeur avant et après, écart, origine (absence validée, ajustement RH, journée de solidarité) et référence. On ajoute des lignes, on n'en modifie jamais. Code : `src/lib/absences/journal-compteurs.ts`. |
| D28 | Calendrier individuel : semaine, mois, année | **Décidé le 06/12 :** le calendrier individuel s'affiche par semaine (détail du matin et de l'après-midi), par mois (grandes cases) ou par année, avec les flèches et un bouton « Aujourd'hui ». La saisie par clic fonctionne dans les trois vues. |
| D29 | Conformité au CDC (06/12) | Après relecture du CDC : libellé « **Absence non rémunérée (congé sans solde)** » (abréviation ANR), mot exact du §5.3 ; **historique des absences des 12 derniers mois** sous le calendrier individuel (§5.3), avec les droits existants, sans les brouillons (`src/lib/absences/historique.ts`) ; journée de solidarité fractionnée par défaut (D23). À justifier dans le rapport : manager qui voit toute sa hiérarchie (D9), délégation (D25), administrateurs qui valident leurs propres demandes (D24), types non refusables (D11). L'import doit **rejeter** les lignes en erreur (§4.2) : importer des lignes « À corriger » contredit le CDC. |
| D30 | Pas de rôle SUPER_ADMIN | **Décidé le 06/12 :** le rôle SUPER_ADMIN n'existe pas dans Lovable : il est retiré du code et des prompts. Les 3 rôles sont ceux du CDC (RH_ADMIN, MANAGER, COLLABORATEUR) ; le RH_ADMIN est le rôle le plus haut. |
| D10 | Vos comptes administrateurs réels dans l'application | Ne pas les relier à une personne du CSV. Après le prompt 3, ils ne voient plus de données : c'est voulu. Utilisez les comptes fictifs du CSV pour administrer, tester et faire la démo. Une fois ceux-ci vérifiés, supprimez les comptes réels avec le prompt 13, avant l'envoi du 10 janvier. |

### Comptes de test

Ils viennent du CSV fictif. Les soldes sont ceux du fichier, avant tout test.

| Usage | Personne | E-mail | Soldes |
|---|---|---|---|
| RH_ADMIN | 1091 Isabelle LEFEVRE | i.lefevre@entreprise.fr | CP 0,7 · RTT 5,2 |
| MANAGER | 1043 Alice GARCIA | a.garcia@entreprise.fr | CP 17,2 · RTT 3,8 |
| COLLABORATEUR, équipe de 1043 | 1052 Manon ROUSSEAU | m.rousseau@entreprise.fr | CP 16,2 · RTT 5,2 |
| Collègue, même équipe | 1055 Claire BONNET | c.bonnet@entreprise.fr | CP 17,0 · RTT 1,4 |
| Solde insuffisant, même équipe | 1041 Manon FOURNIER | m.fournier@entreprise.fr | CP 0,3 · RTT 5,0 |
| MANAGER d'une autre équipe | 1046 Olivier BERTRAND | o.bertrand@entreprise.fr | CP 18,9 · RTT 3,8 |
| MANAGER sans manager | 1094 Francois PERRIN | f.perrin@entreprise.fr | CP 9,2 · RTT 3,1 |

N'utilise pas ta vraie adresse e-mail comme compte RH_ADMIN : le CDC n'autorise que les données fictives.

### Planning conseillé

| Quand | Prompts |
|---|---|
| Jusqu'au 4 décembre | 0 à 5, puis première mise en ligne |
| 7 au 11 décembre | 6 à 9 |
| 12 au 14 décembre | 10, recette complète et corrections |
| 15 décembre | Point de suivi |
| Dès que possible | **14 A** (cadrage de la GTA §5.3 à §5.5, sans modification), puis les étapes du découpage validé, en t'aidant de **14 B** (intégrer le code GTA préparé dans Claude Code, avec le fichier `GTA_RHeunis_pour_Lovable.md`), puis **15** (base de données et liaison avec la Paie). Ces deux prompts remplacent les prompts 6, 7, 8 et 11 (le code correspondant est déjà écrit et testé). Ensuite : **9** (tableau de bord manager, exigé par le CDC §5.4) et **10** (contrôle des droits). |
| Janvier | 12. Relance ensuite le prompt 10 et refais la recette. Après accord de l'équipe, utilise le prompt 13 avant le 10 janvier. |

---

## Prompt 0 : contexte commun

Colle ce texte dans les instructions ou connaissances du projet Lovable si cette option est disponible. Sinon, mets-le au début de chaque nouvelle conversation. Il concerne toute l'équipe : partage-le.

```text
CONTEXTE DU PROJET (à respecter dans toutes les demandes)

Nous sommes une équipe d'étudiants en Master 2 SIRH, non-développeurs. Nous construisons « RHéunis », le SIRH web d'une entreprise fictive de 100 collaborateurs. Toutes les données sont fictives. L'application comprend un socle GTA (temps et absences) et les modules Paie, Recrutement et ADP. Je travaille uniquement sur la GTA.

Technique : garde la stack actuelle (TanStack Start, React, TypeScript, Tailwind, composants existants) et Lovable Cloud pour la base et la connexion. Respecte AGENTS.md. Garde le style visuel actuel. Code et libellés en français.

Organisation du code : les règles métier sont des fonctions pures dans src/lib, testées dans des fichiers *.test.ts placés à côté. Les pages ne contiennent pas de règle métier. src/lib/collaborateurs/store.tsx reste le seul point d'accès des pages aux données des collaborateurs.

Rôles, définis par la colonne profil_acces du CSV :
- RH_ADMIN : voit et gère toute l'entreprise, importe le CSV.
- MANAGER : voit sa fiche et celles des personnes dont il est directement l'id_manager (pas les niveaux en dessous). Il traite leurs demandes d'absence.
- COLLABORATEUR : voit uniquement sa fiche, ses soldes et ses demandes.
Un MANAGER ou un RH_ADMIN peut aussi poser ses propres absences.

Sécurité :
- Les droits sont contrôlés par le serveur et la base. Masquer un bouton ou une page ne suffit jamais.
- L'identité et le rôle viennent de la session vérifiée par le serveur, jamais d'une valeur envoyée par le navigateur.
- Le navigateur n'écrit directement dans aucune table : toute modification passe par une opération serveur qui contrôle les droits et les règles métier.
- Aucun mot de passe ni secret dans le code, le dépôt ou le navigateur.

Conventions : dates au format AAAA-MM-JJ dans la base et JJ/MM/AAAA à l'écran, fuseau Europe/Paris, jours et montants en décimaux exacts. Le taux de temps de travail est enregistré en pourcentage (80 = 80 %).

Méthode : fais uniquement ce qui est demandé. Ne modifie pas les modules Paie, Recrutement et ADP. Ne supprime ni données ni fonction existante sans mon accord, sauf si ma demande le dit. Si une règle est ambiguë ou contredit l'existant, pose-moi la question avant de coder. À la fin, explique simplement ce qui a changé, les tests réellement lancés et leur résultat, et ce qui n'a pas pu être vérifié.
```

---

## Prompt 1 : règles d'import du CSV

**But :** appliquer les contrôles du §4.2 du CDC. La base n'est pas encore concernée.

```text
Corrige uniquement l'analyse du CSV, le rapport d'import et leurs tests. Ne crée pas encore la base ni la connexion. L'analyse existe dans src/lib/collaborateurs/import-csv.ts et types.ts : améliore-la sans la réécrire entièrement.

Colonnes : 16 colonnes obligatoires (la liste actuelle COLONNES_CSV) et 3 facultatives : niveau_formation, competences_cles (valeurs séparées par « | ») et date_fin_contrat. L'import ne doit pas être refusé si une colonne facultative manque. Ajoute ces 3 champs au type Collaborateur.

Formats à accepter : séparateur « , » ou « ; » ; dates AAAA-MM-JJ ou JJ/MM/AAAA ; UTF-8 en priorité, sinon Windows-1252. Notre vrai fichier utilise « ; », JJ/MM/AAAA et Windows-1252. Les accents doivent rester corrects.

Règles :
1. Colonne obligatoire absente de l'en-tête : import refusé, avec le nom de la colonne.
2. Valeur obligatoire vide : ligne rejetée. Cela inclut niveau_classification, solde_cp et solde_rtt : un solde vide ne devient plus 0. Exception : id_manager peut être vide.
3. id_collaborateur et id_manager, s'il est renseigné, doivent être des entiers positifs. Sinon, la ligne est rejetée. Adapte les tests et le fichier d'exemple, qui utilisent des identifiants comme C001.
4. Date, nombre, e-mail, type_contrat ou profil_acces invalide : ligne rejetée. Affiche la valeur fautive et, pour les listes, les valeurs autorisées.
5. id_collaborateur ou e-mail déjà présent dans une ligne acceptée (sans tenir compte des majuscules pour l'e-mail) : seconde occurrence rejetée. Aujourd'hui, l'e-mail en double ne donne qu'un avertissement.
6. id_manager absent des lignes acceptées, ou égal à l'identifiant de la personne : avertissement, et collaborateur importé SANS manager (idManager = null). Fais ce contrôle après avoir analysé toutes les lignes. Le contrôle avec les personnes déjà en base sera ajouté plus tard.
7. CDD ou Stage sans date_fin_contrat : avertissement non bloquant. Une date_fin_contrat renseignée mais invalide entraîne le rejet de la ligne.
8. Ligne mal formée (nombre de colonnes incorrect, guillemets mal fermés) : ligne rejetée avec une explication, sans faire échouer les autres lignes quand elles restent lisibles.

Rapport : affiche le total des lignes, les lignes importables, les lignes rejetées et le nombre d'avertissements. Une ligne qui contient plusieurs erreurs compte comme une seule ligne rejetée. Pour chaque anomalie, affiche le vrai numéro de ligne du fichier (en-tête = ligne 1, même s'il y a des lignes vides), la colonne et la raison. Pour une ligne mal formée, la colonne peut être vide. Rien n'est enregistré avant la confirmation.

Dans src/lib/config.ts, ajoute les libellés des services de notre fichier : IT = Informatique, COMPTA = Comptabilité, VENTES = Ventes, JUR = Juridique, ACHAT = Achats. Garde les libellés existants.

Ajoute un test pour chaque règle et pour chaque format accepté. Lance ensuite tous les tests.

Critère d'acceptation : avec le vrai fichier de 100 lignes, 98 sont importables et 2 sont rejetées pour e-mail en double : ligne 39 (m.muller@entreprise.fr) et ligne 101 (e.garcia@entreprise.fr). Il n'y a aucun avertissement.
```

**Vérifie :**
- [ ] Le vrai CSV donne 98 lignes importables, 2 rejetées (39 et 101) et 0 avertissement.
- [ ] Les accents sont corrects, par exemple « Employé N3 » pour 1001.
- [ ] Sur une **copie** du fichier, teste une date `2015-13-01`, un nom vide, le contrat `Interim` et le manager `9999`. Les trois premiers cas rejettent la ligne. Le quatrième donne un avertissement et importe la personne sans manager.
- [ ] Si tu supprimes la colonne `email`, tout l'import est refusé avec un message clair.

---

## Prompt 2 : base de données et droits

**But :** créer les tables et leurs protections, sans créer d'écran.

```text
Crée dans Lovable Cloud la base de la GTA et ses règles d'accès. Ne crée ni écran, ni compte, ni import dans cette étape. Vérifie d'abord ce qui existe déjà dans la base, puis présente-moi les tables et les droits prévus, en termes simples. Attends mon accord avant de les créer.

Données nécessaires (adapte les noms techniques si besoin) :
1. collaborateurs : id_collaborateur entier comme clé primaire, et les autres colonnes du CSV sauf salaire_brut_mensuel et profil_acces. E-mail unique sans tenir compte des majuscules. id_manager peut être vide ; sinon, il désigne un autre collaborateur existant. Les soldes sont des décimaux exacts. Ils ne peuvent pas être négatifs.
2. remunerations : id_collaborateur et salaire_brut_mensuel, dans une table séparée.
3. roles : un seul rôle par collaborateur (RH_ADMIN, MANAGER ou COLLABORATEUR), dans une table séparée.
4. comptes : lien unique entre un compte de connexion et un collaborateur. Ce lien ne doit pas dépendre de l'e-mail affiché ou envoyé par le navigateur.
5. absences : identifiant, collaborateur, type (un des codes du catalogue src/lib/absences/types-absence.ts, par exemple CP, RTT, MALADIE, MARIAGE_PACS ; garde ce fichier comme seule liste de référence), date de début et moment (MATIN ou APRES_MIDI), date de fin et moment (MIDI ou SOIR), durée, commentaire, statut (BROUILLON, EN_ATTENTE, VALIDEE, REFUSEE, ANNULEE), motif de refus ou d'annulation, auteur et date de la décision, dates de création et de modification.
5 bis. compteurs : pour chaque collaborateur, les jours CP et RTT par période (N-2, N-1, N) et les jours sur le CET. Chaque absence validée garde la trace des périodes utilisées (imputation). Respecte les règles de src/lib/absences/compteurs.ts. Seul un RH_ADMIN peut ajuster un compteur, et chaque ajustement est inscrit au journal.
6. journal_actions : auteur, date et heure, action, élément concerné et détail utile. Personne ne peut modifier ni supprimer une ligne depuis l'application. N'y copie ni les salaires ni les commentaires d'absence.

Droits de lecture, à appliquer dans la base :
- collaborateurs : RH_ADMIN tout ; MANAGER sa fiche et toute personne placée sous lui dans l'organigramme (son équipe, l'équipe de ses managers, etc.), jamais l'équipe d'un autre manager ; COLLABORATEUR sa fiche.
- remunerations : RH_ADMIN tout ; les autres uniquement leur propre salaire. Un MANAGER ne voit pas les salaires de son équipe.
- roles : RH_ADMIN tout ; les autres uniquement leur propre rôle.
- comptes : chacun voit uniquement son propre lien.
- absences : RH_ADMIN tout ; chacun voit toutes les siennes ; MANAGER voit aussi celles de toute personne placée sous lui dans l'organigramme (son équipe, l'équipe de ses managers, etc.), jamais l'équipe d'un autre manager, sauf les brouillons.
- journal_actions : RH_ADMIN uniquement.
- Une personne non connectée, ou dont le compte n'est lié à aucun collaborateur, ne voit rien.
- Pour avoir les droits d'un MANAGER, il faut le rôle MANAGER et être au-dessus de la personne dans la chaîne des id_manager (manager direct, manager du manager…). Calcule cette chaîne dans la base avec une requête récursive protégée contre les boucles. Valider ou refuser reste réservé au manager DIRECT ou à un RH_ADMIN. Saisir une absence pour quelqu'un d'autre est réservé au RH_ADMIN (D15) : un manager ne le peut pas. Suis exactement les règles de src/lib/droits.ts.

Le navigateur ne peut ajouter, modifier ou supprimer directement aucune ligne de ces tables. Les écritures se feront plus tard par des opérations serveur contrôlées. Active les règles d'accès ligne par ligne (RLS) sur toutes les tables. Évite les règles qui s'appellent en boucle, notamment pour lire l'équipe d'un manager. Protège aussi les fonctions de base utilisées pour vérifier les droits : elles ne doivent pas permettre de contourner ces règles.

Une personne doit pouvoir connaître le nom de son propre manager sans avoir accès à sa fiche. Prévois une lecture contrôlée qui renvoie uniquement son identifiant, son prénom et son nom, sans accepter l'identifiant d'une autre personne.

Ne crée pas encore la gestion des espaces Paie, Recrutement et ADP prévue dans AGENTS.md. Les trois rôles ont accès à la GTA, dans les limites ci-dessus.

Critère d'acceptation : donne-moi un tableau « table / rôle / lecture / écriture », et la liste des règles réellement actives dans la base.
```

**Vérifie :**
- [ ] Tu as relu le plan **avant** de donner ton accord, et l'équipe aussi.
- [ ] Les salaires et les rôles sont dans des tables séparées.
- [ ] Les règles d'accès (RLS) sont actives sur les 6 tables. Le navigateur ne peut écrire dans aucune.

---

## Prompt 3 : connexion et données de départ

**But :** créer les comptes et précharger les données. Cela permet aussi d'avoir un premier RH_ADMIN, nécessaire pour utiliser l'import.

**Avant l'envoi :** joins `collaborateurs_corrige.csv`, le CSV de l'enseignant avec les 2 e-mails corrigés (D2). Choisis un mot de passe fictif, que l'équipe n'utilise nulle part ailleurs. Ne l'écris **pas** dans le prompt : enregistre-le dans les secrets de Lovable sous le nom `MOT_DE_PASSE_DEMO`.

```text
Ajoute la connexion par e-mail et mot de passe, puis charge les données de départ à partir du fichier collaborateurs_corrige.csv joint. Utilise la base et les règles d'import existantes. Ne relie pas encore la page d'import à la base.

Comptes déjà existants : des comptes administrateurs appartenant à de vraies personnes, les membres de l'équipe, existent déjà dans l'application. Avant toute modification, donne-moi seulement leur nombre et la façon dont leurs droits sont enregistrés aujourd'hui. N'affiche jamais leurs adresses e-mail, mots de passe ni autres données personnelles, que ce soit dans tes réponses, le code ou les journaux. Ne les modifie pas, ne les supprime pas, ne réinitialise pas leurs mots de passe et ne les relie à aucun collaborateur du CSV. Avec les nouvelles règles, ils ne verront plus les données : c'est voulu. L'administration se fera désormais avec les comptes fictifs du CSV, comme i.lefevre@entreprise.fr. Si les anciens droits sont enregistrés ailleurs, par exemple dans une ancienne table de rôles, ne les supprime pas, mais assure-toi qu'ils ne donnent plus aucun accès avec les nouvelles règles. Si une de ces consignes est impossible à respecter, arrête-toi et demande-moi quoi faire.

Comptes :
- Crée les comptes uniquement côté serveur, avec les droits d'administration nécessaires. N'utilise pas l'inscription publique depuis le navigateur. Désactive l'inscription libre et toute connexion par un service externe.
- Les adresses sont fictives : marque-les comme confirmées et n'envoie aucun e-mail.
- Mot de passe initial : le secret serveur MOT_DE_PASSE_DEMO. S'il n'existe pas, arrête-toi et demande-moi de l'ajouter dans les secrets. Ne l'écris jamais dans le code, les journaux ou tes réponses. Les mots de passe doivent être hachés par le système de connexion.
- Relie chaque compte au bon collaborateur dans la table comptes.

Chargement de départ :
- Utilise les mêmes règles que l'import. Le fichier joint est le CSV fourni, avec les e-mails des lignes 39 et 101 corrigés à la main (ma.muller@entreprise.fr et em.garcia@entreprise.fr) : les 100 personnes doivent être chargées, sans rejet. Charge aussi les rôles, les salaires et les soldes.
- Le chargement doit pouvoir être relancé sans créer de doublon, modifier un solde existant ou réinitialiser un mot de passe. Si un compte ne peut pas être créé, indique lequel et pourquoi, sans annoncer un succès complet.
- C'est une opération d'administration ponctuelle : elle ne doit pas être accessible depuis l'application publique, ni se relancer à chaque démarrage.
- Le CSV contient des salaires : ne le place pas dans le dossier public ni dans le code envoyé au navigateur.

Connexion et navigation :
- Crée une page /connexion avec des champs correctement libellés et un bouton de déconnexion. En cas d'échec, affiche un message général qui n'indique pas si l'adresse existe.
- Sans session valide, toutes les pages sauf /connexion renvoient vers la connexion. La session reste active après le rechargement de la page.
- Affiche dans le menu le nom et le rôle de la personne connectée. Seul RH_ADMIN voit le menu Import et accède à /import. Après la connexion, RH_ADMIN arrive sur la liste. Pour les autres, affiche pour l'instant une page d'accueil simple avec leur nom, leur rôle et leurs soldes.
- Vide toutes les données en mémoire lors de la déconnexion ou d'un changement de compte.

Remplace aussi le stockage des collaborateurs dans le navigateur par la lecture de la base, dans store.tsx. Supprime l'ancienne clé locale sirh.collaborateurs.v1 sans envoyer son contenu dans la base. Retire le bouton qui vide toute la liste. En attendant l'étape suivante, la page Import permet d'analyser un fichier, mais la confirmation est désactivée avec un message clair.

Critère d'acceptation : 100 collaborateurs, 100 rôles, 100 salaires et 100 comptes reliés. Je peux me connecter avec i.lefevre@entreprise.fr (RH_ADMIN), a.garcia@entreprise.fr (MANAGER) et m.rousseau@entreprise.fr (COLLABORATEUR). Donne-moi les nombres réellement constatés dans la base.
```

**Vérifie :**
- [ ] Lovable n'a affiché aucune adresse ni aucun mot de passe de vos comptes réels. Ces comptes existent toujours, mais ne voient plus les collaborateurs. Vérifie-le avec ton propre compte.
- [ ] i.lefevre@entreprise.fr a bien tous les droits RH_ADMIN, y compris l'import.
- [ ] Les 3 comptes fonctionnent et affichent le bon rôle.
- [ ] Il y a bien 100 collaborateurs, rôles, salaires et comptes, dont 1038 avec ma.muller@ et 1100 avec em.garcia@. Aucune inscription libre n'est possible.
- [ ] Avec 1052, l'adresse `/import` est refusée, même si tu la saisis directement.
- [ ] Après une déconnexion, aucune donnée du compte précédent ne reste visible, même avec le bouton Retour du navigateur.

**Ensuite, publie l'application** et teste l'adresse publique dans une fenêtre privée. Cela limite le risque de la pénalité de 3 points.

---

## Prompt 4 : import CSV relié à la base

**But :** permettre à un RH_ADMIN d'importer ou de réimporter le fichier sans fausser les soldes.

```text
Relie la page Import à la base. Garde l'aperçu et le rapport actuels.

Contrôles :
- Seul RH_ADMIN peut importer. Le serveur vérifie le rôle, puis analyse de nouveau le contenu du fichier avec les mêmes règles. Il ne fait pas confiance au résultat calculé par le navigateur.
- Un id_manager est valide s'il correspond à une ligne acceptée ou à une personne déjà en base. Sinon : avertissement et collaborateur enregistré sans manager. Adapte l'analyse et le rapport affiché avant la confirmation.
- Vérifie aussi que l'e-mail n'appartient pas déjà à une autre personne en base. Sinon, rejette la ligne. Affiche ce rejet dans l'aperçu et vérifie de nouveau au moment d'enregistrer.

Enregistrement :
- La correspondance se fait par id_collaborateur. Une nouvelle personne est créée avec les soldes du fichier. Une personne existante est mise à jour (fiche, rôle, salaire, manager), SANS modifier ses soldes CP et RTT.
- Une personne absente du fichier est conservée. Les absences et le journal ne sont jamais effacés.
- Enregistre les fiches sans leur manager, puis ajoute les managers : l'ordre des lignes ne doit pas compter.
- Historique et suppression : la page Import garde un historique des imports et permet de supprimer le dernier (src/lib/collaborateurs/historique-imports.ts). Dans la base, enregistre chaque import (date, auteur, fichier, nombres) avec l'état d'avant les fiches modifiées. Supprimer le dernier import rétablit cet état. Si des absences ou des actions du journal concernent des personnes qui disparaîtraient, préviens-moi et demande une confirmation explicite. N'efface jamais le journal.
- Les données de la base (fiches, rôles, salaires) sont enregistrées ensemble : en cas d'erreur, aucune n'est modifiée.
- Crée ensuite les comptes manquants avec MOT_DE_PASSE_DEMO, côté serveur et sans envoyer d'e-mail. Si l'e-mail d'une personne a changé, mets à jour son compte existant. Ne réinitialise jamais un mot de passe. Affiche séparément les erreurs liées aux comptes. Relancer l'import doit permettre de les corriger sans créer de doublon.
- Un import ne doit pas laisser l'application sans RH_ADMIN, ni retirer le rôle RH_ADMIN à la personne qui importe. Dans ces cas, refuse l'import avec une explication.

Avant la confirmation, indique clairement que les soldes existants ne seront pas modifiés. Après l'import, affiche : créés, mis à jour, rejetés, avertissements, comptes créés et erreurs de compte. Ajoute une ligne au journal pour l'import et une pour chaque changement de salaire ou de rôle, avec l'auteur et la date, mais sans montant de salaire. La page Import permet déjà de corriger à la main une ligne rejetée avant l'import (remplacerLigne dans import-csv.ts) : garde cette fonction et, pour chaque ligne corrigée, ajoute au journal le numéro de ligne, la colonne, l'ancienne et la nouvelle valeur. N'enregistre jamais un salaire. Le serveur revérifie le fichier corrigé avec les mêmes règles.

Critère d'acceptation : si je réimporte deux fois le fichier corrigé, j'obtiens à chaque fois 0 créé, 100 mis à jour et 0 rejeté. Si je réimporte le fichier d'origine de l'enseignant, les lignes 39 et 101 sont rejetées : leur e-mail appartient déjà à une autre personne. Les 98 autres sont mises à jour, et 1038 et 1100 gardent leur e-mail corrigé. Il n'y a aucun doublon et les soldes restent identiques. Teste aussi l'appel direct de l'opération serveur avec un compte MANAGER et un compte COLLABORATEUR : il doit être refusé.
```

**Vérifie :**
- [ ] Un réimport du fichier corrigé donne 0 créé, 100 mis à jour et 0 rejeté. Celui du fichier d'origine donne 98 mis à jour et 2 rejetés, sans changer l'e-mail de 1038 et de 1100. Les soldes ne changent pas.
- [ ] Les e-mails et mots de passe de démonstration fonctionnent toujours.
- [ ] Un appel direct de l'import est refusé pour un MANAGER et un COLLABORATEUR. Demande à Lovable le résultat réel de ce test.
- [ ] Après avoir validé une absence au prompt 8, **réimporte encore le fichier** : le solde déduit ne doit pas revenir à sa valeur de départ.

---

## Prompt 5 : liste et fiche collaborateur

**But :** couvrir le §5.2 et l'étape 5 du scénario de recette.

```text
Complète la liste et la fiche des collaborateurs.

Liste /collaborateurs, réservée à RH_ADMIN, y compris en saisissant l'adresse :
- 20 personnes par page, avec le nombre total de résultats et des boutons Précédent et Suivant.
- Recherche par nom ou prénom, sans tenir compte des majuscules ni des accents.
- Filtres par service, type de contrat et rôle, utilisables ensemble. Un changement de filtre ou de recherche ramène à la page 1.
- Un clic sur une personne, ou la touche Entrée, ouvre sa fiche.

Page /equipe pour MANAGER : liste des personnes placées sous lui (toute sa hiérarchie, regroupée par manager direct), avec un lien vers chaque fiche. Un COLLABORATEUR n'y a pas accès.

Fiche à l'adresse /collaborateurs/{id_collaborateur}, qui remplace le panneau latéral :
- Affiche de façon structurée toutes les données du CSV, y compris le niveau de formation, les compétences (une étiquette par compétence) et la date de fin de contrat. Calcule l'âge et l'ancienneté à la date du jour, fuseau Europe/Paris. Affiche « — » pour une donnée facultative vide.
- Le salaire est visible uniquement par RH_ADMIN et par la personne concernée. Pour un manager qui consulte son équipe, il ne doit pas être envoyé au navigateur.
- Affiche le nom du manager direct. Il n'est cliquable que si la personne connectée a le droit d'ouvrir sa fiche. Une personne sans droit sur cette fiche ne reçoit que l'identifiant, le prénom et le nom de son propre manager, avec la lecture contrôlée existante.
- Ajoute « Ma fiche » au menu pour tous les rôles.

Sécurité : une fiche interdite et une fiche inexistante affichent le même message « Accès refusé ou fiche introuvable ». Aucune donnée de cette fiche ne doit être envoyée au navigateur, ni dans la page, ni dans les réponses réseau.

L'affichage doit rester lisible sur un écran de 13 pouces et sur une tablette. Prévois les états de chargement, d'erreur et de liste vide.

Critère d'acceptation : avec m.rousseau@entreprise.fr (1052), /collaborateurs/1052 s'ouvre, mais /collaborateurs/1055 et /collaborateurs/1043 sont refusées. Avec a.garcia@entreprise.fr (1043), /collaborateurs/1052 s'ouvre sans salaire et /collaborateurs/1047 est refusée.
```

**Vérifie :**
- [ ] RH_ADMIN : la liste contient 100 personnes sur 5 pages. La recherche et les 3 filtres fonctionnent ensemble.
- [ ] 1052 : sa fiche s'ouvre avec son salaire. Les fiches 1055, 1043 et 9999 affichent le même refus.
- [ ] 1043 : `/equipe` affiche 6 personnes. La fiche 1052 s'ouvre sans salaire et la fiche 1047 est refusée.
- [ ] L'affichage convient à un écran de 13 pouces et à une tablette.

---

## Prompt 6 : calcul des absences

**But :** créer et tester les règles de calcul avant les écrans.

```text
Crée uniquement les règles de calcul des absences, sous forme de fonctions pures avec leurs tests. Ne crée pas d'écran et ne modifie pas la base. Pars de src/lib/leave.ts. Il contient seulement les jours fériés de 2026 : du 31/12/2026 au 04/01/2027, il compte donc 3 jours au lieu de 2.

Jours fériés : calcule pour n'importe quelle année les 11 jours fériés de France métropolitaine, hors Alsace-Moselle. Ils comprennent le lundi de Pâques, l'Ascension et le lundi de Pentecôte, calculés à partir de Pâques. Une absence peut s'étendre sur plusieurs années.

Durée : chaque jour ouvré (du lundi au vendredi, hors jours fériés) compte 2 demi-journées de 0,5 jour. Une absence commence le MATIN ou l'APRES_MIDI et se termine à MIDI ou le SOIR. Par défaut, elle va de MATIN à SOIR. Sur un même jour, MATIN à MIDI = 0,5 jour, APRES_MIDI à SOIR = 0,5 jour, et APRES_MIDI à MIDI est invalide. Les demi-journées du week-end ou d'un jour férié comptent pour 0. Une date de fin avant la date de début est invalide. Le décompte est le même pour les temps partiels (simplification assumée).

Ajoute des fonctions pour :
- dire si deux absences se chevauchent, à la demi-journée près : un matin et l'après-midi du même jour ne se chevauchent pas ;
- calculer la durée d'une absence comprise dans une période, par exemple un mois ;
- calculer le solde disponible pour CP ou RTT : solde actuel moins les demandes EN_ATTENTE du même type. Les autres types n'utilisent aucun solde.

Calcule les demi-journées sans erreur d'arrondi et les dates sans décalage de fuseau horaire.

Tests obligatoires (dates au format AAAA-MM-JJ, journées entières sauf indication) :
- 2027-01-18 au 2027-01-20 : 3 jours
- 2026-12-31 au 2027-01-04 : 2 jours
- 2027-01-22 au 2027-01-25 : 2 jours
- 2027-03-26 au 2027-03-30 : 2 jours (lundi de Pâques le 29 mars)
- 2027-01-18 APRES_MIDI au 2027-01-20 SOIR : 2,5 jours
- 2027-01-18 APRES_MIDI au 2027-01-20 MIDI : 2 jours
- 2027-01-18 MATIN à MIDI : 0,5 jour
- 2027-01-16 au 2027-01-17 : 0 jour
- 2027-01-16 APRES_MIDI au 2027-01-18 SOIR : 1 jour
- 2027-01-29 au 2027-02-02 : 3 jours, dont 1 en janvier et 2 en février
- jours fériés mobiles de 2027 : 29 mars, 6 mai et 17 mai
- chevauchement : même demi-journée, matin puis après-midi du même jour, et dates séparées
- solde CP de 5 jours avec 3 jours de CP et 1 jour de RTT en attente : 2 jours de CP disponibles

Garde les tests existants de leave.test.ts. Lance tous les tests et donne-moi le résultat exact.
```

**Vérifie :**
- [ ] Tous les cas de la liste sont dans les tests, **avec les mêmes résultats attendus**. L'IA ne doit pas les avoir changés pour que les tests passent.
- [ ] Vérifie au moins deux cas toi-même avec un calendrier. C'est une bonne preuve d'analyse critique pour le journal.

---

## Prompt 7 : demandes d'absence

**But :** permettre à chacun de créer, d'envoyer et d'annuler ses demandes. Le solde ne change pas à cette étape.

```text
La page /absences existe déjà, avec le calendrier annuel interactif, la légende des couleurs et le catalogue des types d'absence (src/routes/absences.tsx, src/components/gta/, src/lib/absences/). Aujourd'hui, elle fonctionne seulement en mode développement, avec un compte simulé et un stockage dans le navigateur (stockage-local.ts). Branche-la sur la connexion et la base pour les trois rôles : remplace le compte simulé par la personne connectée, et le stockage du navigateur par la table absences. Garde le calendrier, le catalogue et les règles existantes. Chacun gère ses propres demandes. Ne crée pas encore la validation par le manager.

Formulaire (déjà présent, à garder) : type d'absence choisi dans le catalogue, date et moment de début, date et moment de fin, commentaire facultatif. Affiche la durée dès que les dates changent et, pour CP ou RTT, le solde actuel, les jours en attente et le solde disponible. Sous le commentaire, affiche : « N'indiquez aucune information médicale. »

Actions possibles sur ses propres demandes :
- Enregistrer un brouillon, puis le modifier ou l'envoyer. Les dates doivent être valides, mais le solde et les chevauchements ne bloquent pas un brouillon.
- Envoyer une demande : elle passe EN_ATTENTE. Elle ne peut alors plus être modifiée.
- Annuler une demande en BROUILLON ou EN_ATTENTE : elle passe ANNULEE et reste dans l'historique.

À l'envoi, le serveur :
1. prend l'identité du demandeur dans la session et recalcule la durée avec les fonctions existantes ; si elle est égale à 0, il refuse l'envoi ;
2. refuse un chevauchement avec une demande EN_ATTENTE ou VALIDEE de la même personne, et affiche les dates concernées ; les statuts BROUILLON, REFUSEE et ANNULEE sont ignorés ;
3. pour CP ou RTT, refuse l'envoi si la durée dépasse le solde disponible, et affiche le solde disponible et le nombre de jours demandés ;
4. ne modifie JAMAIS le solde.

Le navigateur ne choisit ni la durée enregistrée, ni le statut, ni le demandeur. Fais les contrôles et l'enregistrement dans une même transaction, en bloquant temporairement la fiche du demandeur : deux envois simultanés ne doivent pas contourner les règles de solde ou de chevauchement. Utilise le même blocage pour les annulations. Ajoute les envois et les annulations au journal, sans le commentaire.

Affichage : « Mes soldes », « Demandes à venir et en cours » et « Historique des 12 derniers mois ». Les brouillons restent accessibles, quelle que soit leur date. Pour chaque demande, affiche le type, les dates, les demi-journées, la durée, le statut et le motif éventuel. Ajoute aussi l'historique des 12 derniers mois à la fiche collaborateur, avec les mêmes droits que les absences. Utilise des libellés en français et n'indique jamais un statut uniquement par une couleur.

Critère d'acceptation : m.rousseau@entreprise.fr (CP 16,2) pose des CP du 18/01/2027 au 20/01/2027. La demande dure 3 jours et passe « En attente ». Le solde reste à 16,2 et le solde disponible passe à 13,2. Une seconde demande qui inclut le 20/01/2027 au matin est refusée. m.fournier@entreprise.fr (CP 0,3) ne peut pas envoyer 1 jour de CP. Teste aussi les règles en appelant directement les opérations serveur.
```

**Vérifie :**
- [ ] 1052 : 3 jours, « En attente », solde à **16,2** et solde disponible à **13,2**. Garde cette demande pour le prompt 8.
- [ ] 1052 : une autre demande le 20/01 au matin est refusée. Tu peux garder les mêmes dates en brouillon, puis l'annuler.
- [ ] 1041 : l'envoi d'un jour de CP est refusé avec un message clair. Un jour de Maladie peut être envoyé ; annule-le ensuite.
- [ ] Après rechargement de la page et reconnexion, les demandes sont toujours là.

---

## Prompt 8 : validation des demandes et soldes

**But :** permettre de valider ou de refuser les demandes et de mettre les soldes à jour.

```text
Ajoute le traitement des demandes d'absence. Crée une page simple /validations pour MANAGER et RH_ADMIN. Le tableau de bord sera fait plus tard. Le télétravail n'y apparaît jamais : il est validé automatiquement à l'envoi (D17, fonction envoyer de src/lib/absences/demandes.ts).

Qui peut traiter une demande :
- MANAGER : les demandes de son équipe directe (N+1 seulement ; le N+2 voit, mais ne valide pas).
- RH_ADMIN : toutes les demandes, notamment celles des personnes sans manager.
- Personne ne peut traiter sa propre demande, même RH_ADMIN.
Le serveur vérifie ces règles à chaque action, avec les rôles et les managers enregistrés à ce moment-là.

Actions :
- Valider une demande EN_ATTENTE : elle passe VALIDEE. Le serveur recalcule la durée, vérifie de nouveau les chevauchements et, pour CP ou RTT, le solde réel. Il déduit alors la durée du bon solde. Maladie, absence non rémunérée et autre ne modifient aucun solde. Si un contrôle échoue, rien ne change et la raison est affichée.
- Refuser une demande EN_ATTENTE : elle passe REFUSEE. Le motif est obligatoire (un texte composé seulement d'espaces est refusé) et visible par le demandeur. Le solde ne change pas. Le motif se choisit dans un menu déroulant de réponses prédéfinies, avec « Autre » en dernier : « Autre » ouvre un champ où le texte est obligatoire, un motif prédéfini accepte une précision facultative (D22, src/lib/absences/motifs-refus.ts).
- Annuler une demande VALIDEE dont la date de début est après aujourd'hui (Europe/Paris) : elle passe ANNULEE, avec un motif obligatoire. Pour CP ou RTT, la durée qui avait été déduite est recréditée une seule fois. Les mêmes personnes qui peuvent traiter une demande peuvent l'annuler. Le demandeur ne peut pas annuler lui-même une absence validée.
- Aucun autre changement de statut n'est possible depuis /validations. Les actions du demandeur sur ses brouillons et demandes en attente ne changent pas.

Le changement de statut, la modification du solde et la ligne du journal sont enregistrés ensemble : tout réussit ou rien ne change. Bloque temporairement la demande et la fiche du demandeur, toujours dans le même ordre que dans les actions existantes : un double clic ou deux validations simultanées ne doivent déduire le solde qu'une seule fois. Garde l'auteur et la date de la validation ou du refus. Pour une annulation, le journal doit garder l'auteur, la date, le motif, et les soldes avant et après.

Page /validations : affiche les demandes en attente (demandeur, type, dates, demi-journées, durée, solde actuel) avec les boutons Valider et Refuser. Affiche aussi les absences validées à venir que la personne peut annuler. Demande une confirmation avant chaque action, désactive les boutons pendant le traitement et affiche clairement le résultat. Ajoute dans le menu le nombre de demandes à traiter.

Critère d'acceptation : a.garcia@entreprise.fr (1043) valide les 3 jours de CP de 1052. Le solde passe de 16,2 à 13,2. Une seconde validation est refusée et le solde reste à 13,2. Montre-moi aussi les résultats réels de ces tests : refus sans motif, traitement de sa propre demande, demande d'une autre équipe, deux validations simultanées, et annulation puis recrédit. Utilise des données de test séparées ou remets les données exactement dans leur état initial.
```

**Vérifie :**
- [ ] 1043 valide la demande de 1052 : le solde CP passe de **16,2 à 13,2**.
- [ ] Le **réimport** du CSV laisse ce solde à **13,2**. C'est le test le plus important pour les soldes.
- [ ] 1046 ne voit pas les demandes de 1052 et ne peut pas les traiter.
- [ ] Le refus sans motif est bloqué. Avec un motif, le demandeur le voit et son solde ne change pas.
- [ ] Une demande de 1094 peut être traitée par 1091. 1091 ne peut pas traiter sa propre demande.
- [ ] L'annulation d'une absence validée à venir recrédite le solde une seule fois. Avec 1052, il revient à **16,2**.

---

## Prompt 9 : tableau de bord manager

**But :** couvrir le §5.4.

```text
Crée la page /tableau-de-bord. C'est la page d'accueil du MANAGER après connexion. Par défaut, elle affiche son équipe directe, sans le manager lui-même, avec une option « toute ma hiérarchie ». Pour RH_ADMIN, elle est accessible depuis le menu et porte sur toute l'entreprise, avec un filtre par service. Un COLLABORATEUR n'y a pas accès : sa page d'accueil devient /absences.

Contenu :
1. Demandes en attente : nombre visible en haut de page, puis liste avec les boutons Valider et Refuser. Réutilise les opérations et les règles existantes. Personne ne peut traiter sa propre demande.
2. « Qui est absent cette semaine ? » (le télétravail n'est pas une absence : affiche-le à part, par exemple avec la mention « en télétravail ») : tableau du lundi au vendredi, avec une ligne par personne absente. Distingue matin et après-midi, et indique les jours fériés. Compte uniquement les absences VALIDEES. Ajoute les boutons semaine précédente, semaine actuelle et semaine suivante, et affiche « Aucune absence » si besoin.
3. Jours d'absence par collaborateur sur le mois en cours : une ligne par personne, y compris à 0, et un graphique à barres lisible. Compte les absences VALIDEES de tous types, SAUF le télétravail (jour travaillé, voir D14 ; affiche-le à part), uniquement pour leur partie comprise dans le mois.
4. Soldes moyens CP et RTT : moyenne simple des soldes actuels de toutes les personnes affichées, calculée avec des décimaux exacts et affichée avec deux décimales. Affiche aussi le nombre de personnes. Pour une liste vide, affiche « — ».

La semaine et le mois en cours sont calculés dans le fuseau Europe/Paris. Place les calculs dans des fonctions testées, en réutilisant celles des absences. Les données affichées sont mises à jour après chaque validation, refus ou annulation. La page doit être lisible sur un écran de 13 pouces et sur une tablette. Le graphique doit aussi pouvoir être compris sans les couleurs.

Critère d'acceptation : avant toute déduction, l'équipe de 1043 (6 personnes : 1041, 1048, 1052, 1055, 1057 et 1060) a un solde moyen de 14,15 jours de CP et de 2,30 jours de RTT. Teste une absence du 29/01/2027 au 02/02/2027 : elle compte pour 1 jour en janvier et 2 jours en février.
```

**Vérifie :**
- [ ] Avec les soldes de départ, 1043 voit 6 personnes, avec en moyenne **14,15 jours de CP** et **2,30 jours de RTT**. Si la demande de 3 jours de 1052 est validée, la moyenne CP est de **13,65**.
- [ ] La semaine du 18/01/2027 affiche l'absence de 1052 seulement si elle est validée.
- [ ] 1046 ne voit personne de l'équipe de 1043. 1052 n'a pas accès à la page.
- [ ] RH_ADMIN voit toute l'entreprise et peut filtrer par service.

---

## Prompt 9 bis : tableau de bord RH (bilans et analyses GTA)

**But :** donner aux administrateurs RH une vue d'analyse de la GTA (décision D18). Ne remplace pas le tableau de bord manager du prompt 9, exigé par le CDC.

```text
Crée la page /bilan-gta, réservée à RH_ADMIN. Tout autre rôle reçoit un accès refusé, même en saisissant l'adresse ; le serveur vérifie le rôle. Ajoute-la au menu, dans le module « Temps et absences », couleur du module #C96740.

Reprends exactement les calculs de src/lib/absences/bilan.ts (bilanGta, evolutionMensuelle, periodeDuMois, periodeDeLAnnee), déjà testés, et l'affichage de src/components/gta/bilan-rh.tsx. Les données viennent de la base : absences et compteurs de toute l'entreprise.

Filtres sur une ligne : Mois ou Année, période précédente ou suivante, service.
Contenu :
1. Indicateurs : taux d'absentéisme (jours d'absence validés ÷ (effectif × jours ouvrés)), part santé (maladie, accident du travail, maladie professionnelle), jours de télétravail (jamais comptés comme absence), demandes en attente.
2. Évolution mensuelle de l'année : colonnes groupées « absence » (#C96740) et « télétravail » (#0D9488), une seule échelle en jours, légende, et les données en tableau.
3. Absences par type, avec la couleur de chaque type et son nom écrit.
4. Tableau par service : effectif, jours d'absence, taux, télétravail.
5. Soldes moyens CP, RTT et CET, avec deux décimales.
6. Les 10 plus gros soldes de CP anciens (N-2 + N-1) à poser avant le 31 mai, avec un lien vers le calendrier de la personne.

Seules les absences VALIDEES comptent, pour leur partie comprise dans la période. Les pourcentages ont deux décimales. Ne montre jamais le détail médical : seulement des jours et des types.
```

**Vérifie :**
- [ ] 1091 voit la page ; 1043, 1094 et 1052 reçoivent un accès refusé.
- [ ] Une absence du 29/01/2027 au 02/02/2027 compte 1 jour en janvier et 2 jours en février.
- [ ] Un télétravail validé augmente « Télétravail » mais pas le taux d'absentéisme.
- [ ] Les tests de src/lib/absences/bilan.test.ts passent.

---

## Prompt 10 : contrôle des droits

**But :** chercher les failles avant le point de suivi. Relance-le après l'ajout de chaque module et avant l'envoi final.

```text
Vérifie les droits de l'application. Pour l'instant, ne modifie rien.

Teste les vraies règles de la base et les opérations serveur avec une session réelle pour chaque cas : personne non connectée, COLLABORATEUR 1052, MANAGER 1043, MANAGER d'une autre équipe 1046 et RH_ADMIN 1091. Ne te contente pas de lire le code ou de regarder les menus. N'utilise pas un accès administrateur qui contourne les règles pour faire les tests de droits. Utilise des données de test séparées ou remets les données dans leur état initial.

Vérifie au minimum :
1. la lecture des fiches, salaires, rôles, absences et brouillons d'autres personnes, par l'adresse de la page et par un appel direct à la base ou au serveur ;
2. l'écriture directe dans chaque table, y compris la modification d'un solde, d'un statut, d'une durée, d'un rôle ou du lien d'un compte ;
3. l'envoi d'une demande au nom d'une autre personne ;
4. la validation de sa propre demande, ou de celle d'une autre équipe ;
5. l'import et la création de comptes par une personne qui n'est pas RH_ADMIN ;
6. l'inscription libre et l'utilisation d'un compte sans collaborateur associé ;
7. la présence d'un secret, d'un mot de passe, du vrai CSV ou de salaires dans le code envoyé au navigateur ou dans les fichiers publics ;
8. les fonctions de base accessibles directement, notamment celles qui contournent les règles d'accès ;
9. les données encore visibles après une déconnexion ou un changement de compte.

Donne-moi un tableau « test / compte / résultat attendu / résultat obtenu / OK ou FAILLE / preuve ». Écris « non testé » si tu n'as pas pu faire un test : ne le déduis pas. Classe les failles par gravité, explique-les simplement et propose les corrections. Attends mon accord avant de corriger.
```

**Vérifie :**
- [ ] Chaque « OK » correspond à un test réel. Refais toi-même les tests de l'étape 5 du scénario de recette.
- [ ] Après les corrections, **relance ce prompt**.

---

## Prompt 11 : absences non rémunérées pour la Paie

> **Remplacé par le prompt 15**, qui fait remonter dans la Paie toutes les données de la GTA, y compris ces absences. Ne l'envoie pas si tu utilises le prompt 15.

**À envoyer seulement après accord avec la personne qui fait la Paie.** Le CDC (§10.2) demande à la Paie de récupérer ces absences depuis la GTA.

```text
Ajoute à la GTA une lecture des absences non rémunérées destinée au module Paie. Ne modifie pas la Paie et ne calcule aucun montant.

À partir d'une année et d'un mois, l'opération renvoie une ligne par collaborateur concerné : id_collaborateur et nombre de jours. Elle compte uniquement les absences de type ABSENCE_NON_REMUNEREE et de statut VALIDEE, pour leur partie comprise dans le mois. Réutilise le calcul existant (jours ouvrés, jours fériés et demi-journées).

Elle est réservée à RH_ADMIN, avec un contrôle côté serveur. Elle ne renvoie ni commentaire ni autre type d'absence. C'est une simple lecture : elle ne modifie aucune donnée. La Paie devra conserver les valeurs utilisées quand elle clôture une période, pour qu'une annulation ultérieure ne modifie pas un bulletin déjà validé. Ajoute cette règle à la documentation du projet, sans la développer ici.

Critère d'acceptation : une absence non rémunérée validée du 29/01/2027 au 02/02/2027 donne 1 jour en janvier et 2 jours en février. Une demande en attente ou annulée donne 0. MANAGER et COLLABORATEUR sont refusés en appel direct.
```

**Vérifie :**
- [ ] Les résultats sont de 1 jour en janvier et 2 jours en février.
- [ ] La personne qui fait la Paie sait que le taux de temps de travail est enregistré en **pourcentage** : 80, et non 0,8. Il faut donc le diviser par 100 dans la formule du CDC.

---

## Prompt 12 : partie GTA du README

```text
Mets à jour le README en français. Retire les textes d'essai, mais garde les informations utiles sur Lovable et les parties des autres modules. Vérifie chaque information dans le projet. Écris « À COMPLÉTER » si une information manque : n'invente rien.

Ajoute :
1. l'adresse publique (À COMPLÉTER si tu ne la connais pas) et la stack réellement utilisée ;
2. les comptes de démonstration : i.lefevre@entreprise.fr (RH_ADMIN), a.garcia@entreprise.fr (MANAGER) et m.rousseau@entreprise.fr (COLLABORATEUR). Pour le mot de passe commun, écris « À COMPLÉTER PAR L'ÉQUIPE » et ne lis pas le secret ;
3. la procédure d'import, les formats acceptés et les différences entre le fichier fourni et le cahier des charges (séparateur, dates et encodage). Explique aussi les 2 e-mails en double du fichier fourni, l'alerte, la correction à la main (ma.muller@ et em.garcia@) et la règle « un réimport ne modifie pas les soldes existants » ;
4. les droits de chaque rôle, y compris l'accès aux salaires et la validation des demandes des personnes sans manager ;
5. les règles des absences : statuts, solde disponible, déduction à la validation, refus et annulation ;
6. les simplifications : décompte en jours OUVRÉS au lieu des 2,5 jours OUVRABLES acquis par mois (C. trav., art. L3141-3), pas d'acquisition automatique des congés, jours fériés de France métropolitaine hors Alsace-Moselle, décompte identique pour les temps partiels, et validation limitée au manager direct (N+1) ; le manager voit toute sa hiérarchie ;
7. les limites connues et les commandes pour lancer les tests.
```

**Vérifie :**
- [ ] Tu as ajouté toi-même l'adresse publique et le mot de passe de démonstration. Le CDC demande de l'indiquer dans le README : il doit donc être fictif et ne servir à rien d'autre.
- [ ] Le README décrit l'application telle qu'elle fonctionne vraiment.

---

## Prompt 13 : suppression de vos comptes réels

**Seulement après l'accord de toute l'équipe**, une fois que les comptes fictifs RH_ADMIN, MANAGER et COLLABORATEUR fonctionnent sur l'adresse publique, et **avant l'envoi du 10 janvier**. Cette suppression est définitive.

```text
Supprime les comptes de connexion qui appartiennent à de vraies personnes, c'est-à-dire tous les comptes qui ne sont pas reliés à un collaborateur du CSV fictif. Supprime aussi les anciennes données de droits qui les concernent, sans toucher aux absences ni aux autres données des comptes fictifs.

Avant de supprimer, donne-moi uniquement le nombre de comptes concernés, sans afficher leurs adresses e-mail ni d'autres données personnelles, et attends ma confirmation. Ne supprime aucun compte relié à un collaborateur du CSV. Ensuite, vérifie et donne-moi le nombre de comptes restants. Il doit être égal au nombre de collaborateurs du CSV ayant un compte. Ajoute au journal une ligne avec la date et le nombre de comptes supprimés, sans données personnelles.
```

**Vérifie :**
- [ ] Le nombre de comptes à supprimer correspond au nombre de membres de l'équipe qui avaient un compte réel.
- [ ] Les comptes réels ne permettent plus de se connecter. Les 3 comptes de démo fonctionnent toujours.
- [ ] Note la date de la suppression : elle pourra servir pour la partie RGPD du rapport (L4).

---

## Prompt 14 A : cadrage de la GTA, CDC §5.3 à §5.5 (à envoyer en premier)

**But :** faire analyser l'existant par Lovable et obtenir un cadrage complet de la GTA **avant tout développement**, sur le modèle du prompt de cadrage du Recrutement. Aucune modification n'est faite à cette étape.

**Avant d'envoyer :** joins le CDC et le fichier `GTA_RHeunis_pour_Lovable.md`. Si Lovable refuse ce fichier (trop long), envoie le prompt avec le CDC seul et dis-le-moi : je découperai le fichier.

```text
Nous poursuivons le SIRH existant « RHéunis ». Le cadrage général et le socle commun (connexion, rôles, import CSV, liste et fiche collaborateur) ont déjà été réalisés. Je souhaite maintenant intégrer la GTA décrite dans le CDC joint, sections 5.3 à 5.5, avec les ajouts ci-dessous.
Pour cette étape, analyse l'existant et propose le cadrage de la GTA. N'effectue aucune modification de code, de données ou de configuration avant ma validation.

CONTEXTE EXISTANT
Commence par lire AGENTS.md et examiner :
* L'authentification et les droits existants (RH_ADMIN, MANAGER, COLLABORATEUR).
* Le référentiel commun des collaborateurs : id_collaborateur, id_manager, service, taux de temps de travail, solde_cp, solde_rtt, date d'embauche et de fin de contrat.
* L'import CSV, l'archivage, la réactivation, le retrait des accès et les fiches « À corriger ».
* Ce qui existe déjà pour les absences, et le module Paie (périodes, variables mensuelles).
* Les composants, la présentation et le mode clair / sombre actuels.

Le fichier joint GTA_RHeunis_pour_Lovable.md contient une version de la GTA déjà développée et testée hors de Lovable (170 tests). Sers-t'en comme RÉFÉRENCE : réutilise ses règles et ses calculs testés (src/lib/absences/, src/lib/droits.ts) plutôt que de les réécrire. Ne l'applique pas tel quel :
* sa partie B touche l'import, la liste et la fiche collaborateur : ce socle a déjà été réalisé par l'équipe dans Lovable et ne doit pas être modifié par la GTA ;
* ses données sont gardées dans le navigateur (stockage-local.ts) : elles devront passer dans la base.

La base doit rester commune à l'ensemble du SIRH. La GTA doit utiliser les collaborateurs déjà présents, leurs identifiants, managers, services, taux de temps de travail et soldes. Ne propose pas de recréer un annuaire. Les absences sont des objets distincts, reliés à la fiche par id_collaborateur. Un collaborateur archivé garde son historique d'absences mais ne peut plus en déposer.

PÉRIMÈTRE FONCTIONNEL
5.3 : formulaire de demande (au minimum CP, RTT, Maladie, Absence non rémunérée, Autre ; catalogue complet des absences du droit français du fichier joint), demi-journées, commentaire ; durée en jours ouvrés hors week-ends et jours fériés français ; déduction du solde CP ou RTT à la validation, jamais à la saisie ; circuit Brouillon / En attente / Validée / Refusée / Annulée ; refus avec motif obligatoire (liste de motifs prédéfinis et « Autre » à écrire) ; historique des 12 derniers mois par collaborateur ; alerte de solde insuffisant et détection des chevauchements.
Ajouts 5.3 : compteurs CP et RTT détaillés N-2 / N-1 / N et CET, avec suivi mensuel (acquis, reste à acquérir, pris, en attente) ; proposition de compléter des RTT insuffisants par des CP, et inversement ; télétravail, qui n'est pas une absence et se valide automatiquement ; calendrier individuel par semaine, par mois ou par année ; planning de l'équipe par mois.
5.4 : tableau de bord manager : « qui est absent cette semaine ? », jours d'absence par collaborateur sur le mois en cours (sans le télétravail), demandes en attente avec Valider / Refuser, solde moyen de l'équipe en CP et RTT.
Ajouts 5.4 : notifications dans l'application (cloche, notifications flottantes, décisions mises en évidence) pour le demandeur et le valideur ; délégation des validations pendant les congés du manager (délégataire par défaut automatique et délégations datées) ; tableau de bord RH de bilans (taux d'absentéisme, par type, par service, évolution mensuelle, soldes moyens, CP anciens à poser).
Administration RH : jours fériés chômés ou travaillés (le 1er mai toujours chômé), jours chômés propres à l'entreprise, journée de solidarité par année (fractionnée par défaut, lundi de Pentecôte, autre jour férié ou un jour de RTT retiré au prorata), journal de toutes les modifications de compteurs (qui, quand, avant / après).
Paie : toutes les saisies et modifications de la GTA doivent remonter dans la Paie : absences non rémunérées par mois (CDC §10.2), absences validées par type et rémunération, soldes, et corrections faites après l'import du mois. Une période de paie clôturée n'est jamais modifiée.
5.5 : le scénario de recette minimal doit passer sans erreur : import par RH_ADMIN, 3 jours de CP posés par un COLLABORATEUR (« En attente », solde inchangé), demande visible dans le tableau de bord de son MANAGER, validation (solde CP diminué de 3 jours), fiche d'un collègue refusée au COLLABORATEUR.

PRÉSENTATION
Conserve les composants, la typographie et l'organisation actuels. Sur les pages de la GTA, toute l'interface prend la couleur du module, le terracotta #C96740 (variable --gta et classe .module-gta du fichier joint), avec un texte foncé #1C1917 sur cette couleur : le blanc n'est pas assez contrasté. Préserve les couleurs des autres modules. Respecte le mode clair / sombre existant et vérifie les contrastes dans les deux modes. Les couleurs des types d'absence ne doivent jamais être le seul moyen de les reconnaître (abréviation et libellé). Utilise APP_NAME pour conserver le nom RHéunis.

DROITS
RH_ADMIN : toute l'entreprise, saisie d'une absence pour n'importe qui (validée aussitôt), validation de toutes les demandes, y compris les siennes, administration RH, tableau de bord RH.
MANAGER : voit les absences de sa hiérarchie, jamais celles de l'équipe d'un autre manager ; valide ou refuse les demandes de son équipe directe (N+1) ; ne saisit pas d'absence pour son équipe ; ne valide jamais sa propre demande.
Délégataire : pendant une délégation, traite les demandes de l'équipe directe du manager concerné, jamais la sienne.
COLLABORATEUR : ses propres absences, soldes et historique uniquement. Les brouillons restent privés.
Les protections doivent fonctionner côté serveur et dans la base, pas seulement par masquage des boutons. Un compte désactivé doit perdre ses accès. Propose aussi comment éviter qu'un manager voie le motif médical d'une absence (par exemple « Absent » au lieu de « Arrêt maladie »), sans le décider seul.

DONNÉES ET BUDGET
Les données doivent être enregistrées dans la base partagée, sans dépendre de localStorage pour les données métier : absences, compteurs, journal des compteurs, délégations, notifications lues et paramètres du calendrier. Préserve les imports existants : mise à jour par id_collaborateur, absence de doublons et conservation des personnes absentes d'un import partiel. Préserve les historiques et le fonctionnement des autres modules, Paie comprise.
Notre budget total reste de 25 € par mois. N'active aucun service payant, aucun envoi d'e-mail facturé ni appel d'IA facturé sans accord explicite. Les notifications restent dans l'application.

RÉSULTAT ATTENDU
Présente simplement :
1. L'état actuel.
2. Ce qu'il faut ajouter, et ce qu'il faut réutiliser du fichier joint.
3. Les relations entre les données de la GTA, le socle commun et la Paie.
4. La matrice des droits.
5. Le découpage des développements de 5.3 à 5.5, une fonctionnalité par étape, avec la recette 5.5 en dernière étape.
6. Les conflits entre le fichier joint et l'existant, avec pour chacun 2 ou 3 choix et ta recommandation.
7. Les éventuels coûts et limites.
8. Un aperçu visuel proposé de la GTA (planning, calendrier individuel, tableau de bord manager).

Termine en attendant ma validation. Ne lance pas les développements suivants automatiquement.
```

**Vérifie dans la réponse de Lovable :**
- [ ] Aucune modification n'a été faite (sinon, annule avec l'historique de Lovable).
- [ ] Le découpage prévoit **une fonctionnalité par étape** (CDC §3.4) et finit par la recette 5.5.
- [ ] Il **ne touche pas** à l'import, à la liste ni à la fiche collaborateur de l'équipe.
- [ ] Le tableau de bord **manager** (§5.4) est bien prévu : il est exigé par la recette n° 3.
- [ ] Les conflits sont listés avec des choix. Note chaque décision dans le journal de prompts.
- [ ] Ensuite, envoie chaque étape du découpage validé, une par une, en joignant le fichier si Lovable en a besoin. Le prompt 14 B ci-dessous et le prompt 15 restent utiles comme modèles de consignes.

---

## Prompt 14 B : intégrer le code GTA préparé dans Claude Code (après le cadrage 14 A)

**But :** faire entrer dans Lovable tout le travail GTA fait dans Claude Code, **sans casser ni remplacer** ce que l'équipe a déjà fait dans Lovable (anomalies, archivage, fiches « À corriger », etc.). Lovable connaît son propre code : c'est lui qui fusionne, mais il doit te poser ses questions avant de modifier quoi que ce soit.

**Avant d'envoyer :**
1. Joins le fichier `GTA_RHeunis_pour_Lovable.md` au message (bouton de pièce jointe du chat Lovable). Il contient 43 fichiers nouveaux et 12 fichiers existants à fusionner (version du 06/12).
2. Le fichier est long (environ 450 000 caractères). Si Lovable refuse la pièce jointe ou dit qu'il ne la lit pas en entier, **n'insiste pas** : dis-le-moi, je le découperai en plusieurs parties.
3. Envoie le prompt en mode **Chat** (discussion, sans modification) si Lovable te le propose : la première réponse attendue est une liste de questions, pas du code.

```text
Je joins le fichier GTA_RHeunis_pour_Lovable.md. Il contient le module GTA (temps et absences) de RHéunis, préparé et testé hors de Lovable :
- Partie A : des fichiers nouveaux, à créer ;
- Partie B : des modifications de fichiers existants, sous forme de différences par rapport à la version GitHub du 02/12. Elles sont à FUSIONNER avec la version actuelle du projet, jamais à coller à la place.

Règle principale : ce fichier vient COMPLÉTER le projet. Il ne doit rien casser, rien supprimer et rien remplacer de ce qui existe déjà dans Lovable, en particulier le travail de l'équipe qui n'est peut-être pas encore sur GitHub : anomalies des fiches (src/lib/collaborateurs/anomalies.ts), statut et archivage des collaborateurs (statut.ts, archive_le, archiver_collaborateur, reactiver_collaborateur, historique_archivage), fiches « À corriger », filtres dans l'adresse, et tout ce qui touche à Paie, Recrutement et ADP.

ÉTAPE 1 — NE MODIFIE RIEN. Lis le fichier, compare-le au projet actuel et réponds-moi seulement avec :
1. la liste des fichiers de la partie A que tu vas créer, et ceux qui existent déjà sous ce nom (conflit) ;
2. pour chaque fichier de la partie B : ce que l'équipe y a changé depuis le 02/12, et si ma modification s'y ajoute sans difficulté ou entre en conflit ;
3. TOUS les conflits, même petits, avec pour chacun : ce que fait le code actuel, ce que propose mon fichier, et 2 ou 3 choix possibles, dont ta recommandation. Exemples de conflits à vérifier :
   - import CSV : mon fichier REJETTE les lignes en erreur (avec correction à la main avant import), comme l'exige le cahier des charges §4.2 (« ligne rejetée, les autres importées », « seconde occurrence rejetée »), alors que l'équipe IMPORTE peut-être les lignes en erreur en les signalant « À corriger » ;
   - useCollaborateurs : la GTA doit-elle utiliser seulement les collaborateurs actifs (sans les archivés) ?
   - nom de l'application (APP_NAME = « RHéunis »), menu, styles.css, __root.tsx ;
   - types.ts et store.tsx (champs, historique des imports) ;
4. les questions que tu te poses.
Puis ARRÊTE-TOI et attends mes réponses. Ne commence aucune modification, même pour un fichier sans conflit, tant que je n'ai pas répondu « tu peux y aller ».

ÉTAPE 2 — seulement après mon accord, et en suivant mes réponses :
- crée les fichiers de la partie A tels qu'ils sont ;
- fusionne la partie B seulement pour les fichiers retenus lors du cadrage (prompt 14 A) : l'import, la liste et la fiche collaborateur de l'équipe restent tels quels, sauf décision contraire ; garde tout le code actuel et ajoute mes changements ; si un choix n'a pas été tranché, demande-moi au lieu de décider ;
- ne modifie pas la base de données, ni les migrations, ni les fichiers générés (src/routeTree.gen.ts se met à jour tout seul) ;
- ne touche à aucun fichier des modules Paie, Recrutement et ADP ;
- garde /absences et /simulation réservées au mode développement, comme dans le fichier (le choix de compte et le stockage dans le navigateur sont temporaires ; la base viendra au prompt suivant) ;
- ne supprime ni ne modifie aucun test existant pour le faire passer.

ÉTAPE 3 — vérifie et rends compte :
- lance tous les tests et la vérification des types : donne le nombre exact de tests réussis et échoués (attendu : 170 tests GTA réussis, plus les tests de l'équipe) et le message exact de chaque échec, sans le corriger seul ;
- liste les fichiers créés et modifiés, et pour chaque fichier fusionné, ce que tu as gardé de l'équipe ;
- confirme que les pages et fonctions de l'équipe (anomalies, « À corriger », archivage, réactivation) marchent comme avant.
```

**Vérifie :**
- [ ] La première réponse de Lovable est une **liste de conflits et de questions**, sans aucune modification. S'il a déjà modifié du code, annule avec l'historique de Lovable et renvoie le prompt.
- [ ] Le conflit sur l'**import CSV** (rejeter ou importer les lignes en erreur) est bien posé : c'est une décision d'équipe, prends-la avec elle. Envoie-moi sa réponse si tu veux un avis.
- [ ] Après intégration : 170 tests GTA réussis, et les fiches « À corriger », l'archivage et la réactivation marchent toujours.
- [ ] Dans l'aperçu, en mode développement : planning, calendrier individuel, couleur #C96740 sur la GTA, tableau de bord RH, suivi mensuel des compteurs, motifs de refus, vues semaine / mois / année, notifications, délégations, onglet « Administration RH » (jours fériés, journée de solidarité, journal des compteurs) (voir `Transfert_vers_Lovable.md`).
- [ ] Sur l'adresse publique : /absences affiche le message d'attente et /simulation n'existe pas.

---

## Prompt 15 : enregistrer la GTA en base et la faire remonter dans la Paie (étape 2 sur 2)

**But :** que **toutes les saisies et modifications faites dans la GTA remontent dans la Paie** (CDC §10.2), en passant par la base Lovable Cloud. À envoyer seulement quand le prompt 14 est terminé et vérifié. Remplace le prompt 11.

**Avant d'envoyer :** préviens la personne qui fait la Paie. La première réponse de Lovable décrira la Paie existante : relisez-la ensemble.

```text
Le module GTA est intégré (prompt précédent), mais ses absences et compteurs restent dans le navigateur (src/lib/absences/stockage-local.ts). Objectif : les enregistrer dans la base et faire remonter TOUTES les saisies et modifications de la GTA dans le module Paie, sans rien casser de ce qui existe.

ÉTAPE 1 — NE MODIFIE RIEN. Réponds-moi seulement avec :
1. l'état actuel du module Paie : tables, écrans, périodes de paie (ouverture, statut En cours / Validée), variables mensuelles, et la façon dont il récupère aujourd'hui les absences (ou « rien n'existe encore ») ;
2. les tables et fonctions de la base que tu proposes pour la GTA (voir ci-dessous) et ce qu'elles changent pour les tables existantes ;
3. tous les conflits et toutes tes questions, avec pour chacun 2 ou 3 choix et ta recommandation. Pose au minimum ces questions :
   a. Quels types d'absence réduisent le salaire dans la paie simplifiée du CDC : seulement ceux marqués « non rémunérée » (congé sans solde, sabbatique, enfant malade, autre), ou aussi ceux indemnisés par la Sécurité sociale ou par une allocation (maladie, maternité, congé parental…) ?
   b. Que faire d'une absence créée, modifiée ou annulée après que la Paie a importé le mois : période En cours ou période Validée (clôturée) ?
   c. La Paie doit-elle afficher les soldes CP, RTT et CET sur le bulletin ?
Puis ARRÊTE-TOI et attends mes réponses.

ÉTAPE 2 — seulement après mon accord :
A. Base de données (avec les droits de src/lib/droits.ts, vérifiés par la base et le serveur, jamais seulement par l'écran) :
- table des absences : tous les champs de l'interface Absence (src/lib/absences/demandes.ts), dont statut, durée, motif, decide_par (« AUTOMATIQUE » pour le télétravail), decide_le et l'imputation sur les compteurs ;
- table des compteurs par collaborateur : CP N-2, N-1, N, RTT N-2, N-1, N, CET (src/lib/absences/compteurs.ts) ;
- journal des changements des absences : qui, quand, quelle action (création, envoi, validation, refus, annulation, ajustement RH), valeurs avant et après ;
- journal des compteurs (D27), délégations et délégataire par défaut (D25), notifications lues par utilisateur (D26), paramètres du calendrier : jours fériés travaillés, jours chômés ajoutés, journée de solidarité par année (D23) — voir src/lib/absences/stockage-local.ts, qui liste tout ce qui est aujourd'hui gardé dans le navigateur ;
- remplace le stockage du navigateur et le compte simulé par la personne connectée ; garde exactement les règles et les calculs existants (ils sont testés).
B. Lecture pour la Paie (réservée à RH_ADMIN, contrôlée côté serveur, en lecture seule ; la GTA ne calcule aucun montant et la Paie ne modifie jamais la GTA). Pour une année et un mois :
1. jours d'absence non rémunérée par collaborateur (variable du CDC §10.2), selon la réponse à la question a ;
2. toutes les absences VALIDEES par collaborateur et par type, avec leur catégorie de rémunération (MAINTENUE, IJ_SECURITE_SOCIALE, ALLOCATION, NON_REMUNEREE ; le télétravail TRAVAIL est fourni à part et n'a aucun effet sur la paie) ;
3. les soldes CP, RTT et CET de chaque collaborateur au dernier jour du mois ;
4. les corrections : toute absence créée, modifiée ou annulée après l'import du mois par la Paie est signalée à la Paie, avec l'écart en jours. Une période Validée n'est jamais modifiée : l'écart est reporté sur la période suivante, selon la réponse à la question b.
Seule la partie de chaque absence comprise dans le mois compte (réutilise dureeAbsence de src/lib/absences/periode.ts). Les demandes en attente, refusées ou annulées ne comptent pas.
C. Côté Paie : branche l'import de ces données dans la saisie des variables mensuelles SEULEMENT si je te le confirme après l'étape 1, et sans changer les calculs de la Paie.

ÉTAPE 3 — vérifie et rends compte : tests (nombre exact), fichiers et tables créés ou modifiés, et ces contrôles :
- une absence non rémunérée validée du 29/01/2027 au 02/02/2027 donne 1 jour en janvier et 2 jours en février ;
- un télétravail validé n'apparaît dans aucun total d'absence ;
- une absence annulée après l'import de janvier est signalée à la Paie avec un écart ;
- MANAGER et COLLABORATEUR sont refusés en appel direct sur les lectures de la Paie.
```

**Vérifie :**
- [ ] La première réponse décrit la Paie existante et pose au moins les questions a, b et c, sans rien modifier.
- [ ] Les réponses aux questions a, b et c sont prises **avec la personne qui fait la Paie** et notées dans le journal de prompts.
- [ ] Le taux de temps de travail est enregistré en **pourcentage** (80, et non 0,8) : la Paie doit le diviser par 100 dans la formule du CDC.
- [ ] Après validation d'une absence non rémunérée dans la GTA, elle apparaît dans les variables du mois de la Paie ; après son annulation, la Paie signale l'écart.

---

## Prompt de correction

Utilise-le quand un test échoue. Remplace les parties entre crochets. Après trois échecs sur la même erreur, reviens à la dernière version qui fonctionnait et décris le problème autrement. Attention : revenir à une ancienne version du code n'annule pas forcément les changements faits dans la base.

```text
Un test échoue. Corrige uniquement ce problème.

Compte et rôle utilisés : [ex. m.rousseau@entreprise.fr, COLLABORATEUR]
Page : [adresse]
Étapes : [ce que j'ai fait, dans l'ordre]
Résultat attendu : [...]
Résultat obtenu : [... avec le message d'erreur exact]

Cherche d'abord la cause et explique-la-moi simplement. Corrige-la ensuite sans modifier les autres règles ni affaiblir les droits. Ne change pas le résultat attendu d'un test pour le faire passer. Ajoute un test qui reproduit le problème, lance tous les tests et donne-moi leur résultat réel.
```

---

## Recette finale (§5.5 du CDC)

Fais-la sur **l'adresse publique**, dans une fenêtre privée. Pour chaque étape, note la date, le résultat et une capture : cela servira au plan de recette du rapport (L4).

Les chiffres ci-dessous supposent que 1052 a ses soldes de départ, sans demande en attente. **Une demande validée lors d'une répétition bloque les mêmes dates et réduit le solde.** Après chaque répétition, fais annuler l'absence par 1043 (possible uniquement avant son début). Le solde doit revenir à 16,2.

| # | Action | Résultat attendu | OK ? |
|---|---|---|---|
| 1 | 1091 importe le CSV fourni par l'enseignant | Alerte « 2 collaborateurs sur 100 ne seront pas importés », avec les raisons. Correction à la main de la ligne 39 (ma.muller@) et de la ligne 101 (em.garcia@), puis import : 0 créé, 100 mis à jour, 0 rejeté ; liste paginée | ☐ |
| 2 | 1052 pose des CP du 18 au 20/01/2027 | 3 jours ; « En attente » ; solde toujours à 16,2 | ☐ |
| 3 | 1043 se connecte | La demande apparaît dans son tableau de bord | ☐ |
| 4 | 1043 valide | Le solde CP de 1052 passe à 13,2 | ☐ |
| 5 | 1052 ouvre `/collaborateurs/1055` | Accès refusé | ☐ |

Le 10 janvier, laisse l'application dans l'état prévu pour la démonstration. Le CDC interdit de la modifier ensuite, et une répétition change aussi ses données : **fais la dernière avant l'envoi**.
