#!/bin/bash
# Invalid-token logout on the emulator custom client. Expo Go is not debuggable.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="$HOME/.maestro/bin:$HOME/Library/Android/sdk/platform-tools:$PATH"
export MAESTRO_CLI_NO_ANALYTICS=1
export MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true
adb reverse tcp:8081 tcp:8081 >/dev/null
adb reverse tcp:3000 tcp:3000 >/dev/null
maestro test "$ROOT/custom-client/23-invalid-token-prepare.yaml"
python3 "$ROOT/scripts/invalidate-custom-client-token.py"
maestro test "$ROOT/custom-client/23-invalid-token-logout.yaml"
