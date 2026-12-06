// Construction de la DÉMO PUBLIQUE de la GTA pour GitHub Pages (site statique, sans serveur).
// Ce fichier ne sert pas dans Lovable, qui utilise vite.config.ts.
// Mode d'emploi : scripts/construire-pages.sh (construit le site dans site/GTA_part).
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  vite: {
    // Le site est servi à l'adresse https://elji93.github.io/GTA_part/
    base: "/GTA_part/",
  },
});
