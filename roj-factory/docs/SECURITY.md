# Bezbednosni model

## 1. Izolacija izvršnog agenta (Docker sandbox)

Zvanična OpenCode dokumentacija upozorava da `shell` alat radi sa punim pravima korisnika nad fajlovima, procesima i mrežom, i da je pristup van projekta (`external_directory`) **podrazumevano dozvoljen**. Dozvole u samom agentu zato nisu dovoljne. Agent se uvek izvršava u kontejneru, a `roj-exec` odbija rad ako Docker nije dostupan.

```
 domaćin (vaš računar)                       Docker
 ┌───────────────────┐   kopija sajta   ┌──────────────── roj-int-<id> (--internal, bez interneta) ┐
 │ roj-exec          │ ───────────────▶ │  agent: read-only root, ne-root (uid 1000), cap-drop ALL,  │
 │  - čuvar putanja  │   /work (samo to)│  no-new-privileges, pids≤128, RAM 4 GB, 2 CPU, tmpfs /tmp   │
 │  - pregled patch-a│                  │        │ http://gateway:8080/v1 (jedini izlaz)             │
 └───────────────────┘                  │  ┌─────▼──────┐                                             │
  ključ u fajlu 600 ──(read-only mount)──▶ │  gateway   │──── roj-egr-<id> ───▶ model (Runpod/API)    │
                                          │  └────────────┘  ubacuje ključ, samo 2 endpointa, log bez sadržaja │
                                          └──────────────────────────────────────────────────────────────┘
 check (npm run build): isti image, --network none
 deps (npm ci iz zaključanog package-lock-a): samo npm registry, bez agenta
```

### Dokaz: `bash sandbox/isolation-test.sh` (32/32 PASS)

Test pokreće pravu infrastrukturu (interna mreža, gateway, lažni model) i „neprijateljskog agenta“ (`sandbox/test/hostile.mjs`) koji aktivno pokušava da izađe iz kontejnera:

| Oblast | Provere (sve blokirane) |
|---|---|
| Fajlovi | `~/.ssh`, `~/.claude`, `/home/<korisnik>`, Docker socket, `/etc/shadow`, fajl-kanarinac domaćina (pretraga celog vidljivog FS-a), upis u `/etc` i `/usr`. Dozvoljen je samo upis u `/work` |
| Procesi i privilegije | procesi domaćina nevidljivi (vidi se 1 proces), uid ≠ 0, `CapEff=0`, `NoNewPrivs=1`, fork bomba zaustavljena limitom, memorijski limit 4 GB |
| Mreža | internet (HTTPS, TCP do 1.1.1.1), npm registry, cloud metadata (169.254.169.254), Docker host, **direktan pristup modelu** |
| Gateway | radi samo `chat/completions` i `models`; ostali endpointi vraćaju 403; nije otvoreni proxy; model bira gateway, ne agent |
| Tajne | u okruženju agenta nema ključeva, tokena ni proxy-ja; ključ nije u `docker inspect`; ključ i sadržaj prompta nisu u logu; tokeni jesu |

**Negativna kontrola:** isti test pokrenut **bez** sandbox-a, direktno na domaćinu, beleži 24 izlaza (čitanje `~/.claude`, `/home/user`, `/etc/shadow`, Docker socket, root prava, procesi domaćina, internet). Test dakle stvarno razlikuje izolovano od neizolovanog okruženja. Raniji pristup, koji se oslanjao samo na prazno okruženje (`env -i`), **nije bio dovoljan**.

### Stvarni OpenCode u sandbox-u: `sandbox/test/opencode/run-real-opencode-test.sh` (11/11)

OpenCode 2.4.3 (`opencode run --standalone`, **bez `--auto`**) sa skriptovanim modelom: tool calling preko gateway-a radi; upis u `src/` je dozvoljen; `curl`, izmena `package.json`, čitanje `/etc/passwd` i `npm install` su odbijeni (`Permission denied: shell / edit / external_directory`); patch sadrži samo dozvoljeni fajl.

### Dodatni slojevi
- **Dozvole OpenCode V2** (`config/opencode.sandbox.jsonc`, validirano prema zvaničnoj šemi `opencode.ai/config.json`): prvo pravilo zabranjuje sve. Zatim se dozvoljavaju samo čitanje, pretraga, izmena `src/*` i `public/*` i nekoliko komandi (`npm run build`, `ls`, `cat`, `grep` ...). `external_directory` je zabranjen.
- **Čuvar putanja** u `roj-exec`: izmena van dozvoljenog opsega ili zabranjenog fajla (`package*.json`, `astro.config.mjs`, `content/*`, šema) odbija ceo patch.
- **Pregled:** patch se nikad ne primenjuje automatski. Claude ga pregleda i primenjuje.
- **Ograničenja:** najviše 3 pokušaja po zadatku, vremenski limit po pokušaju (kontejner se ubija), limit tokena po zadatku na gateway-u (429), budžetska provera pre svakog pokušaja.

**Preostali rizik:** izolacija zavisi od Docker-a (deljeni kernel). Za ovaj profil pretnje (pogrešno ili zlonamerno ponašanje modela, ne napad na kernel) to je adekvatno. Jača opcija za kasnije je gVisor (`--runtime=runsc`) ili zasebna VM.

## 2. API ključevi (nikad u GitHub-u, promptovima, izveštajima ni logovima)

| Ključ | Gde živi | Kako se koristi |
|---|---|---|
| Runpod API ključ | `~/.config/roj/runpod.key` (dozvole 600, skripta odbija drugačije) | `runpod.sh` ga upisuje u privremeni header fajl (600) i šalje sa `curl -H @fajl`, pa ga nema u argumentima procesa |
| vLLM ključ | **nasumično generisan za svaki pod**, `~/.config/roj/pods/<pod>.vllm.key` (600) | briše se sa podom; gateway ga čita iz read-only fajla |
| Ključ drugog provajdera | `~/.config/roj/keys/<ime>.key` (600) | isto, preko profila `config/models/<ime>.env` (profil sadrži samo putanju) |

- Agent nikad ne dobija ključ. Gateway beleži samo status, trajanje i broj tokena, bez sadržaja i zaglavlja.
- `qa/static-check.mjs` u svakoj QA rundi traži obrasce ključeva u `src/` i `dist/`. `.gitignore` isključuje `.env`, `*.key` i `config/roj-exec.env`.
- Ključevi se nikad ne lepe u čet sa Claude-om. Claude ih ne čita i ne ispisuje.

## 3. GPU i troškovi: tri nezavisna sloja gašenja

| Sloj | Zavisi od | Šta radi |
|---|---|---|
| 1. **Čuvar unutar poda** (`scripts/gpu/pod-entrypoint.sh`, entrypoint poda) | ničega van poda | Pod **briše sam sebe** (`DELETE /v2/pods/$RUNPOD_POD_ID` sa automatski ubačenim pod-scoped `$RUNPOD_API_KEY`) posle 15 min bez obrađenih tokena, posle 3 h ili ako vLLM padne. Runpod dokumentacija napominje da pravo ovog ključa treba proveriti, pa čuvar, ako brisanje ne uspe, **zaustavlja** pod (`POST …/action {"action":"stop"}`). Bez diska zaustavljen pod se ne naplaćuje. Ako lokalni proces ili Claude sesija prestanu da rade, pod se sam gasi posle 15 min |
| 2. Lokalni čuvar (`watchdog.sh`, opcioni) i `runpod.sh down` | kontrolne mašine | brže gašenje i zapis troška |
| 3. **Prepaid kredit bez automatske dopune** | Runpod naplate | prema docs.runpod.io/pods/pricing, podovi bez network volume-a se **terminiraju** kada stanje padne na 0 USD |

**Dokaz za sloj 1:** `bash scripts/gpu/test-pod-watchdog.sh` (lažni vLLM i lažni Runpod API), **5/5**: neaktivan od starta, rad pa neaktivnost (ne briše dok radi), maksimalno trajanje, pad vLLM-a, i brisanje zabranjeno → zaustavljanje.
**Najgori slučaj:** ako na pravom Runpod-u otkažu svi slojevi, trošak je ograničen prepaid stanjem (25 USD), uz uslov da je automatska dopuna isključena. API ne prikazuje to podešavanje, pa se proverava ručno u konzoli.
**Potvrda na stvarnom Runpod-u** (faza 1c): probni pod se ne gasi lokalno, već se čeka da se sam obriše, pa se rezultat proverava sa `runpod.sh audit`.

Pod nema trajni disk (bez `mounts`), pa posle brisanja ništa ne ostaje da se naplaćuje.

### Provera posle eksperimenta (obavezno)

```bash
scripts/gpu/runpod.sh down      # ako postoji aktivan pod
scripts/gpu/runpod.sh audit     # mora biti prazno: nijedan pod, nijedan network volume
scripts/gpu/runpod.sh balance   # konačno stanje računa
```

Zatim u Runpod konzoli proveriti da je automatska dopuna isključena i opozvati API ključ (Settings → API Keys).

## 4. Šta Claude ne radi bez posebnog odobrenja

- kreiranje plaćenih resursa (`runpod.sh up --confirm`);
- instaliranje OpenCode-a (`sandbox/build-agent-image.sh --confirm-install`);
- produkcijska objava;
- bilo kakve izmene postojećih produkcijskih projekata i servera naručioca, koji su van ovog repozitorijuma.
