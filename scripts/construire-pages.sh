#!/usr/bin/env bash
# Construit la démo publique de la GTA pour GitHub Pages, dans site/GTA_part.
# Le mode « page unique » de TanStack Start ne fonctionne pas avec la configuration Lovable :
# on construit le site normalement, on le lance en local, puis on enregistre chaque page en HTML.
# Chaque page se recharge ensuite dans le navigateur (données fictives gardées dans le navigateur).
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf .output site
VITE_DEMO_PUBLIQUE=true NITRO_PRESET=node-server npx vite build --config vite.config.pages.ts
PORT=4173 node .output/server/index.mjs & SERVEUR=$!
trap 'kill $SERVEUR' EXIT
sleep 3
mkdir -p site/GTA_part
cp -r .output/public/. site/GTA_part/
for page in collaborateurs absences import; do
  mkdir -p "site/GTA_part/$page"
  curl -sf "http://localhost:4173/GTA_part/$page" -o "site/GTA_part/$page/index.html"
done
cat > site/GTA_part/index.html <<'HTML'
<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=./collaborateurs/"><title>RHéunis — démonstration GTA</title></head><body><p><a href="./collaborateurs/">Ouvrir la démonstration RHéunis</a></p></body></html>
HTML
cat > site/GTA_part/404.html <<'HTML'
<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=/GTA_part/collaborateurs/"><title>Page introuvable — RHéunis</title></head><body><p>Page introuvable. <a href="/GTA_part/collaborateurs/">Revenir à la démonstration</a></p></body></html>
HTML
touch site/GTA_part/.nojekyll
echo "Site prêt dans site/GTA_part : à publier sur la branche gh-pages."
