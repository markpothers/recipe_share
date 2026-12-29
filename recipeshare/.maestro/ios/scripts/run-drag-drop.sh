#!/bin/bash
# Ingredient and instruction drag-and-drop on the iOS simulator Expo Go session.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="$HOME/.maestro/bin:$PATH"
export MAESTRO_CLI_NO_ANALYTICS=1
export MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true
export SIM="${SIM:-0D6313F3-910F-4A8F-9598-1F45E4D83DA7}"
maestro test --device "$SIM" "$ROOT/drag/21-drag-drop.yaml"
python3 "$ROOT/scripts/drag-recipe-row.py" "Chicken" "Brown rice"
maestro test --device "$SIM" "$ROOT/drag/21-drag-drop-assert.yaml"
python3 "$ROOT/scripts/drag-recipe-row.py" "step 1" "step 2"
maestro test --device "$SIM" "$ROOT/drag/21-drag-drop-finish.yaml"
