#!/bin/bash
# Ingredient and instruction drag-and-drop on the Expo Go emulator session.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="$HOME/.maestro/bin:$HOME/Library/Android/sdk/platform-tools:$PATH"
export MAESTRO_CLI_NO_ANALYTICS=1
export MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true
adb reverse tcp:8081 tcp:8081 >/dev/null
adb reverse tcp:3000 tcp:3000 >/dev/null
maestro test "$ROOT/drag/21-drag-drop.yaml"
python3 "$ROOT/scripts/drag-recipe-row.py" "Chicken" "Brown rice"
maestro test "$ROOT/drag/21-drag-drop-assert.yaml"
python3 "$ROOT/scripts/drag-recipe-row.py" "step 1" "step 2"
maestro test "$ROOT/drag/21-drag-drop-finish.yaml"
