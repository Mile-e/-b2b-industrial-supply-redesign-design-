# Izveštaj o spremnosti, druga runda (10 dodatnih zahteva)

> **Najnovije stanje: [`FINAL_VERIFICATION_REPORT.md`](FINAL_VERIFICATION_REPORT.md)** (treća runda: L40S, Runpod naplata i gašenje, stvarni OpenCode test, ispravke skripti).

Datum: 2. decembar 2026.
**GPU nije pokrenut i nijedan plaćeni resurs nije kreiran. OpenCode nije instaliran.** Postojeći produkcijski projekti i serveri nisu dirani.

## Sažetak

| # | Zahtev | Status | Dokaz |
|---|---|---|---|
| 1 | Prenos samo ovog projekta, bez klijentskih podataka i B2B istorije | ✔ spremno | `scripts/export-repo.sh`: `git subtree split` + čišćenje + provera svakog commit-a prema listi zabranjenih izraza, koja se čuva **van** repozitorijuma. Rezultat je u odeljku 1 |
| 2 | Provera stvarne izolacije | ✔ | `sandbox/isolation-test.sh`: **32/32**. Negativna kontrola bez sandbox-a: 24 izlaza uhvaćena |
| 3 | Ograničenje fajlova, mreže, procesa i komandi | ✔ | Docker sandbox: read-only, bez capabilities, ne-root, limit procesa, RAM-a i CPU-a, mreža bez interneta, gateway kao jedini izlaz, OpenCode V2 dozvole |
| 4 | INT8 + vLLM + VRAM | ✔ sa jednom stavkom za potvrdu pri startu | `docs/INFRA_OPTIONS.md` §2–3 |
| 5 | Runpod API i OpenCode dozvole prema aktuelnoj zvaničnoj dokumentaciji | ✔ (pronađene **2 zastarele pretpostavke**, obe ispravljene) | `docs/INFRA_OPTIONS.md` §4–5 |
| 6 | Nezavisno gašenje GPU-a | ✔ lokalno dokazano; potvrda na Runpod-u u fazi 1c | `scripts/gpu/test-pod-watchdog.sh`: 4/4 |
| 7 | Ključevi van GitHub-a, promptova, izveštaja i logova | ✔ | ključevi samo u fajlovima sa dozvolom 600; test izolacije proverava `docker inspect` i logove |
| 8 | Manifest sa 11 kadrova | ✔ | `specs/dental-demo/assets/manifest.json` (dopunjen za fotografa) |
| 9 | Visok vizuelni kvalitet, originalnost, komercijalna upotrebljivost | ✔ ugrađeno u kriterijume | dizajn-brief i prototipovi pre izrade, prosek ocena ≥ 4,0, `commercial` ≥ 4, objektivne vizuelne provere |
| 10 | Jednostavna zamena modela | ✔ | `docs/EXECUTORS.md`, `sandbox/test/model-swap-test.sh`: 2/2 |

## Važni nalazi (bez ovih provera eksperiment bi pao ili bio nebezbedan)

1. **Runpod REST API v1 je ukinut.** Prethodna skripta je koristila `rest.runpod.io/v1` i ne bi radila. Prepisana je na **API v2** (`api.runpod.io/v2`).
2. **OpenCode je prešao na V2 sa potpuno novim formatom dozvola.** Prethodna V1 konfiguracija ne bi važila. Nova konfiguracija prolazi zvaničnu JSON šemu.
3. **OpenCode `shell` radi sa punim pravima korisnika, a pristup van projekta je podrazumevano dozvoljen** (zvanična dokumentacija). Raniji pristup (`env -i`) zato nije bio dovoljan, što je negativna kontrola i potvrdila. Agent sada radi isključivo u Docker sandbox-u.
4. **Parser `qwen3_coder`** iz model card-a se ne pojavljuje u aktuelnoj vLLM dokumentaciji, ali u izvornom kodu vLLM 0.32.0 postoji kao alias za `qwen3_xml`. Radi.
5. **Verzija formata kvantizacije:** model je sačuvan sa `compressed-tensors` 0.19.0, a vLLM zahteva 0.17.0. Statička analiza pokazuje da je format kompatibilan. Konačna potvrda je prva linija vLLM loga (go/no-go).
6. **VRAM:** na L40S (48 GB) model staje samo uz FP8 KV keš i kontekst od 48K. Na A100 80GB staje bez kompromisa, sa 64K i rezervom. **Preporuka je A100 80GB**, ako u katalogu nije više od ~1,6× skuplji od L40S.
7. **Runpod HTTP proxy prekida zahteve posle 100 s.** Ne utiče na OpenCode, koji koristi streaming. Probni test je prilagođen.

## 1. Prenos u `roj-factory` (zahtev 1)

`bash roj-factory/scripts/export-repo.sh`:
- `git subtree split --prefix=roj-factory` daje granu sa **samo** commit-ovima i fajlovima ovog foldera. Nijedan fajl B2B projekta (`app/`, `components/`, `public/`, `reference/` ...) ni njegov commit nije u istoriji.
- Opciono čišćenje stare istorije (`git filter-branch`, samo na izdvojenoj lokalnoj grani) prema lokalnoj tabeli zamena.
- Provera **svakog commit-a, svake poruke i svakog autora** prema listi zabranjenih izraza: nazivi drugih projekata i klijenata, ime B2B projekta, e-mail adrese. Lista se namerno čuva van repozitorijuma, jer bi i sama bila curenje podataka.
- Provera da nema fajlova većih od 5 MB.
- `--push <url>` šalje u repozitorijum **samo ako je prazan**.

Rezultat probnog izdvajanja je u izveštaju u četu i u `runs/` (ne čuva se u repozitorijumu). Trenutni dokumenti su očišćeni od pominjanja drugih projekata i servera (zamenjeni generičkim izrazima).

## 2. Spremnost za fazu 1c (GPU proba)

| Korak | Komanda | Go/no-go |
|---|---|---|
| 0 | ponovna provera API provajdera (5 min) | ako postoji pouzdan API, GPU se preskače |
| 1 | `runpod.sh prices`, `runpod.sh balance` → izbor A100 80GB ili L40S → **vaše odobrenje** sa tačnom cenom | prepaid, automatska dopuna isključena, stanje ≥ 5 USD |
| 2 | `runpod.sh up --confirm` | vLLM log: `CompressedTensorsWNA16`/Marlin kernel + KV kapacitet ≥ 65.536 (A100) ili ≥ 49.152 (L40S) |
| 3 | `smoke.sh` | tool calling ≥ 4/5, ≥ 15 tok/s, ispravan srpski |
| 4 | `sandbox/build-agent-image.sh --confirm-install` (OpenCode 2.4.3, **vaše odobrenje**) → `roj-exec … _example.md` | prolaz u ≤ 2 pokušaja, bez kršenja dozvola i sandbox-a |
| 5 | **ništa se ne gasi lokalno**, čeka se samobrisanje (~15 min) → `runpod.sh audit` | pod nestao sam; nema podova ni volume-a. Ovo je stvarna potvrda zahteva 6 |

Procena za fazu 1c: ~1,5 h GPU-a, oko 1,5–2,5 USD, zavisno od GPU-a.

## 3. Potrebno od vas

1. **Prazan privatni repozitorijum `roj-factory`** na GitHub-u, sa pristupom za Claude GitHub aplikaciju. Posle toga pokrećem izdvajanje i push.
2. **Lista zabranjenih izraza za izvoz:** potvrdite ili dopunite listu koju sam lokalno pripremio. Obuhvata nazive vaših drugih projekata, klijenata, servera i e-mail adrese.
3. **Fotografije** prema manifestu (odeljak „Fotografije“ u četu).
4. **Dizajn faza** (bez troškova): mogu odmah da izradim `DESIGN_BRIEF.md` i prototipove dve strane za vaše odobrenje.
5. **Runpod nalog** (prepaid 25 USD, automatska dopuna isključena) i API ključ u fajlu `~/.config/roj/runpod.key` (dozvole 600), na mašini sa koje se radi verzija B. **Ključ ne lepiti u čet.**
6. Posebno odobrenje za fazu 1c i za instalaciju OpenCode-a u sandbox image, kada dođemo do tog koraka.

## 4. Gde treba da radi verzija B

Preporučujem **vaš računar** (Docker Desktop, Node 22). Ova cloud sesija ima Docker i sve testove je prošla, ali za svaki novi pod bi bilo potrebno posebno odobravati mrežni pristup (`api.runpod.io`, `<pod>-8000.proxy.runpod.net`), jer se ne mogu dozvoliti džoker domeni.
