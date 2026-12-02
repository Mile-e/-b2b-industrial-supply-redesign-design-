#!/usr/bin/env bash
# Čuvar troškova: terminira pod ako je (a) neaktivan duže od idleShutdownMinutes,
# (b) radi duže od maxPodRuntimeHours ili (c) budžet je dostignut.
# Neaktivnost se meri preko vLLM brojača obrađenih tokena (/metrics).
# Pokreće se na kontrolnoj mašini: scripts/gpu/watchdog.sh &
# Rezervna zaštita ako kontrolna mašina padne: prepaid kredit bez automatske dopune
# (RunPod zaustavlja podove kada stanje padne na 0 USD).
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; STATE="$ROOT/metrics/gpu-state.json"
IDLE_MIN="$(jq .idleShutdownMinutes "$ROOT/metrics/budget.json")"
last_tokens=-1; last_active=$(date +%s)
while [[ -f "$STATE" ]]; do
  ep="$(jq -r .endpoint "$STATE")"; base="${ep%/v1}"
  tokens="$(curl -fsS --max-time 10 "$base/metrics" 2>/dev/null | awk '/^vllm:(prompt|generation)_tokens_total/ {s+=$2} END {print int(s)}')"
  [[ -n "$tokens" && "$tokens" != "$last_tokens" ]] && { last_tokens="$tokens"; last_active=$(date +%s); }
  idle=$(( ($(date +%s) - last_active) / 60 ))
  if ! node "$ROOT/scripts/budget.mjs" check >/dev/null 2>&1; then echo "watchdog: budžet/trajanje – gasim"; "$ROOT/scripts/gpu/runpod.sh" down; break; fi
  if (( idle >= IDLE_MIN )); then echo "watchdog: neaktivan ${idle} min – gasim"; "$ROOT/scripts/gpu/runpod.sh" down; break; fi
  sleep 60
done
