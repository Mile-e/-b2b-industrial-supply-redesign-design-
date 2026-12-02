#!/usr/bin/env bash
# Izdvaja roj-factory iz trenutnog (privremenog) repozitorijuma u granu sa SAMO njegovom istorijom
# i kodom, proverava da u istoriji nema podataka drugih projekata, i (opciono) je šalje u novi repozitorijum.
#
#   bash roj-factory/scripts/export-repo.sh                      # izdvajanje + provera (ništa se ne šalje)
#   bash roj-factory/scripts/export-repo.sh --push <git-url>     # + push u PRAZAN repozitorijum, grana main
#
# Lista zabranjenih izraza (nazivi drugih projekata/klijenata, e-mail adrese ...) NE stoji u repozitorijumu
# (sama bi bila curenje podataka): ~/.config/roj/export-denylist.txt, jedan ERE izraz po liniji.
# Opciono čišćenje stare istorije: ~/.config/roj/export-replacements.tsv ("regex<TAB>zamena").
set -euo pipefail
MONO="$(git rev-parse --show-toplevel)"; cd "$MONO"
PREFIX="roj-factory"; BR="roj-factory-export"
DENY="${ROJ_EXPORT_DENYLIST:-$HOME/.config/roj/export-denylist.txt}"
REPL="${ROJ_EXPORT_REPLACEMENTS:-$HOME/.config/roj/export-replacements.tsv}"
[[ -z "$(git status --porcelain -- "$PREFIX")" ]] || { echo "Necommit-ovane izmene u $PREFIX/ – prvo commit." >&2; exit 2; }

echo "1) git subtree split --prefix=$PREFIX"
git branch -D "$BR" >/dev/null 2>&1 || true
git subtree split --prefix="$PREFIX" -b "$BR" >/dev/null

if [[ -f "$REPL" ]]; then
  echo "2) čišćenje istorije prema $REPL"
  export ROJ_REPL="$REPL"
  FILTER='python3 -I -c "
import os, re, pathlib
rules=[l.rstrip(\"\n\").split(\"\t\",1) for l in open(os.environ[\"ROJ_REPL\"]) if \"\t\" in l]
for p in pathlib.Path(\".\").rglob(\"*\"):
    if p.is_file() and p.suffix in {\".md\",\".json\",\".mjs\",\".ts\",\".astro\",\".sh\",\".yml\",\".jsonc\",\".css\",\".txt\",\".env\"} and \"node_modules\" not in p.parts:
        t=p.read_text(encoding=\"utf-8\", errors=\"ignore\"); n=t
        for a,b in rules: n=re.sub(a,b,n,flags=re.I)
        if n!=t: p.write_text(n, encoding=\"utf-8\")
"'
  MSG='python3 -I -c "
import os, re, sys
rules=[l.rstrip(\"\n\").split(\"\t\",1) for l in open(os.environ[\"ROJ_REPL\"]) if \"\t\" in l]
t=sys.stdin.read()
for a,b in rules: t=re.sub(a,b,t,flags=re.I)
sys.stdout.write(t)"'
  FILTER_BRANCH_SQUELCH_WARNING=1 git filter-branch -f --tree-filter "$FILTER" --msg-filter "$MSG" "$BR" >/dev/null
else echo "2) (nema $REPL – bez čišćenja)"; fi

echo "3) provera istorije grane $BR"
fail=0
commits="$(git rev-list "$BR")"
echo "   commit-ova: $(wc -l <<<"$commits")"
outside="$(git log --format= --name-only "$BR" | sort -u | grep -E '^(app|components|public|reference|hooks|lib)/' || true)"
[[ -z "$outside" ]] && echo "   OK  nijedan fajl drugog projekta u istoriji" || { echo "   GREŠKA fajlovi van projekta:"; echo "$outside" | head; fail=1; }
if [[ -f "$DENY" ]]; then
  hits=0
  while read -r c; do
    if git grep -I -i -E -l -f "$DENY" "$c" -- . ':!*package-lock.json' >/dev/null 2>&1; then hits=$((hits+1)); echo "   GREŠKA zabranjen izraz u commit-u ${c:0:8}:"; git grep -I -i -E -l -f "$DENY" "$c" -- . ':!*package-lock.json' | sed 's/^/      /' | head -5; fi
  done <<<"$commits"
  if git log --format='%B%n%an %ae' "$BR" | grep -i -E -q -f "$DENY"; then echo "   GREŠKA zabranjen izraz u porukama/autorima commit-a"; hits=$((hits+1)); fi
  [[ $hits == 0 ]] && echo "   OK  nijedan zabranjen izraz ($(grep -cv '^\s*$' "$DENY") izraza) ni u jednom commit-u, poruci ili autoru" || fail=1
else echo "   UPOZORENJE: nema $DENY – provera zabranjenih izraza preskočena"; fail=1; fi
big="$(git rev-list --objects "$BR" | git cat-file --batch-check='%(objecttype) %(objectsize) %(rest)' | awk '$1=="blob" && $2>5000000 {print $3}')"
[[ -z "$big" ]] && echo "   OK  nema fajlova > 5 MB" || { echo "   GREŠKA veliki fajlovi: $big"; fail=1; }
echo "   autori: $(git log --format='%an <%ae>' "$BR" | sort -u | tr '\n' ';')"
(( fail == 0 )) || { echo "Izdvajanje NIJE prošlo proveru – ništa se ne šalje." >&2; exit 1; }

if [[ "${1:-}" == "--push" ]]; then
  URL="${2:?git URL novog repozitorijuma}"
  git ls-remote --exit-code "$URL" >/dev/null 2>&1 && [[ -n "$(git ls-remote "$URL")" ]] && { echo "Odbijeno: $URL nije prazan." >&2; exit 2; }
  git push "$URL" "$BR:main"; echo "Poslato u $URL (main)."
else echo "Spremno. Slanje: bash $PREFIX/scripts/export-repo.sh --push <git-url-praznog-repozitorijuma>"; fi
