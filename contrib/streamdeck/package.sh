#!/usr/bin/env bash
# Packs the Stream Deck plugin into the file Stream Deck installs on a double
# click: package.sh <output.streamDeckPlugin>
set -euo pipefail
output=$(realpath -m "$1")
cd "$(dirname "$0")"
rm -f "$output"
zip -qrX "$output" io.github.niveeyy.vaultify.sdPlugin
