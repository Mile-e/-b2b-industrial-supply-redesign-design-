# roj-factory

Roj Digital, **AI website factory**: šabloni, ugovor sadržaja, QA kapije, merenje troškova i izvršni alat za spoljne AI agente.
Gotovi sajtovi su statički Astro sajtovi na Cloudflare Pages i **ne zavise ni od jednog AI modela**.
Izvršni agent je zamenljiv (danas Nanbeige4.3-33B, sutra bilo koji drugi). Biblioteka, šabloni i testovi ostaju.

> Faza 1 (pilot): **Dental Studio Demo**. Isti sajt se radi dva puta: verzija A (Claude Code sam) i verzija B (Claude Code + Nanbeige). Cilj je izmeriti da li Nanbeige donosi poslovnu korist.
> Status: vidi [`docs/READINESS_REPORT.md`](docs/READINESS_REPORT.md).

## Struktura

```
starter/                 Astro 7 + TS + Tailwind 4 + ugovor sadržaja (zajednička polazna tačka)
  src/config/schema.ts   Zod šema svih podesivih podataka (naziv, logo, boje, fontovi, kontakt,
                         radno vreme, usluge, cenovnik, fotografije, SEO, jezik, zakazivanje)
  src/lib/content.ts     učitava i validira content/*.json (pogrešna konfiguracija = build pada)
specs/dental-demo/       SPEC.md, ACCEPTANCE.md, content/ (demo podaci), assets/ (manifest + slike),
                         fixtures/alt-client/ (drugi klijent za test konfiguracije), tasks/
sites/                   konkretni sajtovi (nastaju preko scripts/new-site.sh)
qa/                      Playwright testovi, statičke provere, Lighthouse, slepi snimci ekrana
  selftest/              minimalna referentna implementacija (dokaz da su testovi ispunjivi)
scripts/
  new-site.sh            novi sajt iz startera i specifikacije
  qa.sh                  sve QA kapije za jedan sajt
  roj-exec               jedan zadatak → spoljni agent u izolovanoj kopiji → patch za pregled
  metrics.mjs            evidencija vremena, tokena, troškova, ispravki, ocena
  budget.mjs             budžetski čuvar (stop na 20 USD)
  gpu/runpod.sh          Runpod API v2: plan / prices / balance / up --confirm / status / down / audit
  gpu/pod-entrypoint.sh  čuvar UNUTAR poda: pod briše sam sebe (neaktivnost, max trajanje, pad vLLM-a)
  gpu/test-pod-watchdog.sh  lokalni test samobrisanja (lažni vLLM + lažni Runpod API)
  gpu/watchdog.sh        opcioni lokalni čuvar (drugi sloj)
  gpu/smoke.sh           probni test endpointa (brzina, srpski, tool calling)
  export-repo.sh         izdvajanje u zaseban repozitorijum (samo ova istorija, provera zabranjenih izraza)
sandbox/                 Docker izolacija izvršnog agenta: lib.sh, LLM gateway (jedini drži ključ),
                         Dockerfile.agent (OpenCode V2, gradi se samo uz odobrenje), testovi izolacije
config/                  OpenCode V2 konfiguracija (validirana šemom), pravila za agenta, profili modela (models/)
metrics/                 budget.json, prices.json, events.jsonl (merenja)
docs/                    protokol eksperimenta, rubrika, bezbednost, infrastruktura, objava
```

## Najčešće komande

```bash
npm install                                         # QA alati (jednom)
bash scripts/new-site.sh dental-demo dental-demo-a  # novi sajt
(cd sites/dental-demo-a && npm run dev)             # lokalni razvoj
bash scripts/qa.sh sites/dental-demo-a              # sve kapije (≈2 min)
bash scripts/qa.sh sites/dental-demo-a --quick      # bez Lighthouse-a i zamene konfiguracije
scripts/roj-exec specs/dental-demo/tasks/B-001.md --site sites/dental-demo-b
npm run metrics -- report                           # uporedna tabela A/B
npm run budget                                      # potrošnja GPU budžeta
bash scripts/verify-all.sh                          # SVE provere spremnosti odjednom (bez GPU-a, bez troškova)
bash sandbox/isolation-test.sh                      # stvarni test izolacije agenta (32 provere)
bash sandbox/test/model-swap-test.sh                # dokaz zamenljivosti modela
bash scripts/gpu/test-pod-watchdog.sh               # dokaz nezavisnog gašenja GPU-a
```

Kontrolna mašina treba Node 22, **Docker**, `jq`, `curl`, `tar` i `git`. Bez Docker-a `roj-exec` odbija rad. Za QA treba i Chromium za Playwright (`npx playwright install chromium` na novoj mašini).

## Novi klijent (posle pilota)

1. `scripts/new-site.sh <šablon> <klijent>`
2. Popuniti `content/*.json` i `public/images/` (originalne fotografije klijenta, uz dozvolu).
3. `scripts/qa.sh sites/<klijent>` → Cloudflare Pages ([`docs/DEPLOY_CLOUDFLARE.md`](docs/DEPLOY_CLOUDFLARE.md)).
