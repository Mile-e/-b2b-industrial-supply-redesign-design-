#!/usr/bin/env bash
# Test runpod.sh protiv lažnog Runpod REST API v2 (oblici odgovora prema zvaničnoj OpenAPI šemi).
# Bez troškova i bez pravog naloga. Proverava: --confirm, PREPAID, ceo tok up/status/down/audit,
# brisanje vLLM ključa, i da se API ključ ne pojavljuje u argumentima procesa ni u izlazu.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; cd "$ROOT"
T="$(mktemp -d)"; KEY="rpa_TEST$RANDOM$RANDOM"; ( umask 077; printf '%s' "$KEY" > "$T/runpod.key" )
export ROJ_CONFIG_DIR="$T/cfg" RUNPOD_API_KEY_FILE="$T/runpod.key" ROJ_RUNPOD_API=http://127.0.0.1:8098/v2
[[ -e metrics/gpu-state.json ]] && { echo "metrics/gpu-state.json postoji (aktivan pod?) – test odbijen" >&2; exit 2; }
cp metrics/events.jsonl "$T/events.bak" 2>/dev/null || true
fail=0; ok() { echo "PASS  $1"; }; bad() { echo "FAIL  $1"; fail=1; }
start_mock() { MOCK_KEY="$KEY" MOCK_OUT="$T" MOCK_BILLING_MODE="$1" python3 -I sandbox/test/podsim/mock_runpod_rest.py & MOCK=$!; sleep 1; }
( while sleep 0.2; do ps -eo args | grep -F "$KEY" | grep -v -e grep -e 'MOCK_KEY'; done ) > "$T/ps.txt" 2>/dev/null & WATCH=$!
trap 'kill $WATCH $MOCK 2>/dev/null; rm -f metrics/gpu-state.json; [[ -f "$T/events.bak" ]] && cp "$T/events.bak" metrics/events.jsonl || rm -f metrics/events.jsonl; rm -rf "$T"' EXIT

start_mock POSTPAID
bash scripts/gpu/runpod.sh up --confirm --gpu "NVIDIA L40S" > "$T/o1" 2>&1 && bad "postpaid nalog odbijen" || { grep -q PREPAID "$T/o1" && ok "postpaid nalog odbijen" || bad "postpaid nalog odbijen"; }
kill $MOCK; sleep 0.5; start_mock PREPAID
bash scripts/gpu/runpod.sh up --gpu "NVIDIA L40S" > "$T/o2" 2>&1 && bad "up bez --confirm odbijen" || ok "up bez --confirm odbijen"
bash scripts/gpu/runpod.sh up --confirm --gpu "NVIDIA L40S" > "$T/o3" 2>&1 && [[ -s "$T/cfg/pods/mockpod1.vllm.key" ]] && ok "up --confirm: pod kreiran, vLLM ključ u fajlu 600" || bad "up --confirm"
[[ "$(stat -c %a "$T/cfg/pods/mockpod1.vllm.key" 2>/dev/null)" == 600 ]] && ok "dozvole vLLM ključa 600" || bad "dozvole vLLM ključa"
jq -e '.gpu.minCudaVersion == "13.0" and (.mounts == null) and .entrypoint == ["bash","-c"]' "$T/create-body.json" >/dev/null && ok "telo: CUDA >= 13.0, bez trajnog diska, čuvar kao entrypoint" || bad "telo zahteva"
bash scripts/gpu/runpod.sh status > "$T/o4" 2>&1 && grep -q PROVISIONING "$T/o4" && ok "status" || bad "status"
bash scripts/gpu/runpod.sh down > "$T/o5" 2>&1 && [[ ! -e "$T/cfg/pods/mockpod1.vllm.key" && ! -e metrics/gpu-state.json ]] && ok "down: pod obrisan, ključ i stanje uklonjeni" || bad "down"
bash scripts/gpu/runpod.sh audit > "$T/o6" 2>&1 && ! grep -q mockpod1 "$T/o6" && ok "audit: nema podova" || bad "audit"
sleep 0.5; [[ ! -s "$T/ps.txt" ]] && ok "API ključ nije u argumentima procesa" || bad "API ključ u argumentima procesa"
! cat "$T"/o? | grep -qF "$KEY" && ok "API ključ nije u izlazu" || bad "API ključ u izlazu"
cp "$T/create-body.json" "${ROJ_TEST_BODY_OUT:-/dev/null}" 2>/dev/null || true
exit $fail
