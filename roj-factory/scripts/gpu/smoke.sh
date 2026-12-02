#!/usr/bin/env bash
# Probni test endpointa (faza 1c, korak 2). Ne kreira resurse; troši samo vreme već aktivnog poda.
#   ROJ_LLM_BASE_URL=https://<pod>-8000.proxy.runpod.net/v1 ROJ_LLM_API_KEY=... scripts/gpu/smoke.sh
# Kriterijumi: model dostupan; odgovor na srpskom; >= 4/5 ispravnih tool poziva; >= 15 tok/s.
set -uo pipefail
: "${ROJ_LLM_BASE_URL:?}" "${ROJ_LLM_API_KEY:?}"
M="${ROJ_LLM_MODEL:-nanbeige4.3-33b}"
req() { curl -fsS --max-time 300 -H "Authorization: Bearer $ROJ_LLM_API_KEY" -H "Content-Type: application/json" "$ROJ_LLM_BASE_URL/$1" ${2:+-d "$2"}; }
echo "1) modeli:"; req models | jq -r '.data[].id' || { echo "ENDPOINT NEDOSTUPAN"; exit 1; }
echo "2) brzina i jezik:"
t0=$(date +%s.%N)
r="$(req chat/completions "$(jq -n --arg m "$M" '{model:$m,max_tokens:400,messages:[{role:"user",content:"Napiši na srpskom (latinica) dve rečenice za početnu stranu stomatološke ordinacije, bez medicinskih tvrdnji."}]}')")"
t1=$(date +%s.%N); gen=$(jq .usage.completion_tokens <<<"$r")
echo "$(jq -r '.choices[0].message.content' <<<"$r" | tail -5)"
echo "   generisano $gen tokena za $(echo "$t1-$t0" | bc) s -> $(echo "scale=1; $gen/($t1-$t0)" | bc) tok/s"
echo "3) tool calling (5 pokušaja):"
tools='[{"type":"function","function":{"name":"write_file","description":"Write a file","parameters":{"type":"object","properties":{"path":{"type":"string"},"content":{"type":"string"}},"required":["path","content"]}}}]'
ok=0
for i in 1 2 3 4 5; do
  r="$(req chat/completions "$(jq -n --arg m "$M" --argjson t "$tools" '{model:$m,max_tokens:1500,tools:$t,tool_choice:"auto",messages:[{role:"user",content:"Create src/components/Hello.astro containing <p>Zdravo</p>. Use the write_file tool."}]}')")"
  args="$(jq -r '.choices[0].message.tool_calls[0].function.arguments // empty' <<<"$r")"
  if [[ -n "$args" ]] && jq -e '.path and .content' <<<"$args" >/dev/null 2>&1; then ok=$((ok+1)); echo "   $i: OK"; else echo "   $i: NEISPRAVNO"; fi
done
echo "Tool calling: $ok/5"; (( ok >= 4 ))
