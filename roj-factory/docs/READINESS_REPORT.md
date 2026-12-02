# Izveštaj o spremnosti za eksperiment (faza 1, koraci 1–7)

Datum: 2. decembar 2026.
**Nijedan plaćeni resurs nije kreiran. OpenCode nije instaliran. GPU nije pokrenut.** Radulović GI, Borova priča, Hetzner i produkcijski servisi nisu dirani.

## Sažetak

| # | Korak | Status |
|---|---|---|
| 1 | Privatni repozitorijum `roj-factory` | ⚠ **Blokirano:** GitHub pristup ove sesije nema pravo da kreira repozitorijume (HTTP 403). Kod je privremeno u folderu `roj-factory/` na grani `claude/roj-website-factory-analysis-lm0ldb` i prenosi se sa istorijom čim repozitorijum postoji |
| 2 | Struktura projekta i dokumentacija | ✔ |
| 3 | Zajednička specifikacija demo sajta | ✔ `specs/dental-demo/SPEC.md`, `ACCEPTANCE.md`, sadržaj, alternativni klijent, manifest fotografija |
| 4 | Testiranje i merenje troškova | ✔ 7 QA kapija, merenje Claude tokena iz transkripata, GPU budžet, slepo ocenjivanje |
| 5 | API i GPU opcije | ✔ `docs/INFRA_OPTIONS.md`: gotov API **trenutno ne postoji**, preporuka je RunPod L40S + zvanični INT8 |
| 6 | `roj-exec` i bezbednosna ograničenja | ✔ testirano testnim izvršiocem. ☐ Stvarni OpenCode čeka odobrenje |
| 7 | Izveštaj o spremnosti | ✔ ovaj dokument |

**Spremno za eksperiment:** da, posle 4 odluke naručioca (odeljak 4). Procena ukupnog GPU troška: **~9–12,5 USD** od 25 USD. Tvrdi stop je na 20 USD.

## 1. Šta je provereno (dokazi)

| Provera | Rezultat |
|---|---|
| Starter build (`astro check && astro build`) | ✔ 0 grešaka |
| QA na referentnoj implementaciji (`qa/selftest`) | ✔ **sve kapije prošle**: build 4 s, static, html, e2e (desktop + mobilni) 31 s, audit, Lighthouse 32 s (početna: Perf 99, A11y 100, BP 96, SEO 100), config-swap 31 s |
| QA na praznom starteru (negativna kontrola) | ✔ pada kako treba: 124 E2E i 25 statičkih grešaka. Testovi nisu „uvek zeleni“ |
| Test zamene konfiguracije | ✔ isti kod sa drugim klijentom (naziv, telefon, adresa, boje, fontovi, URL, 4 usluge, druge cene) prolazi ceo E2E |
| QA je hvatao stvarne propuste | ✔ u prvoj rundi referentne implementacije pronađeni su: premale dodirne površine (axe `target-size`), telefon bez `&nbsp;`, input bez `type` |
| `roj-exec`, ispravan zadatak | ✔ 1 pokušaj, patch od 4 linije, original netaknut |
| `roj-exec`, pokvaren build | ✔ 3 pokušaja sa povratnom informacijom, pa stop. Zabeleženo 3 neuspela pokušaja |
| `roj-exec`, izmena zabranjenog fajla | ✔ čuvar putanja odbio ceo patch (`astro.config.mjs`) |
| Izolacija okruženja | ✔ `FAKE_TOKEN`, `GH_TOKEN`, `~/.ssh` i git remote nisu vidljivi izvršiocu |
| `runpod.sh up` bez `--confirm` | ✔ odbijeno. `plan` prikazuje tačan zahtev bez API poziva |
| Merenje Claude tokena | ✔ radi na stvarnom transkriptu. Faza 1 do sada: **~5,7 USD** po API ceni Opus 5.5 (pri pretplati se ne plaća po tokenu) |
| Slepi snimci ekrana | ✔ 5 strana × 2 širine × 2 verzije, nasumične oznake X i Y |

## 2. Poznata ograničenja i šta se proverava u fazi 1c

1. **Tool calling Nanbeige → vLLM → OpenCode.** Zvanični model card i jedan zajednički repozitorijum se ne slažu oko parsera. Prvi korak faze 1c je `scripts/gpu/smoke.sh`: potrebno je ≥ 4/5 ispravnih poziva.
2. **RunPod REST polja** (`gpuTypeIds`, `dockerStartCmd` ...) i **format OpenCode dozvola** nisu provereni u živoj dokumentaciji, jer ova cloud sesija ne može da pristupi docs.runpod.io i huggingface.co. Proveravaju se na početku faze 1c, pre `up --confirm`.
3. **Izolacija na nivou mreže** nije kernelska. Agent je ograničen dozvolama OpenCode-a, praznim okruženjem i pregledom patch-a. Docker ili bubblewrap su opcija za fazu 4.
4. **Fotografije** su trenutno privremene slike (siva podloga sa natpisom „PRIVREMENA SLIKA“). Obe verzije moraju dobiti iste finalne slike pre početka eksperimenta.
5. Merenje Claude troška pretpostavlja API cene. Kod pretplate to je „API ekvivalent“, korektan za poređenje, ali nije stvarni račun.

## 3. Plan faze 1c: probni test GPU-a (najviše 1,5 h, ~2 USD)

| Korak | Komanda | Go/no-go |
|---|---|---|
| 0 | Ponovna provera API provajdera (5 min, INFRA_OPTIONS §1) | Ako postoji pouzdan API, GPU se preskače |
| 1 | `scripts/gpu/runpod.sh plan` → `up --confirm` → `watchdog.sh &` | Model je dostupan na `/v1/models` za ≤ 20 min, inače `down` |
| 2 | `scripts/gpu/smoke.sh` | tool calling ≥ 4/5, ≥ 15 tok/s, ispravan srpski |
| 3 | Instalacija OpenCode-a (fiksna verzija), stvarni zadatak `EX-001` kroz `roj-exec` | prolaz u ≤ 2 pokušaja, bez kršenja dozvola |
| 4 | `runpod.sh down` → `runpod.sh audit` | nula aktivnih resursa |

Ako bilo koji korak padne: stop, izveštaj, i odluka da li vredi probati rezervni plan (diff režim, drugi parser, zajednički FP8) ili se Nanbeige odbacuje. Platforma ostaje za drugog izvršnog agenta.

## 4. Potrebne odluke i radnje naručioca

1. **Repozitorijum:** napravite prazan privatni repozitorijum `roj-factory` na GitHub-u (bez README-a) i dajte Claude GitHub aplikaciji pristup (claude.ai → Settings → Connectors → GitHub). Zatim ga dodajem u sesiju i prenosim `roj-factory/` sa kompletnom istorijom (`git subtree split`).
2. **Fotografije za demo:** izaberite jedno:
   (a) licencirane fotografije (Unsplash ili Pexels licenca, besplatna komercijalna upotreba, izvor upisan u manifest);
   (b) AI generisane fotografije: navedite alat i ko ih generiše.
   Spisak 11 kadrova je u `specs/dental-demo/assets/manifest.json`.
3. **RunPod nalog** (kada odobrite fazu 1c):
   - prepaid kredit 25 USD i **automatska dopuna isključena**;
   - API ključ dostupan kao promenljiva okruženja `RUNPOD_API_KEY` na kontrolnoj mašini, nikad u repozitorijumu ili četu.
4. **Gde radi kontrola verzije B:**
   - **Preporuka:** Claude Code na vašem računaru. Potrebni su Node 22, `jq` i `curl`, a OpenCode se instalira tek uz vaše odobrenje.
   - Alternativa: ova cloud sesija, ali tada je za svaki novi pod potrebno odobriti mrežni pristup `rest.runpod.io` i `<pod-id>-8000.proxy.runpod.net`, jer se džoker domeni ne mogu dozvoliti.

Posle tačaka 1–2 mogu odmah da zamrznem specifikaciju (`pilot-spec-v1`). Posle tačaka 3–4 i vašeg **posebnog odobrenja za GPU** pokrećem fazu 1c.

## 5. Šta nije urađeno namerno

- Nijedna verzija demo sajta još nije napravljena. Obe počinju od istog startera, posle zamrzavanja specifikacije i fotografija, prema `docs/EXPERIMENT_PROTOCOL.md` (prvo B, pa A, u odvojenim sesijama).
- Cloudflare Pages nije povezan. Uputstvo je u `docs/DEPLOY_CLOUDFLARE.md`, a povezivanje radi naručilac kada sajtovi postoje.
- Borova priča: analiza kada repozitorijum bude dostupan (samo čitanje).
