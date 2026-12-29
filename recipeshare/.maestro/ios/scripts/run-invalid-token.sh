#!/bin/bash
# Invalid-token logout on the iOS simulator Expo Go session.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="$HOME/.maestro/bin:$PATH"
export MAESTRO_CLI_NO_ANALYTICS=1
export MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true
DEVICE="${SIM:-0D6313F3-910F-4A8F-9598-1F45E4D83DA7}"
maestro test --device "$DEVICE" "$ROOT/flows/23-invalid-token-prepare.yaml"
python3 "$ROOT/scripts/invalidate-token.py"
maestro test --device "$DEVICE" "$ROOT/flows/23-invalid-token-logout.yaml"
