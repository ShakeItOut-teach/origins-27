#!/usr/bin/env bash
set -euo pipefail

ici="$(cd "$(dirname "$0")" && pwd)"
export PHRASE GRAINE="${GRAINE:-}"

derniere() {
  psql -X -q -A -t -v ON_ERROR_STOP=1 -c "select max(s.id) from public.saisons s"
}

reculer() {
  psql -X -q -v ON_ERROR_STOP=1 -c "update public.saisons set debut = debut - interval '$1'"
}

ouvrir() {
  bash "$ici/../operations/ouvrir-saison.sh" "$1"
}

refuser() {
  local sortie
  if sortie="$(ouvrir "$1" 2>&1)"; then
    echo "::error::« $1 » avec la phrase « $PHRASE » aurait dû être refusé."
    exit 1
  fi
  if ! grep -q "$2" <<< "$sortie"; then
    echo "::error::Refus inattendu : $(tail -n 1 <<< "$sortie")"
    exit 1
  fi
  echo "juste : refusé ($2)"
}

reculer "2 days"
saison="$(derniere)"
PHRASE="OUVRIR-APRES-SAISON-$saison"
refuser suivante "pas finie"
refuser recommencer "La phrase"
PHRASE="EFFACER-LES-PARTIES-DE-LA-SAISON-$saison-EN-COURS"
ouvrir recommencer
refuser recommencer "La phrase"
test "$(derniere)" = "$((saison + 1))"

reculer "1 day"
PHRASE="OUVRIR-APRES-SAISON-$((saison + 1))"
refuser suivante "pas finie"
reculer "28 days"
ouvrir suivante
refuser suivante "La phrase"
test "$(derniere)" = "$((saison + 2))"
echo "juste : les deux usages ont tourné sur la base jetable"
