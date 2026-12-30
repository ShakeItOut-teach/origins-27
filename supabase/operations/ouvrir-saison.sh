#!/usr/bin/env bash
set -euo pipefail

usage="${1:?suivante ou recommencer}"
dossier="$(cd "$(dirname "$0")" && pwd)"
lancer() {
  psql -X -v ON_ERROR_STOP=1 -v VERBOSITY=terse "$@"
}

echo "== Avant"
lancer -f "$dossier/ouvrir-saison-releve.sql"

echo "== L'ouverture, en une seule transaction"
lancer -v usage="$usage" -v phrase="${PHRASE:-}" -v graine="${GRAINE:-}" \
  -v reglages="$(cat "$dossier/ouvrir-saison-reglages.json")" \
  -f "$dossier/ouvrir-saison.sql"

echo "== Après"
lancer -f "$dossier/ouvrir-saison-releve.sql"
