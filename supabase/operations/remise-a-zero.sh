#!/usr/bin/env bash
# La remise à zéro de la saison 1 (ADR 0153), telle que le flux « Remise à zéro de la saison »
# la lance : les comptes avant, le bloc en une seule transaction, les comptes après.
# La base visée vient des variables de `psql` (PGHOST, PGPORT, PGUSER, PGDATABASE, PGPASSWORD,
# PGSSLMODE) : la même commande sert à l'essai à blanc et à la base en ligne.
set -euo pipefail

dossier="$(cd "$(dirname "$0")" && pwd)"

echo "== Avant la remise à zéro"
psql -X -v ON_ERROR_STOP=1 -f "$dossier/remise-a-zero-comptes.sql"

echo "== La remise à zéro (une seule transaction)"
psql -X -v ON_ERROR_STOP=1 --single-transaction -f "$dossier/remise-a-zero-saison-1.sql"

echo "== Après la remise à zéro"
psql -X -v ON_ERROR_STOP=1 -f "$dossier/remise-a-zero-comptes.sql"
