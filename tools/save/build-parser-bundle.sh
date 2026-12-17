#!/bin/bash
# Tarayıcı için ayrıştırıcı paketi: @etothepii/satisfactory-file-parser (MIT) -> assets/vendor/sf-save-parser.js (IIFE, global SFSaveParser).
# Kullanım: bash tools/save/build-parser-bundle.sh   (geçici klasörde npm i + esbuild; repoya node_modules eklenmez)
set -euo pipefail
R="$(cd "$(dirname "$0")/../.." && pwd)"; T="$(mktemp -d)"; cd "$T"
npm init -y >/dev/null && npm i @etothepii/satisfactory-file-parser esbuild >/dev/null
npx esbuild node_modules/@etothepii/satisfactory-file-parser/build/index.js --bundle --minify --format=iife --global-name=SFSaveParser --platform=browser --outfile="$R/assets/vendor/sf-save-parser.js"
cp node_modules/@etothepii/satisfactory-file-parser/LICENCE.md "$R/assets/vendor/sf-save-parser.LICENSE.md"
grep '"version"' node_modules/@etothepii/satisfactory-file-parser/package.json
