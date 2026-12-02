#!/usr/bin/env bash
# Izvršava se UNUTAR Runpod poda (entrypoint). Nezavisni "dead-man switch":
# pod BRIŠE (ili, ako ključ to ne sme, ZAUSTAVLJA) SAM SEBE preko REST API v2 sa pod-scoped
# $RUNPOD_API_KEY (docs.runpod.io/pods/manage-pods, /pods/templates/environment-variables) kada:
#   - istekne maksimalno trajanje (ROJ_MAX_SECONDS), ili
#   - nema obrađenih tokena ROJ_IDLE_SECONDS (lokalni proces/Claude sesija prestali da rade), ili
#   - vLLM se ugasi/padne.
# Ne zavisi od kontrolne mašine. Poslednja zaštita: prepaid kredit bez automatske dopune
# (RunPod terminira podove bez network volume-a kada stanje padne na 0 USD).
set -u
MAX="${ROJ_MAX_SECONDS:-10800}"; IDLE="${ROJ_IDLE_SECONDS:-1200}"; GRACE="${ROJ_BOOT_GRACE_SECONDS:-2700}"
START="$(date +%s)"; LAST="$START"; PREV=""
log() { echo "[roj-watchdog] $(date -u +%FT%TZ) $*"; }
selfdestruct() {
  log "SELF-DESTRUCT: $1"
  # Runpod docs: pod-scoped ključ "test that it's allowed to stop its own Pod" -> prvo DELETE (terminate),
  # a ako ga ključ ne sme, STOP (bez volume diska zaustavljen pod se ne naplaćuje: container disk "Not charged").
  for _ in 1 2 3 4 5; do
    python3 - <<'PY' && exit 0
import os, sys, json, urllib.request
api = os.environ.get("ROJ_RUNPOD_API", "https://api.runpod.io/v2") + "/pods/" + os.environ["RUNPOD_POD_ID"]
hdr = {"Authorization": "Bearer " + os.environ["RUNPOD_API_KEY"], "Content-Type": "application/json"}
for method, url, body, label in (("DELETE", api, None, "delete"), ("POST", api + "/action", b'{"action":"stop"}', "stop")):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data=body, method=method, headers=hdr), timeout=30) as r:
            print("[roj-watchdog]", label, "status", r.status, flush=True)
            if r.status < 300: sys.exit(0)
    except Exception as e:
        print("[roj-watchdog]", label, "failed", type(e).__name__, getattr(e, "code", ""), flush=True)
sys.exit(1)
PY
    sleep "${ROJ_RETRY_SECONDS:-30}"
  done
  log "API brisanje i zaustavljanje nisu uspeli; gasim vLLM. Naplata traje do ručnog brisanja ili stanja 0 USD."
  kill "$VPID" 2>/dev/null; sleep infinity
}
tokens() { python3 -c '
import re, urllib.request
t = urllib.request.urlopen("http://127.0.0.1:8000/metrics", timeout=5).read().decode()
print(int(sum(float(v) for v in re.findall(r"^vllm:(?:prompt|generation)_tokens(?:_total)?(?:\{[^}]*\})? ([0-9.e+]+)$", t, re.M))))' 2>/dev/null; }

log "start: max=${MAX}s idle=${IDLE}s grace=${GRACE}s model=${ROJ_MODEL}"
# shellcheck disable=SC2086
vllm serve "$ROJ_MODEL" --host 0.0.0.0 --port 8000 --served-model-name "$ROJ_SERVED_NAME" $ROJ_VLLM_ARGS &
VPID=$!
while sleep "${ROJ_CHECK_INTERVAL:-30}"; do
  NOW="$(date +%s)"
  (( NOW - START >= MAX )) && selfdestruct "maksimalno trajanje $((MAX/60)) min"
  kill -0 "$VPID" 2>/dev/null || selfdestruct "vLLM se ugasio"
  CUR="$(tokens)"
  if [[ -n "$CUR" && "$CUR" != "$PREV" ]]; then PREV="$CUR"; LAST="$NOW"; fi
  (( NOW - START >= GRACE && NOW - LAST >= IDLE )) && selfdestruct "neaktivan $(( (NOW-LAST)/60 )) min"
done
