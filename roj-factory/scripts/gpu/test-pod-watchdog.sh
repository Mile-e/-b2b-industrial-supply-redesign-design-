#!/usr/bin/env bash
# Lokalni test nezavisnog gašenja (bez RunPod-a i bez troškova): pokreće pod-entrypoint.sh sa lažnim
# vLLM-om i lažnim RunPod API-jem i proverava da pod briše sam sebe u 4 scenarija.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; SIM="$ROOT/sandbox/test/podsim"; T="$(mktemp -d)"
python3 -I "$SIM/mock_runpod_api.py" > "$T/api.log" 2>&1 & API=$!; trap 'kill $API $(jobs -p) 2>/dev/null; pkill -f "$SIM/vllm" 2>/dev/null; rm -rf "$T"' EXIT; sleep 1
fail=0
run() { local name="$1" expect="$2"; shift 2; rm -f "$T/tokens"
  env "$@" PATH="$SIM:$PATH" FAKE_TOKENS_FILE="$T/tokens" ROJ_RUNPOD_API=http://127.0.0.1:8099 RUNPOD_POD_ID=testpod \
    RUNPOD_API_KEY=pod-scoped-test ROJ_MODEL=x ROJ_SERVED_NAME=x ROJ_VLLM_ARGS="" ROJ_CHECK_INTERVAL=1 \
    timeout 40 bash "$ROOT/scripts/gpu/pod-entrypoint.sh" > "$T/$name.log" 2>&1
  pkill -f "$SIM/vllm" 2>/dev/null; sleep 0.5
  if grep -q "SELF-DESTRUCT: $expect" "$T/$name.log" && grep -qE "${OK_RE:-delete status 204}" "$T/$name.log"; then echo "PASS  $name"; else echo "FAIL  $name"; fail=1; cat "$T/$name.log"; fi; }
run "neaktivan od starta"        "neaktivan"            ROJ_BOOT_GRACE_SECONDS=4 ROJ_IDLE_SECONDS=3 ROJ_MAX_SECONDS=100
( for i in $(seq 1 8); do echo "$i" > "$T/tokens"; sleep 1; done ) &
run "radi, pa neaktivan"         "neaktivan"            ROJ_BOOT_GRACE_SECONDS=2 ROJ_IDLE_SECONDS=4 ROJ_MAX_SECONDS=100
( for i in $(seq 1 30); do echo "$i" > "$T/tokens"; sleep 1; done ) &
run "maksimalno trajanje"        "maksimalno trajanje"  ROJ_BOOT_GRACE_SECONDS=2 ROJ_IDLE_SECONDS=4 ROJ_MAX_SECONDS=6
run "vLLM pao"                   "vLLM se ugasio"       ROJ_BOOT_GRACE_SECONDS=100 ROJ_IDLE_SECONDS=100 ROJ_MAX_SECONDS=100 FAKE_CRASH_AFTER=3
# Scenario 5: Runpod ne dozvoljava pod-ključu brisanje (403) -> mora pasti na STOP
kill $API 2>/dev/null; sleep 0.5
MOCK_DELETE_STATUS=403 python3 -I "$SIM/mock_runpod_api.py" >> "$T/api.log" 2>&1 & API=$!; sleep 1
OK_RE="stop status 200" run "brisanje zabranjeno -> stop" "neaktivan" ROJ_BOOT_GRACE_SECONDS=3 ROJ_IDLE_SECONDS=2 ROJ_MAX_SECONDS=100
echo "--- lažni Runpod API je primio:"; cat "$T/api.log"
exit $fail
