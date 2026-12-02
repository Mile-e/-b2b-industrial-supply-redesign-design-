#!/usr/bin/env bash
# RunPod upravljanje za Nanbeige eksperiment. PODRAZUMEVANO NIŠTA NE KREIRA.
#
#   runpod.sh plan                 – prikaži šta bi bilo kreirano (bez API poziva)
#   runpod.sh up --confirm         – kreira pod (L40S, bez volume-a)  [NAPLATIVO]
#   runpod.sh status               – stanje aktivnog poda i budžeta
#   runpod.sh down                 – TERMINIRA pod (ne stop: stop i dalje naplaćuje disk)
#   runpod.sh audit                – lista SVIH podova i network volume-a na nalogu
#                                    (provera da posle eksperimenta ništa ne naplaćuje)
#
# Zahteva: RUNPOD_API_KEY i VLLM_API_KEY u okruženju (nikad u repozitorijumu).
# NAPOMENA: polja REST API-ja proveriti u docs.runpod.io pre prve upotrebe (faza 1c).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
API="https://rest.runpod.io/v1"
STATE="$ROOT/metrics/gpu-state.json"
BUDGET="$ROOT/metrics/budget.json"
MODEL="${ROJ_MODEL_REPO:-Nanbeige/Nanbeige4.3-33B-INT8}"   # rezervno: primitive-ai/Nanbeige4.3-33B-FP8
IMAGE="${ROJ_VLLM_IMAGE:-vllm/vllm-openai:v0.32.0}"
GPU="${ROJ_GPU_TYPE:-NVIDIA L40S}"
CLOUD="${ROJ_CLOUD_TYPE:-SECURE}"
PRICE="${ROJ_GPU_USD_PER_HOUR:-$(jq -r '.gpu["runpod-l40s-secure"]' "$ROOT/metrics/prices.json")}"

auth() { : "${RUNPOD_API_KEY:?RUNPOD_API_KEY nije postavljen}"; }
call() { curl -fsS -H "Authorization: Bearer $RUNPOD_API_KEY" -H "Content-Type: application/json" "$@"; }

body() {
  jq -n --arg name "roj-nanbeige-$(date +%s)" --arg image "$IMAGE" --arg gpu "$GPU" --arg cloud "$CLOUD" \
        --arg model "$MODEL" --arg key "${VLLM_API_KEY:-<VLLM_API_KEY>}" --argjson vol "$(jq .volumeInGb "$BUDGET")" '{
    name: $name, imageName: $image, gpuTypeIds: [$gpu], gpuCount: 1, cloudType: $cloud,
    containerDiskInGb: 60, volumeInGb: $vol, ports: ["8000/http"],
    env: { VLLM_API_KEY: $key, HF_HUB_ENABLE_HF_TRANSFER: "1" },
    dockerStartCmd: ["--model", $model, "--served-model-name", "nanbeige4.3-33b",
      "--max-model-len", "65536", "--gpu-memory-utilization", "0.92",
      "--enable-auto-tool-choice", "--tool-call-parser", "qwen3_coder", "--reasoning-parser", "qwen3"]
  }'
}

case "${1:-}" in
  plan)
    echo "Pod koji bi bio kreiran (cena ~${PRICE} USD/h, max $(jq .maxPodRuntimeHours "$BUDGET") h):"
    body | jq 'del(.env.VLLM_API_KEY)' ;;
  up)
    [[ "${2:-}" == "--confirm" ]] || { echo "Odbijeno: 'up' zahteva --confirm (naplativo). Prvo: runpod.sh plan" >&2; exit 2; }
    auth; : "${VLLM_API_KEY:?VLLM_API_KEY nije postavljen}"
    [[ -f "$STATE" ]] && jq -e '.podId' "$STATE" >/dev/null && { echo "Pod već postoji (vidi status)" >&2; exit 2; }
    node "$ROOT/scripts/budget.mjs" check
    jq -e --arg g "$GPU" '.allowedGpuTypes | index($g)' "$BUDGET" >/dev/null || { echo "GPU $GPU nije dozvoljen budžetom" >&2; exit 2; }
    resp="$(body | call -X POST "$API/pods" -d @-)"
    id="$(jq -r '.id' <<<"$resp")"
    jq -n --arg id "$id" --arg at "$(date -u +%FT%TZ)" --argjson p "$PRICE" \
      '{podId:$id, startedAt:$at, usdPerHour:$p, endpoint:("https://"+$id+"-8000.proxy.runpod.net/v1")}' > "$STATE"
    echo "Pod $id kreiran. Endpoint: $(jq -r .endpoint "$STATE")  (model se učitava nekoliko minuta)"
    echo "Pokreni čuvara: scripts/gpu/watchdog.sh &" ;;
  status)
    node "$ROOT/scripts/budget.mjs" status
    if [[ -f "$STATE" ]]; then cat "$STATE"; auth; call "$API/pods/$(jq -r .podId "$STATE")" | jq '{id,desiredStatus,costPerHr}' || true
    else echo "Nema aktivnog poda."; fi ;;
  down)
    auth; [[ -f "$STATE" ]] || { echo "Nema aktivnog poda u $STATE. Za proveru naloga: runpod.sh audit"; exit 0; }
    id="$(jq -r .podId "$STATE")"; started="$(jq -r .startedAt "$STATE")"; p="$(jq -r .usdPerHour "$STATE")"
    call -X DELETE "$API/pods/$id" >/dev/null
    hours="$(node -e "console.log(((Date.now()-Date.parse('$started'))/3.6e6).toFixed(3))")"
    cost="$(node -e "console.log((${hours}*${p}).toFixed(3))")"
    printf '%s\n' "{\"ts\":\"$(date -u +%FT%TZ)\",\"kind\":\"gpu\",\"version\":\"${ROJ_VERSION:-B}\",\"podId\":\"$id\",\"hours\":$hours,\"costUSD\":$cost}" >> "$ROOT/metrics/events.jsonl"
    rm -f "$STATE"; echo "Pod $id terminiran. Trajanje ${hours} h, ~${cost} USD." ;;
  audit)
    auth
    echo "Podovi:"; call "$API/pods" | jq -r '.[] | "\(.id)  \(.name)  \(.desiredStatus)  \(.costPerHr) USD/h  volume=\(.volumeInGb)GB"'
    echo "Network volume-i:"; call "$API/networkvolumes" | jq -r '.[] | "\(.id)  \(.name)  \(.size)GB"' || true
    echo "Ako lista nije prazna, a eksperiment je završen: runpod.sh down / obriši volume u konzoli." ;;
  *) sed -n '2,13p' "$0"; exit 2 ;;
esac
