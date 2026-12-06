# PROJET SIRH 

projet sirh en

coucou

bonjour

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/9c84b68d-7638-47b1-9f66-5403bbfe1804).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Comptes administrateurs et mots de passe

Les comptes administrateurs qui ont reçu des autorisations sont ceux de vraies personnes, les membres de l'équipe. Ils sont stockés uniquement dans Lovable Cloud, avec leurs mots de passe. Ils ne figurent ni dans ce dépôt, ni dans le code, ni dans les prompts.

Pour respecter le RGPD, ces comptes ne sont jamais copiés dans Claude Code, ni dans un autre outil d'IA. Le code n'en a pas besoin : il fonctionne avec les comptes fictifs du CSV.

- Pour les tests et la démonstration, utilisez uniquement les comptes fictifs du CSV, par exemple i.lefevre@entreprise.fr (RH_ADMIN), a.garcia@entreprise.fr (MANAGER) et m.rousseau@entreprise.fr (COLLABORATEUR).
- Le mot de passe de démonstration est enregistré dans les secrets de Lovable, sous le nom `MOT_DE_PASSE_DEMO`. Il n'est jamais écrit dans le code.
- Les comptes réels seront supprimés avant l'envoi des livrables, le 10 janvier 2027. Seuls les comptes fictifs resteront.

## Simulation de la recette GTA (développement uniquement)

La page `/simulation` rejoue la recette du cahier des charges (§5.5) avec le CSV fictif de `src/test/fixtures/` et les vraies règles de `src/lib`. Elle ne nécessite ni base de données ni connexion : un bouton permet de choisir le compte simulé.

- Elle fonctionne uniquement en mode développement (`npm run dev`, puis http://localhost:8080/simulation).
- Sur l'application publiée, elle répond « page introuvable » et le CSV de test n'est pas publié. Sinon, n'importe qui pourrait se faire passer pour un RH_ADMIN et télécharger les salaires.
- La même recette est vérifiée automatiquement par `npm test`, dans `src/test/recette-gta.test.ts`.
