#!/usr/bin/env bash
# Runpod upravljanje (REST API v2, https://api.runpod.io/v2 – v1 je ukinut). PODRAZUMEVANO NIŠTA NE KREIRA.
#
#   runpod.sh plan  [--gpu ID]        prikaži tačan zahtev (bez API poziva, bez ključeva)
#   runpod.sh prices                  cene i dostupnost GPU-ova iz kataloga (/v2/catalog/gpus)
#   runpod.sh balance                 stanje računa i režim naplate (/v2/billing/balance)
#   runpod.sh up --confirm [--gpu ID] kreira pod                                        [NAPLATIVO]
#   runpod.sh status                  stanje aktivnog poda i budžeta
#   runpod.sh down                    BRIŠE pod (terminate; stop i dalje naplaćuje disk)
#   runpod.sh audit                   svi podovi i network volume-i na nalogu (posle eksperimenta: prazno)
#
# Ključevi (nikad u repozitorijumu, promptu, logu ni argumentima komandi):
#   RUNPOD_API_KEY_FILE  (podrazumevano ~/.config/roj/runpod.key, dozvole 600)
#   vLLM ključ se generiše nasumično za svaki pod: ~/.config/roj/pods/<pod>.vllm.key (600)
# Nezavisno gašenje: entrypoint poda (scripts/gpu/pod-entrypoint.sh) briše pod sam, bez obzira na
# ovu mašinu: posle ROJ_IDLE_SECONDS neaktivnosti, ROJ_MAX_SECONDS trajanja ili pada vLLM-a.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
API="${ROJ_RUNPOD_API:-https://api.runpod.io/v2}"
CFG="${ROJ_CONFIG_DIR:-$HOME/.config/roj}"; KEYFILE="${RUNPOD_API_KEY_FILE:-$CFG/runpod.key}"
STATE="$ROOT/metrics/gpu-state.json"; BUDGET="$ROOT/metrics/budget.json"
MODEL="${ROJ_MODEL_REPO:-Nanbeige/Nanbeige4.3-33B-INT8}"
MODEL_REV="${ROJ_MODEL_REVISION:-879049b69c5f64384f3067095924b63e9125e84f}"   # proveren commit (HF, 31.10.2026)
IMAGE="${ROJ_VLLM_IMAGE:-vllm/vllm-openai:v0.32.0}"
CLOUD="${ROJ_CLOUD_TYPE:-SECURE}"
GPU="${ROJ_GPU_TYPE:-NVIDIA A100 80GB PCIe}"
args=("$@"); for i in "${!args[@]}"; do [[ "${args[$i]}" == --gpu ]] && GPU="${args[$((i+1))]}"; done

# vLLM parametri po klasi GPU-a (VRAM proračun: docs/INFRA_OPTIONS.md §2)
vllm_args() {
  case "$GPU" in
    *80GB*|*H100*) echo "--revision $MODEL_REV --max-model-len 65536 --gpu-memory-utilization 0.92 --enable-auto-tool-choice --tool-call-parser qwen3_coder --reasoning-parser qwen3" ;;
    *L40S*|*"6000 Ada"*) echo "--revision $MODEL_REV --max-model-len 49152 --kv-cache-dtype fp8 --gpu-memory-utilization 0.94 --enable-auto-tool-choice --tool-call-parser qwen3_coder --reasoning-parser qwen3" ;;
    *) echo "GPU $GPU nema proveren profil" >&2; return 1 ;;
  esac; }

need_key() {
  [[ -r "$KEYFILE" ]] || { echo "Nema ključa: $KEYFILE (napravite ga sa dozvolom 600; ključ ne lepiti u čet)" >&2; exit 2; }
  local perm; perm="$(stat -c %a "$KEYFILE" 2>/dev/null || stat -f %Lp "$KEYFILE")"
  [[ "$perm" == 600 || "$perm" == 400 ]] || { echo "Dozvole za $KEYFILE moraju biti 600 (sada $perm)" >&2; exit 2; }
  HDR="$(mktemp)"; chmod 600 "$HDR"; trap 'rm -f "$HDR"' EXIT
  printf 'Authorization: Bearer %s\n' "$(tr -d '\r\n' < "$KEYFILE")" > "$HDR"; }
call() { curl -fsS --max-time 60 -H @"$HDR" -H "Content-Type: application/json" "$@"; }

body() { # $1 = vLLM ključ (ili placeholder za plan)
  local script; script="$(cat "$ROOT/scripts/gpu/pod-entrypoint.sh")"
  jq -n --arg name "roj-nanbeige-$(date +%s)" --arg image "$IMAGE" --arg gpu "$GPU" --arg cloud "$CLOUD" \
    --arg model "$MODEL" --arg key "$1" --arg vargs "$(vllm_args)" --arg script "$script" \
    --arg max "$(( $(jq .maxPodRuntimeHours "$BUDGET") * 3600 ))" --arg idle "$(( $(jq .idleShutdownMinutes "$BUDGET") * 60 ))" '{
    name: $name, image: $image,
    # vLLM v0.32.0 image je CUDA 13.0 (NVIDIA_REQUIRE_CUDA) -> host mora prijaviti CUDA >= 13.0
    gpu: { id: $gpu, count: 1, minCudaVersion: "13.0", minRamPerGpu: 48 },
    cloud: $cloud, disk: 80, ports: ["8000/http"],
    entrypoint: ["bash", "-c"], cmd: [$script],
    env: { VLLM_API_KEY: $key, ROJ_MODEL: $model, ROJ_SERVED_NAME: "nanbeige4.3-33b", ROJ_VLLM_ARGS: $vargs,
           ROJ_MAX_SECONDS: $max, ROJ_IDLE_SECONDS: $idle, ROJ_BOOT_GRACE_SECONDS: "2700" } }'; }

case "${1:-}" in
  plan)
    echo "Pod koji bi bio kreiran (bez mounts = bez trajnog diska; entrypoint = pod-entrypoint.sh):" >&2
    if [[ " $* " == *" --raw "* ]]; then body "plan-placeholder-key"   # za validaciju šemom
    else body "<nasumičan ključ po podu>" | jq '.cmd = ["<scripts/gpu/pod-entrypoint.sh, \(.cmd[0]|length) bajtova>"]'; fi ;;
  prices)
    need_key; call "$API/catalog/gpus?include=AVAILABILITY&product=POD" \
      | jq -r '.gpus[] | select(.id|test("A100|L40S")) | "\(.id)\t\(.memory) GB\tsecure \(.price.secure // "-") USD/h\tcommunity \(.price.community // "-") USD/h\tdostupnost \(.availability // "?")\tCUDA \((.cudaVersions // []) | join(","))"' ;;
  balance) need_key; call "$API/billing/balance" | jq '{balanceAmount, billingMode}' ;;
  up)
    [[ " $* " == *" --confirm "* ]] || { echo "Odbijeno: 'up' zahteva --confirm (naplativo). Prvo: runpod.sh plan" >&2; exit 2; }
    need_key
    [[ -f "$STATE" ]] && jq -e '.podId' "$STATE" >/dev/null && { echo "Pod već postoji (runpod.sh status)" >&2; exit 2; }
    jq -e --arg g "$GPU" '.allowedGpuTypes | index($g)' "$BUDGET" >/dev/null || { echo "GPU '$GPU' nije dozvoljen u metrics/budget.json" >&2; exit 2; }
    node "$ROOT/scripts/budget.mjs" check
    balj="$(call "$API/billing/balance")"; bal="$(jq -r .balanceAmount <<<"$balj")"; mode="$(jq -r .billingMode <<<"$balj")"
    [[ "$mode" == PREPAID ]] || { echo "Nalog nije PREPAID ($mode): limit stanja ne bi zaustavio pod. Odbijeno." >&2; exit 2; }
    node -e "process.exit(Number('$bal') >= $(jq .minBalanceUSD "$BUDGET") ? 0 : 1)" || { echo "Stanje računa $bal USD je premalo" >&2; exit 2; }
    mkdir -p "$CFG/pods"; chmod 700 "$CFG" "$CFG/pods"
    vkey="$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')"
    resp="$(body "$vkey" | call -X POST "$API/pods" -d @-)"
    id="$(jq -r '.id' <<<"$resp")"; price="$(jq -r '.cost // empty' <<<"$resp")"   # cost = satna cena (USD/h)
    umask 077; printf '%s' "$vkey" > "$CFG/pods/$id.vllm.key"; unset vkey
    jq -n --arg id "$id" --arg at "$(date -u +%FT%TZ)" --arg gpu "$GPU" --argjson p "${price:-0}" \
      '{podId:$id, gpu:$gpu, startedAt:$at, usdPerHour:$p, endpoint:("https://"+$id+"-8000.proxy.runpod.net/v1")}' > "$STATE"
    echo "Pod $id kreiran ($GPU, ${price:-?} USD/h). Endpoint: $(jq -r .endpoint "$STATE")"
    echo "Ključ za gateway: $CFG/pods/$id.vllm.key  (ROJ_LLM_KEY_FILE)"
    echo "Pod se sam briše posle $(jq .idleShutdownMinutes "$BUDGET") min neaktivnosti ili $(jq .maxPodRuntimeHours "$BUDGET") h." ;;
  status)
    node "$ROOT/scripts/budget.mjs" status
    if [[ -f "$STATE" ]]; then jq . "$STATE"; need_key; call "$API/pods/$(jq -r .podId "$STATE")" | jq '{id, status, costPerHourUSD: .cost, cudaVersion, createdAt, startedAt}' || echo "(pod više ne postoji – verovatno se sam obrisao; pokrenite: runpod.sh down)"
    else echo "Nema aktivnog poda."; fi ;;
  down)
    need_key; [[ -f "$STATE" ]] || { echo "Nema aktivnog poda u $STATE. Provera naloga: runpod.sh audit"; exit 0; }
    id="$(jq -r .podId "$STATE")"; started="$(jq -r .startedAt "$STATE")"; p="$(jq -r .usdPerHour "$STATE")"
    call -X DELETE "$API/pods/$id" >/dev/null 2>&1 || echo "(pod $id je već obrisan)"
    hours="$(node -e "console.log(((Date.now()-Date.parse('$started'))/3.6e6).toFixed(3))")"
    cost="$(node -e "console.log((${hours}*${p}).toFixed(3))")"
    printf '%s\n' "{\"ts\":\"$(date -u +%FT%TZ)\",\"kind\":\"gpu\",\"version\":\"${ROJ_VERSION:-B}\",\"podId\":\"$id\",\"hours\":$hours,\"costUSD\":$cost,\"note\":\"procena; tačno: runpod.sh balance\"}" >> "$ROOT/metrics/events.jsonl"
    rm -f "$STATE" "$CFG/pods/$id.vllm.key"; echo "Pod $id obrisan. Trajanje ~${hours} h, ~${cost} USD." ;;
  audit)
    need_key
    echo "Podovi:"; call "$API/pods" | jq -r '.pods[] | "\(.id)  \(.name)  \(.status)  \(.cost) USD/h"'
    echo "Network volume-i:"; call "$API/network-volumes" | jq -r '.networkVolumes[] | "\(.id)  \(.name)  \(.size // .sizeGb // "?") GB"'
    echo "Stanje:"; call "$API/billing/balance" | jq -c '{balanceAmount, billingMode}'
    echo "(liste su prve strane; ako pagination pokazuje još stranica, proveriti u konzoli)"
    echo "Posle eksperimenta liste moraju biti prazne." ;;
  *) sed -n '2,16p' "$0"; exit 2 ;;
esac
