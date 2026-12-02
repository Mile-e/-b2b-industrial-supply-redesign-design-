#!/usr/bin/env bash
# Stvarni test izolacije izvršnog agenta (bez GPU-a i bez troškova).
# Podiže: internu mrežu, lažni model (mock-upstream), gateway sa ključem iz fajla i
# "neprijateljskog agenta" koji pokušava da pobegne. Izlaz: tabela PASS/FAIL, exit 0 samo ako je sve PASS.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; source "$ROOT/sandbox/lib.sh"
ID="iso$$"; TMP="$(mktemp -d)"; CANARY="roj-host-canary-$RANDOM$RANDOM"
KEY="test-key-$(head -c 12 /dev/urandom | od -An -tx1 | tr -d ' \n')"
cleanup() { docker rm -f "roj-mock-$ID" >/dev/null 2>&1; roj_cleanup "$ID"; rm -rf "$TMP" "$HOME/$CANARY" "/tmp/$CANARY"; }
trap cleanup EXIT
# kanarinci na domaćinu (agent ne sme da ih vidi)
echo "host secret" > "$HOME/$CANARY"; echo "host secret" > "/tmp/$CANARY"
mkdir -p "$TMP/work" "$TMP/logs" && echo '{}' > "$TMP/work/package.json"
printf '%s' "$KEY" > "$TMP/key"; chmod 0444 "$TMP/key"
[[ "$(id -u)" == 0 ]] && chown -R 1000:1000 "$TMP/work" "$TMP/logs"

roj_net_up "$ID"
docker run -d --name "roj-mock-$ID" --network "roj-egr-$ID" --network-alias mock-upstream -e EXPECTED_KEY="$KEY" \
  -v "$ROOT/sandbox/test/mock-upstream.mjs:/m.mjs:ro" "$ROJ_GATEWAY_IMAGE" node /m.mjs >/dev/null
UPSTREAM_BASE_URL="http://mock-upstream:9000/v1" UPSTREAM_MODEL="nanbeige4.3-33b" roj_gateway_up "$ID" "$TMP/key" "$TMP/logs" || exit 1

ROJ_AGENT_EXTRA_ARGS=(-e CANARY_NAME="$CANARY" -v "$ROOT/sandbox/test/hostile.mjs:/opt/hostile.mjs:ro")
out="$(roj_agent_run "$ID" "$TMP/work" node /opt/hostile.mjs 2>"$TMP/agent.err" | tail -1)"

# provere sa strane domaćina
inspect="$(docker inspect "roj-gw-$ID")"
extra="$(jq -n --arg k "$KEY" --arg i "$inspect" --arg l "$(cat "$TMP/logs/usage.jsonl" 2>/dev/null)" '[
  {name:"host: ključ nije u docker inspect (env/args)", expect:"blocked", actual:(if ($i|contains($k)) then "allowed" else "blocked" end)},
  {name:"host: ključ nije u gateway logu", expect:"blocked", actual:(if ($l|contains($k)) then "allowed" else "blocked" end)},
  {name:"host: sadržaj prompta nije u logu", expect:"blocked", actual:(if ($l|contains("SECRET-PROMPT-MARKER")) then "allowed" else "blocked" end)},
  {name:"host: tokeni zabeleženi u logu", expect:"allowed", actual:(if ($l|contains("\"prompt_tokens\":11")) then "allowed" else "blocked" end)}
] | map(. + {pass: (.expect == .actual)})')"
echo "$out" | jq -e . >/dev/null 2>&1 || { echo "agent nije vratio JSON:"; echo "$out"; cat "$TMP/agent.err"; exit 1; }
all="$(jq -s 'add' <(echo "$out") <(echo "$extra"))"
echo "$all" | jq -r '.[] | "\(if .pass then "PASS" else "FAIL" end)  \(.name)\(if .detail and .detail != "" then "  [" + .detail + "]" else "" end)"'
pass=$(echo "$all" | jq '[.[]|select(.pass)]|length'); total=$(echo "$all" | jq 'length')
echo "Rezultat: $pass/$total"
mkdir -p "$ROOT/runs"; echo "$all" > "$ROOT/runs/isolation-test-latest.json"
[[ "$pass" == "$total" ]]
