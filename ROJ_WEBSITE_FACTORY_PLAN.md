# ROJ DIGITAL – AI WEBSITE FACTORY
## Faza 0: analiza i plan implementacije

Datum: 2. decembar 2026.
Status: **faza 0 završena.** Faza 1 (priprema pilota): vidi [`roj-factory/docs/READINESS_REPORT.md`](roj-factory/docs/READINESS_REPORT.md). Ništa nije instalirano, nije kreiran nijedan plaćeni resurs i nije dirnut nijedan produkcijski servis.

---

## 0. Sažetak (TL;DR)

| Odluka | Preporuka |
|---|---|
| Veza Claude Code → Nanbeige | **CLI wrapper skripta** (`roj-exec`) koju Claude Code poziva preko Bash-a. Skripta pokreće `opencode run` u izolovanom git worktree-u, a OpenCode koristi Nanbeige preko OpenAI-kompatibilnog vLLM endpointa. MCP server tek u fazi 3, ako se pokaže potreba. |
| Gde radi model | Iznajmljen GPU (RunPod pod ili ekvivalent), **samo dok traje zadatak**, uz automatsko gašenje. Nikad na Hetzner VPS-u. |
| GPU | 1× L40S 48 GB sa FP8 težinama (oko 34 GB) za početak. 1× H100 80 GB samo ako FP8 ne radi dovoljno dobro. |
| Framework | **Astro** za 90% sajtova (ordinacije, saloni, lokalne usluge). **Next.js** samo za sajtove sa nalozima, rezervacijama i dinamičkim podacima. |
| CMS | Podrazumevano nema CMS-a: sadržaj je u Markdown/JSON fajlovima u repozitorijumu. Opciono git-bazirani CMS (Decap/Sveltia) bez baze. Baza samo za rezervacije i slične funkcije. |
| Hosting gotovih sajtova | Statički build se servira kao obični fajlovi (Caddy/nginx na postojećem VPS-u **posle odobrenja**, ili besplatni statički hosting). Gotov sajt ne zavisi od AI-ja. |
| QA | Kvalitet obezbeđuju automatske kapije: build, lint, Playwright, axe, Lighthouse CI, provera linkova, SEO skripta, provera bezbednosnih zaglavlja. Claude Code pregleda svaki diff pre spajanja. |
| Pilot | Demo sajt izmišljene stomatološke ordinacije „Dental Studio Demo“ (Astro, 5 strana, izmišljen sadržaj, slike sa licencom). |

**Važno ograničenje ove analize:** repozitorijum **Borova priča nije dostupan u ovoj sesiji.** U sesiji je samo `b2b-industrial-supply-redesign-design-`, a pretraga dostupnih repozitorijuma po „bor“ nije vratila ništa. Odeljak 4 zato analizira ovaj repozitorijum kao reprezentativan primer (isti stek: Relume, Next.js, Tailwind) i daje tačan kontrolni spisak za Borovu priču. Kad ga dodate u sesiju, analiza se završava za oko 30 minuta. **Samo čitanje, bez izmena.**

---

## 1. Povezivanje Claude Code-a i Nanbeige4.3-33B

### 1.1 Šta je Nanbeige4.3-33B (stanje na dan analize)

- Gust (dense) model od 33B parametara, Nanbeige LLM Lab (BOSS Zhipin), objavljen krajem oktobra 2026, licenca **Apache 2.0**. Komercijalna upotreba je dozvoljena.
- Arhitektura je standardni `LlamaForCausalLM`, pa ga podržavaju **vLLM**, SGLang i Transformers.
- Kontekst do 512K tokena. Za naše zadatke dovoljno je 32–64K.
- Namenjen je agentskom programiranju. Benchmark tvrdnje potiču od proizvođača i **nisu nezavisno potvrđene**. Zbog toga je faza merenja (odeljak 9) obavezna pre bilo kakvog oslanjanja na model.
- Hosted API trenutno praktično ne postoji. Artificial Analysis navodi samo provajdera „Nanbeige“, sa cenom koja izgleda kao placeholder. **Self-hosting na iznajmljenom GPU-u je realna opcija.**

### 1.2 Upoređene opcije

| Opcija | Kako radi | Prednosti | Mane | Ocena |
|---|---|---|---|---|
| **A. OpenCode CLI preko terminala** | Claude Code pokreće `opencode run "<zadatak>"` u worktree-u. OpenCode koristi custom provajdera `@ai-sdk/openai-compatible` → vLLM `/v1`. | Gotov agentski alat: čitanje i pisanje fajlova, bash, tool calling. Nula sopstvenog koda za agent-petlju. Jasna granica: Nanbeige radi u svom direktorijumu. | Zavisi od kvaliteta tool-calling parsera za ovaj model u vLLM-u. Format OpenCode konfiguracije se menja između verzija. | **Preporučeno** |
| B. Direktan API poziv | Claude Code šalje prompt na `/v1/chat/completions` i sam primenjuje odgovor kao patch. | Najjednostavnije, nema dodatnog alata. | Nanbeige nije agent: ne vidi fajlove i ne može da pokrene build. Claude troši svoje tokene na lepljenje koda. | Samo za male, izolovane generacije (npr. tekst sekcije) |
| C. Sopstveni MCP server | MCP alat `nanbeige_task(spec, worktree)` vraća strukturiran rezultat: diff, log, tokene, trajanje. | Lepa integracija, strukturirane metrike. | Treba ga napisati i održavati. Dobija se malo više od opcije A. | Faza 3, kao omotač oko opcije A |
| D. Claude Code sa `ANTHROPIC_BASE_URL` → LiteLLM → vLLM | Ceo Claude Code radi na Nanbeige modelu. | — | Gubi se Claude kao arhitekta i kontrolor. Suprotno cilju. | Odbačeno |

### 1.3 Preporučeni tok (opcija A)

```
┌─────────────────────────── Claude Code (arhitekta / PM / QA) ───────────────────────────┐
│ 1. Razbija posao na zadatke  →  tasks/NNN-naziv.md (spec + kriterijumi prihvatanja)     │
│ 2. bash scripts/roj-exec tasks/NNN.md                                                   │
│ 3. Čita rezultat: diff + izlaz QA kapija + metrics.jsonl                                │
│ 4. Prihvata (merge), vraća sa komentarom (novi pokušaj) ili radi sam (fallback)         │
└───────────────────────────────────────────┬─────────────────────────────────────────────┘
                                            │
                    roj-exec (bash, oko 150 linija)
                    ├─ gpu-up   (ako GPU ne radi: start poda, čeka /v1/models)
                    ├─ git worktree add ../wt-NNN  (izolovana grana task/NNN)
                    ├─ opencode run --model nanbeige/nanbeige4.3-33b "$(cat spec)"   [timeout]
                    ├─ npm run qa   (build, lint, testovi; ne zavisi od modela)
                    ├─ upis u metrics/runs.jsonl  (tokeni, trajanje, GPU sekunde, QA rezultat)
                    └─ planira gpu-down posle N minuta neaktivnosti
                                            │  HTTPS + API ključ
                              ┌─────────────▼──────────────┐
                              │ Iznajmljeni GPU pod        │
                              │ vLLM serve Nanbeige (FP8)  │
                              │ --api-key, samo port 8000  │
                              └────────────────────────────┘
```

Pravila za izvršioca (Nanbeige):
- Radi **samo** u svom worktree-u i na grani `task/NNN`. Nema push, nema pristup tajnama ni produkcijskim serverima.
- Svaki zadatak ima jasan opseg (npr. „napravi komponentu `ServicesGrid` po specifikaciji i API-ju propova“), a ne „napravi ceo sajt“.
- Claude Code spaja kod tek kad QA kapije prođu i posle pregleda diff-a.

### 1.4 Gde se pokreću Claude Code i OpenCode

Na radnoj mašini ili na postojećem VPS-u. OpenCode i Node build su laki (manje od 1 GB RAM-a), pa 2 vCPU i 4 GB RAM-a za to **jesu dovoljni.** Model se nikad ne pokreće na VPS-u. Ipak, za početak je preporuka da se fabrika vrti **lokalno ili u Claude Code cloud sesiji**, a da VPS služi samo za hosting gotovih statičkih sajtova. Tako nema rizika za Radulović GI i Borovu priču.

---

## 2. Najjednostavnija i najjeftinija pouzdana arhitektura

**Komponente (sve besplatno ili open source, osim GPU-a po satu):**

1. **Git repozitorijum `roj-factory`** (monorepo):
   ```
   roj-factory/
   ├─ packages/ui/            # biblioteka Astro komponenti (odeljak 5)
   ├─ packages/themes/        # design tokeni po industriji / klijentu
   ├─ templates/
   │   ├─ dental/  salon/  nails/  apartments/  local-service/
   ├─ sites/<klijent>/        # konkretni sajtovi (config + content + overrides)
   ├─ tasks/                  # specifikacije zadataka za Nanbeige
   ├─ metrics/runs.jsonl      # merenja (odeljak 9)
   ├─ scripts/roj-exec, gpu-up, gpu-down, qa, new-site
   └─ .github/workflows/qa.yml
   ```
2. **Generator sajta**: `scripts/new-site dental --name "..."` kopira šablon i popunjava `site.config.json` (naziv, boje, kontakt, radno vreme, usluge, jezik). Ovo je **determinističko, bez AI-ja.** AI se koristi samo za prilagođavanje i nove komponente.
3. **Izvršni agent**: OpenCode + Nanbeige na GPU-u po satu.
4. **Kontrola**: Claude Code + QA skripte + GitHub Actions (besplatni minuti za privatne repozitorijume su dovoljni za statičke build-ove).
5. **Objava**: statički `dist/` → rsync na hosting.

**Zašto je ovo najjeftinije:** većina sajta nastaje iz šablona bez ijednog AI tokena. Nanbeige radi samo prilagođavanja, a GPU se plaća samo u minutima kada radi.

---

## 3. GPU samo tokom izvršavanja zadataka

### 3.1 Dimenzionisanje

| Format težina | Memorija za težine | GPU | Napomena |
|---|---|---|---|
| BF16 | oko 66 GB | 1× H100/A100 80 GB | Malo mesta za KV cache, kontekst ograničen. Skupo. |
| **FP8** | **oko 34 GB** | **1× L40S 48 GB** (ili H100) | **Preporuka.** Ostaje oko 10 GB za KV cache, dovoljno za 32–64K konteksta. Minimalan gubitak kvaliteta. |
| AWQ/GPTQ 4-bit | oko 18–20 GB | 1× RTX 4090/A6000/L40S | Najjeftinije. Kvalitet koda treba izmeriti. |

Ako ne postoji zvanična FP8 ili AWQ verzija, kvantizacija se radi jednom (npr. `llm-compressor`), a rezultat se čuva na network volume-u ili u privatnom HF repozitorijumu.

### 3.2 Indikativne cene (proveriti u konzoli pre odobrenja)

Izvori se ne slažu, a cene su se menjale u septembru 2026:
- RunPod L40S (pod): oko **$0,79–1,09/h**
- RunPod H100 SXM (pod): oko **$2,69–3,49/h**
- RunPod serverless L40S: oko $1,3–1,9/h aktivnog vremena, uz hladan start (učitavanje oko 34 GB težina).
- Network volume za keširanje težina (oko 40–70 GB): **nekoliko $ mesečno.** Bez njega se svaki start produžava za 5–10 min preuzimanja sa HF-a.

**Procena po sajtu:** 1–3 h GPU-a po pilot sajtu na L40S, dakle **oko $1–4 GPU troška po sajtu**, plus nekoliko $ mesečno za volume. Alternative za poređenje u fazi 1: Vast.ai (jeftinije, manje pouzdano), Lambda, Modal (serverless sa dobrim hladnim startom).

### 3.3 Kontrola troškova (obavezno)

- `gpu-up` / `gpu-down` preko API-ja provajdera (`runpodctl` ili REST).
- **Watchdog**: ako 15 min nema zahteva ka `/v1`, pod se gasi. Kao rezerva, sam pod ima `--max-runtime` (npr. 4 h), pa se gasi i ako se lokalna mašina ugasi.
- **Budžetski limit** na nalogu provajdera (prepaid kredit, npr. $25 za pilot), bez automatskog dopunjavanja.
- vLLM se pokreće sa `--api-key`, a port je dostupan samo preko provajderovog HTTPS proxy-ja.
- Svaki start i stop se upisuje u `metrics/gpu.jsonl`.

### 3.4 Primer pokretanja (za fazu 1, **ne izvršavati bez odobrenja**)

```bash
vllm serve <hf-repo>/Nanbeige4.3-33B-FP8 \
  --served-model-name nanbeige4.3-33b \
  --max-model-len 65536 --gpu-memory-utilization 0.92 \
  --enable-auto-tool-choice --tool-call-parser <proveriti iz model card-a> \
  --api-key "$VLLM_API_KEY"
```

Isečak OpenCode konfiguracije (proveriti format za instaliranu verziju OpenCode-a):

```json
{
  "provider": {
    "nanbeige": {
      "npm": "@ai-sdk/openai-compatible",
      "name": "Nanbeige (RunPod)",
      "options": { "baseURL": "https://<pod-id>-8000.proxy.runpod.net/v1", "apiKey": "{env:VLLM_API_KEY}" },
      "models": { "nanbeige4.3-33b": { "name": "Nanbeige4.3-33B" } }
    }
  }
}
```

**Rizik #1 za proveru u fazi 1:** da li tool calling (čitanje i pisanje fajlova, bash) pouzdano radi kroz vLLM parser i OpenCode za ovaj model. Ako ne radi, rezervni plan je opcija B: Nanbeige vraća kompletne fajlove ili unified diff, a `roj-exec` ih primenjuje.

---

## 4. Analiza postojećeg projekta kao osnove za generički šablon

### 4.1 Borova priča: status

Repozitorijum nije dostupan u ovoj sesiji. Kad bude dodat (samo čitanje), proveravaju se sledeće stavke:

- [ ] Stek: framework, verzija, Tailwind, zavisnosti, način build-a i hostinga.
- [ ] Struktura strana i sekcija. Koje sekcije su generičke (hero, galerija, cene, FAQ, kontakt, mapa, recenzije, rezervacija)?
- [ ] Gde živi sadržaj: hardkodovan u JSX-u ili odvojen (JSON/MD/CMS)?
- [ ] Design tokeni: boje, tipografija, razmaci. Da li se mogu izvući u temu?
- [ ] SEO: meta po strani, OG, sitemap, robots, schema.org (`LodgingBusiness`/`LocalBusiness`), hreflang.
- [ ] Performanse: optimizacija slika, fontovi, količina klijentskog JS-a.
- [ ] Forme i integracije (rezervacije, mapa, analitika) i njihova zavisnost od eksternih servisa.
- [ ] **Klijentski sadržaj (tekstovi, fotografije, logo) obeležiti i NE prenositi u šablon** bez pismene dozvole.

### 4.2 Nalazi iz dostupnog repozitorijuma (`b2b-industrial-supply-redesign`)

Ovaj projekat je Relume → Next.js 15 + Tailwind 4 izvoz (36 komponenti, oko 3.000 linija JSX-a, 5 strana). Verovatno je reprezentativan za način na koji su rađeni i drugi Relume projekti.

**Šta je dobro i vredi zadržati:**
- `reference/DESIGN.md` (frontmatter sa tokenima: boje, tipografija, veličine po breakpoint-u) je odličan **mašinski čitljiv ugovor za temu.** Ovaj format treba usvojiti kao `theme.yaml` po klijentu.
- `@theme` u `globals.css` sa CSS promenljivama i klasama `scheme-1/2/3` daje teme bez menjanja komponenti.
- `reference/sitemap.md` (sekcija → komponenta → šema → opis namene) je gotov **format specifikacije strane**, koji se može direktno davati Nanbeige-u kao zadatak.
- Lokalni self-hosted fontovi (woff2) su dobri za GDPR, jer nema poziva ka Google Fonts.
- shadcn-style `components/ui` (Button, Input, Select, Tabs, Card) je zdrava osnova primitiva.

**Šta treba promeniti za generički šablon:**

| Problem | Dokaz | Posledica | Rešenje u fabrici |
|---|---|---|---|
| Sadržaj je hardkodovan u komponentama | `header-15.jsx` sadrži tekst i putanju slike | Svaki klijent zahteva izmenu koda | Komponente primaju **props**, a sadržaj je u `content/*.json\|md` |
| Copy-paste umesto ponovne upotrebe | `cta-36.jsx` postoji 3× i `header-49.jsx` 2× u različitim folderima, sa različitim sadržajem i istim kodom | Ispravke se množe | Jedna komponenta u `packages/ui`, više instanci sa različitim props-ima |
| Nazivi bez značenja | `layout-77`, `layout-401`, `layout-520` | Agentu i ljudima je teško da se snađu | Semantička imena: `FeatureSplit`, `ServicesGrid`, `BenefitsList` |
| `"use client"` svuda | 40 fajlova | Nepotreban JS na klijentu, sporiji LCP i INP | Statički HTML podrazumevano, JS samo za karusel i meni („ostrva“) |
| `<img>` bez optimizacije | 104 pojavljivanja | Velike slike, loš Lighthouse rezultat | `astro:assets` / `<Picture>` (AVIF/WebP, `srcset`, `width/height`) |
| Metadata samo globalno | `metadata` postoji samo u `app/layout.js` | Loš SEO po stranama | Meta, OG i canonical po strani iz content fajla |
| `lang="en"` iako je sadržaj na srpskom | `app/layout.js` | SEO i pristupačnost | `lang` iz `site.config` (sr-Latn, en, de...) |
| Nema sitemap/robots/schema.org | — | Lokalni SEO | Automatski `sitemap.xml`, `robots.txt`, JSON-LD `LocalBusiness`/`Dentist` |
| Placeholder slike iz izvoza | `public/images/*` | Licenca nije jasna | Šablon sadrži samo slike sa jasnom licencom ili generičke ilustracije |

**Zaključak:** vredi preneti **dizajn sistem i strukturu sekcija** (tokeni, šeme, mapa sekcija, UI primitivi). Kod sekcija treba prepisati kao parametrizovane Astro komponente. Prepisivanje je mehanički posao i dobar prvi test za Nanbeige.

---

## 5. Biblioteka višekratno upotrebljivih komponenti (`packages/ui`)

Svaka komponenta: Astro (`.astro`), tipizovani props (TypeScript `interface Props` + Zod šema za content), bez sadržaja, sa podrškom za `scheme`, pristupačna (WCAG 2.2 AA), plus primer u katalogu.

**Osnova (primitivi):** `Button`, `Link`, `Icon`, `Picture`, `Container`, `Section`, `Heading`, `Badge`, `Card`, `Input`, `Textarea`, `Select`, `Accordion` (`<details>`, bez JS-a).

**Layout:** `Header` (logo, meni, CTA, mobilni meni kao jedino JS ostrvo), `Footer` (kontakt, radno vreme, mreže, pravni linkovi), `Breadcrumbs`, `SkipLink`, `CookieNotice` (samo ako postoji analitika).

**Sekcije (marketinške):**

| Komponenta | Dental | Frizer | Manikir | Apartmani | Lokalne usluge |
|---|:-:|:-:|:-:|:-:|:-:|
| `HeroSplit` / `HeroImage` | ✔ | ✔ | ✔ | ✔ | ✔ |
| `ServicesGrid` (ikona, naziv, opis, link) | ✔ | ✔ | ✔ | | ✔ |
| `PriceList` (kategorije → stavke → cena/trajanje) | ✔ | ✔ | ✔ | | ✔ |
| `TeamGrid` (osoba, titula, bio) | ✔ | ✔ | ✔ | | ○ |
| `Gallery` (lightbox, lazy) / `BeforeAfter` | ✔ | ✔ | ✔ | ✔ | ○ |
| `Testimonials` / `ReviewsSummary` (ocena, broj) | ✔ | ✔ | ✔ | ✔ | ✔ |
| `FAQ` (+ FAQPage JSON-LD) | ✔ | ○ | ○ | ✔ | ✔ |
| `OpeningHours` (+ JSON-LD `openingHoursSpecification`) | ✔ | ✔ | ✔ | | ✔ |
| `ContactBlock` + `MapEmbed` (klik za učitavanje mape, zbog GDPR-a) | ✔ | ✔ | ✔ | ✔ | ✔ |
| `BookingCTA` (telefon / WhatsApp / Viber / eksterni booking link) | ✔ | ✔ | ✔ | ✔ | ✔ |
| `ContactForm` (statički sajt → form endpoint, vidi 7.3) | ✔ | ○ | ○ | ✔ | ✔ |
| `RoomCard` / `AmenitiesList` / `AvailabilityCTA` | | | | ✔ | |
| `StatsBar`, `LogoStrip`, `CTA` | ○ | ○ | ○ | ○ | ✔ |

(✔ standardno, ○ opciono)

**Teme:** `packages/themes/<ime>.yaml` u formatu iz `DESIGN.md` (boje u 7 nijansi, fontovi, radijusi, šeme 1–3). Build ih pretvara u Tailwind 4 `@theme` CSS. Tri polazne teme po industriji (npr. „clinical-clean“ za stomatologe, „warm-boutique“ za salone, „nature-stay“ za apartmane).

**Katalog komponenti:** jedna Astro strana `/_catalog` koja renderuje sve komponente sa svim šemama. Koristi se za vizuelne regresione testove i za pregled sa klijentom. Nema potrebe za Storybook-om.

---

## 6. Astro ili Next.js

| Kriterijum | Astro 5 | Next.js 15 |
|---|---|---|
| Podrazumevani izlaz | Statički HTML, **0 KB JS** osim ostrva | React aplikacija, hidratacija (manje sa RSC) |
| Performanse (Lighthouse, Core Web Vitals) | Odlične bez truda | Dobre uz disciplinu |
| Hosting | Bilo koji statički server ili CDN, besplatno | Statički export ograničava funkcije. Puni režim traži Node server |
| Sadržaj | Content Collections + Zod (MD/JSON), idealno za fajlovski „CMS“ | MDX/fajlovi moguće, ali ručno |
| Interaktivnost | Ostrva (React/Svelte/vanilla) po potrebi | Puna aplikacija, nalozi, API rute |
| Složenost za AI agenta | Niska: `.astro` je HTML sa frontmatter-om | Veća: server/client granice, hidratacija |
| Održavanje bez AI-ja | Vrlo lako | Srednje (češće nadogradnje, više pokretnih delova) |

**Preporuka:**
- **Astro**: ordinacije, saloni, manikir, apartmani (prezentacija + eksterni booking), lokalne usluge. To je oko 90% posla.
- **Next.js** (ili Astro SSR + adapter) samo za: sopstveni sistem rezervacija i kalendar, korisničke naloge, admin panel, sajtove sa velikim dinamičkim katalogom (npr. ovaj B2B projekat).
- Postojeći Next.js projekti (Borova priča, ovaj B2B) **ostaju kakvi jesu.** Ne migriraju se bez posebnog dogovora.

---

## 7. Opcioni CMS bez nepotrebne baze

Tri nivoa. Klijent dobija najniži nivo koji mu odgovara:

| Nivo | Za koga | Kako | Trošak |
|---|---|---|---|
| **0 – Bez CMS-a** | Sajtovi koji se menjaju retko | Sadržaj u `content/*.md\|json`, izmene radi Roj Digital (održavanje) | 0 |
| **1 – Git CMS** | Klijent sam menja cene, radno vreme, galeriju | **Sveltia CMS** ili **Decap CMS**: jedna statička `/admin` strana koja upisuje u git repo. Posle commit-a CI build-uje i objavljuje. **Bez baze i bez servera.** | 0 (auth preko GitHub-a ili OAuth proxy-ja) |
| **2 – Dinamički podaci** | Rezervacije, dostupnost apartmana, nalozi | Next.js ili Astro SSR + SQLite/Postgres ili headless CMS (Directus/Payload), self-hosted. **Samo uz eksplicitnu potrebu i odobrenje** | VPS resursi |

### 7.3 Forme na statičkom sajtu

Bez baze: mali self-hosted endpoint (npr. 50 linija koda koji šalje e-mail preko SMTP-a) ili `mailto:` / WhatsApp / Viber linkovi kao najjednostavnije rešenje. Zaštita od spama: honeypot + vremenski token, bez Google reCAPTCHA (GDPR).

**Princip:** šema sadržaja (Zod) je ista za sva tri nivoa, pa sajt može da pređe sa nivoa 0 na nivo 1 bez prepisivanja komponenti.

---

## 8. Automatsko testiranje, SEO, bezbednost, objavljivanje

Sve kapije su jedna komanda, `npm run qa`, i rade lokalno i u GitHub Actions. **Nijedna ne zavisi od AI modela.**

| Kapija | Alat (open source) | Prag za prolaz |
|---|---|---|
| Build | `astro check` + `astro build` | 0 grešaka, 0 TS grešaka |
| Lint i format | ESLint, Prettier, Stylelint | 0 grešaka |
| Validacija sadržaja | Zod šeme content kolekcija | Sva obavezna polja (NAP: naziv, adresa, telefon) popunjena |
| E2E smoke | Playwright: svaka strana vraća 200, meni radi, forma se šalje na mock, telefon i mapa su klikabilni | 100% |
| Vizuelna regresija | Playwright screenshot `/_catalog` na 375/768/1280 px | Diff < prag |
| Pristupačnost | `@axe-core/playwright` | 0 serious/critical |
| Performanse | Lighthouse CI (mobilni profil) | Perf ≥ 90, A11y ≥ 95, BP ≥ 95, SEO ≥ 95 |
| Linkovi | `lychee` ili `linkinator` | 0 pokvarenih |
| HTML | `html-validate` | 0 grešaka |
| SEO skripta (sopstvena, oko 100 linija) | Parsira `dist/` | Svaka strana ima unikatan `<title>` (≤ 60) i `description` (≤ 160), jedan `h1`, canonical, OG sliku i `alt` na slikama. Postoje `sitemap.xml` i `robots.txt`. JSON-LD validan (`Dentist`/`HairSalon`/`NailSalon`/`LodgingBusiness`/`LocalBusiness`) |
| Bezbednost zavisnosti | `npm audit --omit=dev`, `osv-scanner` | 0 high/critical |
| Tajne | `gitleaks` | 0 nalaza |
| Bezbednosna zaglavlja | Provera konfiguracije servera + `curl -I` posle deploy-a | CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy |
| Privatnost | Skripta traži eksterne domene u `dist/` | Nema trećih strana bez saglasnosti (fontovi lokalni, mapa na klik) |
| Licence slika | `content/assets.json` mora imati izvor i licencu za svaku sliku | 100% pokriveno |

**Objavljivanje:**
1. Grana `main` → CI `qa` → artefakt `dist/`.
2. **Preview**: deploy na `preview.<domen>` ili besplatni statički hosting (Cloudflare Pages / GitHub Pages) radi pregleda sa klijentom.
3. **Produkcija**: ručno odobren job (environment approval) → `rsync` na statički hosting.
   - Opcija A: postojeći Hetzner VPS. Novi Caddy/nginx virtual host u **posebnom korisniku i direktorijumu**, bez diranja postojećih servisa. Statički sajt praktično ne troši RAM. **Zahteva vaše odobrenje.**
   - Opcija B: Cloudflare Pages ili sličan besplatni CDN. Nula opterećenja VPS-a.
4. Posle deploy-a: smoke test i provera zaglavlja na produkcionom URL-u. Rollback je ponovni deploy prethodnog artefakta.

**Nezavisnost od AI-ja:** isporučuje se git repozitorijum + statički `dist/` + README („kako promeniti tekst / cenu / sliku“). Sajt radi i može se održavati bez ijedne AI pretplate.

---

## 9. Merenje troškova, vremena i kvaliteta: Nanbeige protiv Claude Code-a

### 9.1 Benchmark set („ROJ-Bench“, 12 zadataka)

Isti zadaci, ista specifikacija, isti QA. Izvršava ih (a) Nanbeige preko OpenCode-a, (b) Claude Code samostalno.

| # | Tip | Primer |
|---|---|---|
| 1–4 | Nova komponenta po specifikaciji | `PriceList`, `OpeningHours`, `Gallery`, `FAQ` + JSON-LD |
| 5–6 | Konverzija | Relume JSX sekcija → parametrizovana Astro komponenta |
| 7–8 | Strana iz sitemap specifikacije | „Usluge“ i „Kontakt“ za dental šablon |
| 9 | Tema | `theme.yaml` → Tailwind `@theme` |
| 10 | Ispravka greške | Namerno pokvaren a11y/SEO problem |
| 11 | Sadržaj | Tekst za uslugu (sr-Latn), SEO meta |
| 12 | Test | Playwright test za kontakt formu |

### 9.2 Metrike (`metrics/runs.jsonl`, jedan red po pokušaju)

```json
{"task":"005","executor":"nanbeige|claude","attempt":1,"wall_s":412,"gpu_s":412,
 "tokens_in":48211,"tokens_out":9120,"cost_usd":0.11,"qa_pass":true,
 "qa_failed":[],"lighthouse":{"perf":97,"a11y":100,"seo":100},
 "review_score":4,"review_fixes_lines":6,"claude_review_tokens":5300}
```

- **Trošak:**
  - Nanbeige = `gpu_s × cena_po_s` + udeo vremena za start i idle + **Claude tokeni za spec i review.** Ovaj poslednji deo je skriven trošak i obavezno se računa.
  - Claude = tokeni iz Claude Code izveštaja o potrošnji (ili udeo vremena pretplate).
- **Vreme:** ukupno vreme do prihvaćenog rezultata, uključujući ponovne pokušaje i hladan start GPU-a.
- **Kvalitet:**
  - QA pass rate iz prvog pokušaja
  - broj pokušaja do prolaza
  - Claude review ocena 1–5 po rubrici (ispravnost, ponovna upotrebljivost, a11y, čitljivost)
  - broj linija koje Claude mora sam da ispravi
- **Ključni pokazatelj:** `cena po prihvaćenom zadatku` i `vreme po prihvaćenom zadatku`.

### 9.3 Pravilo odlučivanja

Nanbeige dobija tip zadatka ako, na najmanje 3 zadatka tog tipa, važi:
- QA pass@2 ≥ 80%,
- prosečna review ocena ≥ 3,5,
- **ukupna** cena po prihvaćenom zadatku (GPU + Claude review) ≤ 60% cene kada Claude radi sam.

U suprotnom taj tip zadatka radi Claude. Rezultati se prikazuju u maloj tabeli koju generiše skripta `scripts/report`.

---

## 10. Pilot: demo sajt stomatološke ordinacije

**Naziv:** „Dental Studio Demo“. Izmišljena ordinacija, izmišljena adresa i telefon (jasno označeni kao demo), bez ikakvih klijentskih podataka.

**Strane (Astro, sr-Latn + opciono en):**
1. **Početna**: HeroSplit, ServicesGrid (6 usluga), Benefits, TeamGrid (2–3 izmišljena doktora, ilustracije ili licencirane stock fotografije), Testimonials (jasno označeni kao primer), FAQ, BookingCTA.
2. **Usluge**: lista + podstrane za 3 usluge (implantati, estetska stomatologija, dečja stomatologija).
3. **Cenovnik**: PriceList.
4. **O nama / Tim**.
5. **Kontakt**: ContactBlock, OpeningHours, MapEmbed (na klik), ContactForm.
6. Pravne strane: Politika privatnosti, kolačići (šablon).

**Definicija gotovog:** sve QA kapije iz odeljka 8 su zelene, Lighthouse mobilni ≥ 90/95/95/95, JSON-LD `Dentist` je validan, sajt se build-uje i servira bez ikakvog AI servisa, a licence za sve slike su upisane u `assets.json`.

**Cilj pilota:** isti sajt dva puta. Jednom pretežno sa Nanbeige-om kao izvršiocem (Claude spec + review), jednom samo sa Claude Code-om. Rezultat je prvi stvarni red u tabeli iz odeljka 9.

---

## 11. Plan implementacije po fazama

| Faza | Sadržaj | Ko | Zahteva odobrenje | Procena |
|---|---|---|---|---|
| **0** | Ova analiza | Claude | — | ✔ gotovo |
| **1a** | Kreiranje repozitorijuma `roj-factory`, skeleton monorepa, Astro + Tailwind 4, QA skripte, CI. Bez GPU-a. | Claude | Kreiranje repozitorijuma; instalacija npm paketa u njemu | 1–2 dana |
| **1b** | `packages/ui` osnova + dental tema + `/_catalog`, uz prenos dizajn-sistemskih ideja iz Relume projekata (bez klijentskog sadržaja) | Claude | — | 2–3 dana |
| **1c** | GPU proof of concept: nalog kod provajdera, prepaid limit ($25), vLLM + Nanbeige FP8, test tool calling-a kroz OpenCode, skripte `gpu-up/down` i watchdog | Claude + vi | **Da: plaćeni resurs, instalacija OpenCode-a** | 0,5–1 dan, oko $5–10 GPU-a |
| **2** | `roj-exec`, ROJ-Bench (12 zadataka), merenja, izveštaj i odluka koji tipovi zadataka idu Nanbeige-u | Claude ⇄ Nanbeige | Da (GPU vreme) | 2–3 dana, oko $10–20 GPU-a |
| **3** | Pilot dental sajt (2 varijante), preview deploy | Claude ⇄ Nanbeige | Da (hosting / VPS vhost) | 3–5 dana |
| **4** | Ostali šabloni (frizer, manikir, apartmani, lokalne usluge), `new-site` generator, Git CMS (nivo 1), opciono MCP omotač oko `roj-exec` | Claude ⇄ Nanbeige | Po potrebi | 1–2 nedelje |

### 11.1 Odluke koje su potrebne od vas pre faze 1

1. Dodati **Borovu priču** u sesiju (samo čitanje) radi završetka odeljka 4.1.
2. Odobrenje za kreiranje privatnog repozitorijuma `roj-factory`.
3. Izbor GPU provajdera (preporuka: RunPod zbog per-second naplate i jednostavnog API-ja; alternativa Vast.ai ili Modal) i iznos prepaid limita.
4. Hosting gotovih sajtova: novi izolovani vhost na Hetzner VPS-u **ili** besplatni statički CDN.
5. Izvor slika za šablone: licencirani stock (Unsplash/Pexels licenca), AI-generisane ilustracije ili sopstvene fotografije.

### 11.2 Glavni rizici

| Rizik | Verovatnoća | Ublažavanje |
|---|---|---|
| Tool calling Nanbeige kroz vLLM i OpenCode je nestabilan | Srednja | Test u fazi 1c. Rezervni plan je diff režim (opcija B). |
| Benchmark tvrdnje proizvođača su prenaduvane | Srednja | ROJ-Bench pre bilo kakvog oslanjanja. Claude ostaje rezervni izvršilac. |
| GPU ostane upaljen (trošak) | Niska–srednja | Watchdog, `max-runtime`, prepaid limit bez automatske dopune. |
| Claude review troši više nego što Nanbeige uštedi | Srednja | Meri se eksplicitno (9.2). Nanbeige dobija samo isplative tipove zadataka. |
| Hladan start GPU-a (5–10 min) kod malih zadataka | Visoka | Zadaci se grupišu u sesije od 1–3 h. Težine su na network volume-u. |
| Nenamerno curenje klijentskog sadržaja u šablon | Niska | `assets.json` sa licencama + QA kapija. Šabloni sadrže samo demo sadržaj. |

---

## Izvori

- Nanbeige4.3-33B: [NVIDIA NeMo model coverage](https://docs.nvidia.com/nemo/automodel/model-coverage/large-language-models/nanbeige/Nanbeige4.3-33B), [MarkTechPost](https://www.marktechpost.com/2026/10/25/nanbeige-releases-nanbeige4-3-33b-open-agentic-coding-model/), [Raschka LLM Architecture Gallery](https://sebastianraschka.com/llm-architecture-gallery/models/nanbeige-4-3-33b/), [Artificial Analysis – provajderi](https://artificialanalysis.ai/models/nanbeige4-3-33b/providers), [LLM Reference](https://www.llmreference.com/model/nanbeige4.3-33b)
- OpenCode provajderi: [opencode.ai/docs/providers](https://opencode.ai/docs/providers), [Configure local LLM with OpenCode](https://dev.to/tobrun/configure-local-llm-with-opencode-1gdb), [LiteLLM – OpenCode integracija](https://docs.litellm.ai/docs/tutorials/opencode_integration)
- GPU cene: [RunPod pricing](https://www.runpod.io/pricing), [RunPod serverless pricing](https://www.runpod.io/serverless/gpu-pricing), [RunPod pricing change, sept. 2026](https://pricingsaas.com/companies/runpod/diffs/2026W37), [Modal – L40S cena](https://modal.com/blog/nvidia-l40s-price-article)
