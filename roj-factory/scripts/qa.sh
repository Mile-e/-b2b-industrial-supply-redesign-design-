#!/usr/bin/env bash
# Sve QA kapije za jedan sajt. Ne zavisi ni od jednog AI modela.
#   scripts/qa.sh sites/dental-demo-a [--quick]
#   --quick : bez Lighthouse-a i testa zamene konfiguracije (za brze iteracije)
# Rezultat: runs/qa/<sajt>-<vreme>/summary.json ; exit 0 samo ako sve kapije prođu.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
SITE="${1:?putanja sajta, npr. sites/dental-demo-a}"; SITE="${SITE%/}"; QUICK="${2:-}"
SITE_ABS="$(cd "$SITE" && pwd)"; NAME="$(basename "$SITE_ABS")"
SPEC="${QA_SPEC:-dental-demo}"
OUT="$ROOT/runs/qa/$NAME-$(date -u +%Y%m%dT%H%M%SZ)"; mkdir -p "$OUT"
declare -A GATE
run() { local name="$1"; shift; local t0=$SECONDS
  if "$@" >"$OUT/$name.log" 2>&1; then GATE[$name]="pass"; else GATE[$name]="FAIL"; fi
  echo "$(printf '%-14s' "$name") ${GATE[$name]}  ($((SECONDS-t0))s)"; }

echo "QA: $SITE_ABS -> $OUT"
run build        bash -c "cd '$SITE_ABS' && npm run build"
if [[ ${GATE[build]} == pass ]]; then
  run static     bash -c "node qa/static-check.mjs '$SITE_ABS' > '$OUT/static.json'"
  run html       npx html-validate "$SITE_ABS/dist/**/*.html"
  run e2e        env SITE_DIR="$SITE_ABS" QA_PORT=4321 QA_JSON="$OUT/e2e.json" npx playwright test --trace off
  run audit      bash -c "cd '$SITE_ABS' && npm audit --omit=dev --audit-level=high"
  if [[ "$QUICK" != "--quick" ]]; then
    run lighthouse bash -c "node qa/lighthouse.mjs '$SITE_ABS' 4399 > '$OUT/lighthouse.json'"
    # Zamena konfiguracije: isti kod, drugi klijent -> svi testovi moraju i dalje proći.
    ALT="$(mktemp -d)/$NAME-alt"
    mkdir -p "$ALT" && tar -C "$SITE_ABS" --exclude=./dist --exclude=./.astro -cf - . | tar -C "$ALT" -xf -
    cp "$ROOT/specs/$SPEC/fixtures/alt-client/"*.json "$ALT/content/"
    run config-swap bash -c "cd '$ALT' && npm run build && cd '$ROOT' && SITE_DIR='$ALT' QA_PORT=4331 QA_JSON='$OUT/config-swap.json' npx playwright test --trace off"
    rm -rf "$(dirname "$ALT")"
  fi
fi
node -e '
  const g = JSON.parse(process.argv[1]); const ok = Object.values(g).every(v => v === "pass");
  require("fs").writeFileSync(process.argv[2], JSON.stringify({ site: process.argv[3], at: new Date().toISOString(), ok, gates: g }, null, 2));
  console.log(ok ? "SVE KAPIJE PROŠLE" : "NEKE KAPIJE NISU PROŠLE – vidi " + process.argv[4]);
' "$(for k in "${!GATE[@]}"; do printf '%s\n' "$k=${GATE[$k]}"; done | jq -Rn '[inputs|split("=")|{(.[0]):.[1]}]|add')" "$OUT/summary.json" "$NAME" "$OUT"
jq -e .ok "$OUT/summary.json" >/dev/null
