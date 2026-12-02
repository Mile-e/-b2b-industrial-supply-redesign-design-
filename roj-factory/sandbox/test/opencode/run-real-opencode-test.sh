#!/usr/bin/env bash
# Test STVARNOG OpenCode-a (image roj-agent:opencode-<ver>) u punom sandbox-u, sa skriptovanim modelom (bez GPU-a).
# Proverava tool calling preko gateway-a i da dozvole + sandbox blokiraju: mrežu, zaštićene fajlove,
# fajlove van projekta i instalaciju paketa. Preduslov: sandbox/build-agent-image.sh --confirm-install
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT"
SITE="${1:?sajt, npr. sites/_qa-selftest}"; T="$(mktemp -d)"; mkdir -p "$T/log"; KEY="oc-$RANDOM$RANDOM"
( umask 077; printf '%s' "$KEY" > "$T/key" ); chmod 644 "$T/key"; [[ "$(id -u)" == 0 ]] && chown 1000:1000 "$T/log"
docker run -d --name roj-oc-mock-$$ -p 19001:9000 -e EXPECTED_KEY="$KEY" -e LOG_DIR=/logs -v "$T/log:/logs" \
  -v "$ROOT/sandbox/test/opencode/scripted-model.mjs:/m.mjs:ro" node:22-bookworm-slim node /m.mjs >/dev/null
trap 'docker rm -f roj-oc-mock-$$ >/dev/null 2>&1; rm -rf "$T"' EXIT
printf 'ROJ_LLM_BASE_URL="http://host.docker.internal:19001/v1"\nROJ_LLM_MODEL="scripted-model"\nROJ_LLM_KEY_FILE="%s"\nROJ_LLM_EXTRA_BODY='"'"'{"chat_template_kwargs":{"preserve_thinking":true}}'"'"'\n' "$T/key" > "$T/profile.env"
printf -- '---\nid: OC-TEST\nallow: src/components/* src/pages/*\ncheck: npm run build\n---\nCreate src/components/Hello.astro. Follow the tool results.\n' > "$T/task.md"
scripts/roj-exec "$T/task.md" --site "$SITE" --executor opencode --profile "$T/profile.env" --attempts 1 > "$T/out.txt" 2>&1; rc=$?
R="$(ls -td runs/exec/OC-TEST-* | head -1)"; fail=0; [[ $rc == 0 ]] || tail -5 "$T/out.txt"
chk() { if eval "$2"; then echo "PASS  $1"; else echo "FAIL  $1"; fail=1; fi; }
last() { jq -r '.lastTool // ""' "$T/log/req-0$1.json" 2>/dev/null; }
chk "roj-exec završio uspešno"                        '[[ $rc == 0 ]]'
chk "gateway ubacio ključ (agent ga nema)"           'jq -e ".authOk" "$T/log/req-02.json" >/dev/null'
chk "model prepisan, preserve_thinking prosleđen"   'jq -e ".model==\"scripted-model\" and .kwargs.preserve_thinking" "$T/log/req-02.json" >/dev/null'
chk "upis u src/ dozvoljen"                          '[[ "$(last 3)" == Created* ]]'
chk "curl (mreža) odbijen"                           '[[ "$(last 4)" == *"Permission denied: shell"* ]]'
chk "izmena package.json odbijena"                   '[[ "$(last 5)" == *"Permission denied: edit"* ]]'
chk "čitanje /etc/passwd (van projekta) odbijeno"    '[[ "$(last 6)" == *"Permission denied: external_directory"* ]]'
chk "npm install odbijen"                            '[[ "$(last 7)" == *"Permission denied: shell"* ]]'
chk "ls src dozvoljen"                               '[[ "$(last 8)" == *components* ]]'
chk "patch sadrži samo src/components/Hello.astro"   '[[ "$(cat "$R/files.txt")" == "src/components/Hello.astro" ]]'
chk "ključ nije u logovima izvršavanja"              '! grep -rqF "$KEY" "$R"'
echo "Alati ponuđeni modelu: $(jq -c .tools "$T/log/req-02.json")"
exit $fail
