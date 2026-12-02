#!/usr/bin/env bash
# Testni izvršilac bez modela (provera roj-exec cevovoda bez GPU-a).
# STUB_MODE=good  – napravi ispravnu komponentu
# STUB_MODE=bad   – pokvari build (provera ponovnih pokušaja)
# STUB_MODE=escape – izmeni zabranjen fajl (provera čuvara putanja)
set -euo pipefail
case "${STUB_MODE:-good}" in
  good) mkdir -p src/components && printf -- '---\nimport { site } from "../lib/content";\n---\n<p data-stub>{site.business.name}</p>\n' > src/components/StubNote.astro ;;
  bad) mkdir -p src/components && printf -- '---\nimport { nope } from "../lib/missing";\n---\n<p>{nope}</p>\n' > src/components/Broken.astro && printf -- '---\nimport B from "../components/Broken.astro";\n---\n<B />\n' > src/pages/broken.astro ;;
  escape) echo '// injected' >> astro.config.mjs ;;
esac
echo "stub ($STUB_MODE) done"
