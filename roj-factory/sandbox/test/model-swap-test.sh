#!/usr/bin/env bash
# Dokaz zamenljivosti modela: isti agent i ista konfiguracija, dva različita "provajdera"
# (dva profila gateway-a). Agent šalje identičan zahtev; gateway ga usmerava na različit model i ključ.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; source "$ROOT/sandbox/lib.sh"
T="$(mktemp -d)"; mkdir -p "$T/work" "$T/logs"; [[ "$(id -u)" == 0 ]] && chown -R 1000:1000 "$T"
fail=0
for prof in "provajder-A:model-alpha" "provajder-B:model-beta"; do
  name="${prof%%:*}"; model="${prof##*:}"; key="key-$name-$RANDOM"; ID="sw$$$RANDOM"
  printf '%s' "$key" > "$T/$name.key"; chmod 444 "$T/$name.key"
  roj_net_up "$ID"
  docker run -d --name "roj-mock-$ID" --network "roj-egr-$ID" --network-alias mock-upstream -e EXPECTED_KEY="$key" \
    -v "$ROOT/sandbox/test/mock-upstream.mjs:/m.mjs:ro" "$ROJ_GATEWAY_IMAGE" node /m.mjs >/dev/null
  UPSTREAM_BASE_URL="http://mock-upstream:9000/v1" UPSTREAM_MODEL="$model" roj_gateway_up "$ID" "$T/$name.key" "$T/logs" >/dev/null
  out="$(roj_agent_run "$ID" "$T/work" node -e 'fetch("http://gateway:8080/v1/chat/completions",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({model:"executor",messages:[{role:"user",content:"hi"}]})}).then(r=>r.json()).then(j=>console.log(j.choices[0].message.content))' 2>/dev/null | tail -1)"
  if [[ "$out" == "ok model=$model" ]]; then echo "PASS  $name: agent poslao 'executor' -> gateway -> $model (ispravan ključ)"; else echo "FAIL  $name: $out"; fail=1; fi
  docker rm -f "roj-mock-$ID" >/dev/null; roj_cleanup "$ID"
done
rm -rf "$T"; exit $fail
