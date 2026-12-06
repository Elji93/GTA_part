# Partie GTA de RHéunis (Master 2 SIRH, 2026-2027)

Ce dépôt contient la partie **GTA** (gestion des temps et des absences, cahier des charges §5.3 à §5.5) du SIRH RHéunis, préparée et testée dans Claude Code.

- `src/lib/absences/`, `src/lib/droits.ts` : règles métier (jours ouvrés et jours fériés, circuit des demandes, compteurs N-2 / N-1 / N / CET, télétravail, délégations, notifications, journal des compteurs, historique sur 12 mois, bilans RH), avec leurs tests.
- `src/components/gta/`, `src/routes/absences.tsx` : écrans de la GTA (planning, calendrier semaine / mois / année, tableau de bord RH, administration RH).
- `docs/Prompts_Lovable_GTA.md` : prompts Lovable et décisions D1 à D30.
- `docs/Transfert_vers_Lovable.md` : guide d'intégration dans Lovable.
- `docs/GTA_RHeunis_pour_Lovable.md` : fichier unique à joindre aux prompts 14 A et 14 B.
- `docs/Suivi des prompts – Projet SIRH M2.xlsx` : journal de prompts.

Toutes les données sont fictives (CSV fourni par l'enseignant). Aucun compte réel, mot de passe ni clé n'y figure : `.env` et les fichiers de configuration Lovable ne sont pas publiés.

Lancer les tests : `npm install`, puis `npx vitest run` (170 tests GTA).
La page /absences ne fonctionne qu'en mode développement (`npx vite dev`) tant que la connexion n'est pas branchée.

## Démonstration en ligne (GitHub Pages)

Adresse : https://elji93.github.io/GTA_part/

C'est une démonstration statique, sans serveur ni base de données : comptes simulés (sélecteur « Compte ») et données fictives du CSV de l'enseignant, gardées uniquement dans le navigateur de chaque visiteur. Elle est construite avec `VITE_DEMO_PUBLIQUE=true` ; ce mode n'est jamais activé dans Lovable.

Mettre à jour la démo : `scripts/construire-pages.sh`, puis publier le contenu de `site/GTA_part` sur la branche `gh-pages`.
