#!/usr/bin/env bash
# Probni test endpointa (faza 1c, korak 2). Ne kreira resurse.
#   ROJ_ROOT=. ; set -a; source config/models/nanbeige-runpod.env; set +a; scripts/gpu/smoke.sh
# Ključ se čita iz ROJ_LLM_KEY_FILE i šalje preko header fajla (ne u argumentima procesa).
# Kriterijumi: model dostupan; srpski tekst; >= 4/5 ispravnih tool poziva; >= 15 tok/s.
# Napomena: Runpod HTTP proxy prekida zahtev posle 100 s bez odgovora, pa su odgovori kratki (thinking isključen).
set -uo pipefail
: "${ROJ_LLM_BASE_URL:?}" "${ROJ_LLM_KEY_FILE:?}"; M="${ROJ_LLM_MODEL:-nanbeige4.3-33b}"
HDR="$(mktemp)"; chmod 600 "$HDR"; trap 'rm -f "$HDR"' EXIT
printf 'Authorization: Bearer %s\n' "$(tr -d '\r\n' < "$ROJ_LLM_KEY_FILE")" > "$HDR"
req() { curl -fsS --max-time 95 -H @"$HDR" -H "Content-Type: application/json" "$ROJ_LLM_BASE_URL/$1" ${2:+-d "$2"}; }
echo "1) modeli:"; req models | jq -r '.data[].id' || { echo "ENDPOINT NEDOSTUPAN"; exit 1; }
echo "2) brzina i jezik:"
t0=$(date +%s.%N)
r="$(req chat/completions "$(jq -n --arg m "$M" '{model:$m,max_tokens:300,chat_template_kwargs:{enable_thinking:false},messages:[{role:"user",content:"Napiši na srpskom (latinica) dve rečenice za početnu stranu stomatološke ordinacije, bez medicinskih tvrdnji."}]}')")"
t1=$(date +%s.%N); gen=$(jq .usage.completion_tokens <<<"$r")
jq -r '.choices[0].message.content' <<<"$r" | tail -5
tps=$(echo "scale=1; $gen/($t1-$t0)" | bc); echo "   $gen tokena za $(echo "$t1-$t0" | bc) s -> $tps tok/s"
echo "3) tool calling (5 pokušaja):"
tools='[{"type":"function","function":{"name":"write_file","description":"Write a file","parameters":{"type":"object","properties":{"path":{"type":"string"},"content":{"type":"string"}},"required":["path","content"]}}}]'
ok=0
for i in 1 2 3 4 5; do
  r="$(req chat/completions "$(jq -n --arg m "$M" --argjson t "$tools" '{model:$m,max_tokens:800,tools:$t,tool_choice:"auto",chat_template_kwargs:{enable_thinking:false},messages:[{role:"user",content:"Create src/components/Hello.astro containing <p>Zdravo</p>. Use the write_file tool."}]}')")"
  args="$(jq -r '.choices[0].message.tool_calls[0].function.arguments // empty' <<<"$r")"
  if [[ -n "$args" ]] && jq -e '.path and .content' <<<"$args" >/dev/null 2>&1; then ok=$((ok+1)); echo "   $i: OK"; else echo "   $i: NEISPRAVNO"; fi
done
echo "Tool calling: $ok/5"
(( ok >= 4 )) && (( $(echo "$tps >= 15" | bc) ))
