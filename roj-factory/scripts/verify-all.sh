#!/usr/bin/env bash
# Sve provere spremnosti bez GPU-a i bez troškova. Izlaz: tabela + runs/verify-<vreme>.log
#   bash scripts/verify-all.sh            (Docker obavezan; stvarni OpenCode test samo ako image postoji)
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"; LOG="runs/verify-$(date -u +%Y%m%dT%H%M%SZ).log"; mkdir -p runs
SITE=sites/_qa-selftest
if [[ ! -d $SITE ]]; then bash scripts/new-site.sh dental-demo _qa-selftest >/dev/null 2>&1; fi
cp -r qa/selftest/src/. $SITE/src/; cp qa/selftest/public/_headers $SITE/public/
declare -a R
run() { local name="$1"; shift; local t0=$SECONDS out; out="$("$@" 2>&1)"; local rc=$?
  { echo "===== $name (rc=$rc)"; echo "$out"; } >> "$LOG"
  local pass fail; pass=$(grep -c '^PASS' <<<"$out"); fail=$(grep -c '^FAIL' <<<"$out")
  R+=("$(printf '%-44s %s  %s  (%ss)' "$name" "$([[ $rc == 0 ]] && echo OK || echo GREŠKA)" "$([[ $((pass+fail)) -gt 0 ]] && echo "$pass/$((pass+fail))")" $((SECONDS-t0)))"); }
stub() { STUB_MODE=$1 scripts/roj-exec specs/dental-demo/tasks/_example.md --site $SITE --executor stub; }
run "QA kapije (referentni sajt, 7 kapija)"        bash scripts/qa.sh $SITE
run "Izolacija agenta (neprijateljski agent)"      bash sandbox/isolation-test.sh
run "Zamena modela preko gateway-a"                bash sandbox/test/model-swap-test.sh
run "Samogašenje GPU poda (simulacija)"            bash scripts/gpu/test-pod-watchdog.sh
run "runpod.sh protiv lažnog API v2"               bash scripts/gpu/test-runpod-cli.sh
run "roj-exec: ispravan zadatak"                   stub good
run "roj-exec: pokvaren build -> 3 pokušaja" bash -c "! STUB_MODE=bad scripts/roj-exec specs/dental-demo/tasks/_example.md --site $SITE --executor stub"
run "roj-exec: zabranjen fajl -> patch odbijen" bash -c "! STUB_MODE=escape scripts/roj-exec specs/dental-demo/tasks/_example.md --site $SITE --executor stub"
if docker image inspect roj-agent:opencode-2.4.3 >/dev/null 2>&1; then
  run "Stvarni OpenCode 2.4.3: tool calling + dozvole" bash sandbox/test/opencode/run-real-opencode-test.sh $SITE
else R+=("Stvarni OpenCode 2.4.3                       PRESKOČENO (nema image-a; build-agent-image.sh --confirm-install)"); fi
printf '%s\n' "${R[@]}"; echo "Detalji: $LOG"
! printf '%s\n' "${R[@]}" | grep -q GREŠKA
