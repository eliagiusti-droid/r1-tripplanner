#!/bin/sh
# Uso: tools/bump-version.sh  → incrementa la versione in version.json, index.html e sw.js.
# Da lanciare prima di ogni commit che cambia l'app: i telefoni si aggiorneranno da soli.
set -e
cd "$(dirname "$0")/.."
OLD=$(sed -n 's/.*"version": *"\([0-9]*\)".*/\1/p' version.json)
NEW=$((OLD + 1))
echo "{\"version\": \"$NEW\"}" > version.json
sed -i "s/content=\"$OLD\"/content=\"$NEW\"/; s/?v=$OLD\"/?v=$NEW\"/g" index.html
sed -i "s/const VERSION = '$OLD';/const VERSION = '$NEW';/" sw.js
echo "Versione $OLD → $NEW"
