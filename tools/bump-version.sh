#!/bin/sh
# Uso: tools/bump-version.sh  → incrementa la versione e aggiorna index.html e version.json.
# Da lanciare prima di ogni commit che cambia l'app: l'r1 si aggiornerà da solo.
set -e
cd "$(dirname "$0")/.."
OLD=$(sed -n 's/.*"version": *"\([0-9]*\)".*/\1/p' version.json)
NEW=$((OLD + 1))
echo "{\"version\": \"$NEW\"}" > version.json
sed -i "s/content=\"$OLD\"/content=\"$NEW\"/; s/?v=$OLD\"/?v=$NEW\"/g" index.html
echo "Versione $OLD → $NEW"
