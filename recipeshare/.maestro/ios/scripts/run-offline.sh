#!/bin/bash
# Offline cache and interrupted save on the iOS simulator. Usage: run-offline.sh 08|20
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="$HOME/.maestro/bin:$PATH"
export MAESTRO_CLI_NO_ANALYTICS=1
export MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true
DEVICE="${SIM:-0D6313F3-910F-4A8F-9598-1F45E4D83DA7}"
run() { maestro test --device "$DEVICE" "$ROOT/offline/$1"; }
offline() { python3 "$ROOT/scripts/set-offline.py" "$1"; }

case "${1:-}" in
  08)
    run 08-offline-cache-prepare.yaml
    offline on
    trap 'offline off' EXIT
    run 08-offline-cache.yaml
    ;;
  20)
    run 20-finalize-recipe-prepare.yaml
    offline on
    trap 'offline off' EXIT
    run 20-finalize-recipe-offline.yaml
    offline off
    trap - EXIT
    run 20-finalize-recipe.yaml
    ;;
  *)
    echo "usage: run-offline.sh 08|20"
    exit 2
    ;;
esac
