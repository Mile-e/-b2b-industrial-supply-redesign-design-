#!/usr/bin/env bash
# Gradi roj-agent image sa fiksnom verzijom OpenCode-a. Instalacija softvera -> zahteva --confirm-install.
set -euo pipefail
[[ "${1:-}" == "--confirm-install" ]] || { echo "Odbijeno: instalacija OpenCode-a zahteva odobrenje (--confirm-install)." >&2; exit 2; }
V="${OPENCODE_VERSION:-2.4.3}"
docker build --build-arg OPENCODE_VERSION="$V" -t "roj-agent:opencode-$V" -f "$(dirname "$0")/Dockerfile.agent" "$(dirname "$0")"
echo "Gotovo: roj-agent:opencode-$V   (ROJ_AGENT_IMAGE=roj-agent:opencode-$V)"
