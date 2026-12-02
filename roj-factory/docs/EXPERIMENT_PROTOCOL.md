# Protokol uporednog testa: verzija A i verzija B

## Pitanje na koje odgovaramo

Da li Nanbeige4.3-33B, kao izvršni programer pod rukovodstvom Claude Code-a, daje **isti ili bolji kvalitet za manju ukupnu cenu i u prihvatljivom vremenu** od Claude Code-a koji radi sam?

## Pravičnost: šta je isto za obe verzije

| Stavka | Pravilo |
|---|---|
| Specifikacija | `specs/dental-demo/SPEC.md` i `ACCEPTANCE.md`, zamrznuti git tagom `pilot-spec-v1` pre početka |
| Sadržaj i fotografije | isti `content/*.json` i isti `public/images/*` (iz manifesta) |
| Polazni kod | isti `starter/` (`scripts/new-site.sh dental-demo dental-demo-a` / `-b`) |
| Testovi | isti `scripts/qa.sh`; QA kod se ne menja tokom eksperimenta (izuzetak: dokazana greška u testu, ispravka važi za obe verzije i beleži se) |
| Claude | isti model i podešavanja (Claude Code, isti nivo effort-a) |
| Vremenski okvir | najviše 8 h rada po verziji; ko ne završi, prijavljuje se stanje u tom trenutku |
| Dizajn | isti, unapred odobren `DESIGN_BRIEF.md` i prototipovi; ocenjuje se i vernost briefu |
| Izvršno okruženje (B) | izvršni agent isključivo u Docker sandbox-u (`docs/SECURITY.md`); model se bira profilom (`docs/EXECUTORS.md`) |
| Izolacija | svaka verzija u **posebnoj Claude Code sesiji**, na sopstvenoj grani (`pilot/a`, `pilot/b`) od istog commit-a; sesija ne čita direktorijum druge verzije |

**Redosled: prvo B, pa A.** B je neizvesnija i košta novac. Ako probni test (faza 1c) ili prvi zadaci pokažu da Nanbeige ne radi, staje se ranije i štedi se budžet. Prednost znanja koju A dobija time što ide druga ublažava se tako što A radi u novoj sesiji, bez pristupa grani `pilot/b`.

## Uloge

- **Verzija A:** Claude Code sam projektuje, programira i testira.
- **Verzija B:** Claude Code razbija posao na zadatke (`specs/dental-demo/tasks/B-NNN.md`), pokreće `scripts/roj-exec`, pregleda patch, primenjuje ga ili vraća sa komentarom. Claude **sme** sam da ispravi sitnice (≤ 10 linija po zadatku), ali svaka takva ispravka se beleži kao `fix`. Ako Claude preuzme ceo zadatak jer Nanbeige nije uspeo posle 3 pokušaja, to se beleži kao `takeover`.
- **Naručilac (čovek):** pregleda međurezultate i daje slepe ocene. Vreme se beleži.

## Merenja (sve u `metrics/events.jsonl`, zbir preko `npm run metrics -- report`)

| Metrika | Kako se meri | Komanda |
|---|---|---|
| Ukupno vreme izrade | `start` → `end` po verziji (zid-sat) | `metrics start/end --version A` |
| Claude tokeni i trošak | zbir `usage` iz Claude Code transkripata u periodu verzije, po API ceni (`metrics/prices.json`) | `metrics claude --version A` |
| GPU trošak | trajanje poda × cena po satu (beleži `gpu/runpod.sh down`) | automatski |
| API trošak (ako se pojavi provajder) | tokeni iz odgovora × cena | automatski u `roj-exec` (tokeni) |
| Tokeni izvršioca | razlika vLLM brojača (`/metrics`) pre i posle zadatka | automatski u `roj-exec` |
| Neuspeli pokušaji | `failedAttempts` po zadatku | automatski u `roj-exec` |
| Potrebne ispravke | ispravke koje je tražio pregled (Claude ili čovek) | `metrics fix --version B --note "..."` |
| Vreme ljudske kontrole | minuti po sesiji pregleda | `metrics human --version B --minutes 15` |
| Vizuelni kvalitet | slepe ocene 1–5 po rubrici | `qa/screenshots.mjs` + `metrics visual` |
| Automatski testovi | rezultat poslednjeg `qa.sh` | `metrics qa --version A --summary runs/qa/.../summary.json` |
| Ostanak u budžetu | `budget status` | `npm run budget` |

**Skriveni trošak koji se obavezno računa:** u verziji B Claude troši tokene na pisanje zadataka i pregled patch-eva. Ukupan trošak verzije B = GPU (ili API) + Claude tokeni + ljudsko vreme.

## Pravilo odlučivanja

Nanbeige „donosi poslovnu korist“ ako važi **sve** od sledećeg:
1. Verzija B prolazi sve automatske kapije.
2. Prosečne slepe ocene verzije B nisu niže od verzije A za više od 0,5 ni po jednom kriterijumu.
3. Ukupan novčani trošak B ≤ 60% troška A (Claude + GPU/API).
4. Ljudsko vreme za B ≤ 1,25 × ljudsko vreme za A.
5. Ukupno vreme izrade B ≤ 2 × A. B sme biti sporija, jer ne zahteva aktivno prisustvo.

Ako neki uslov nije ispunjen, Nanbeige se ne koristi za ovaj tip posla. Platforma (šabloni, komponente, QA, merenje) ostaje i spremna je za drugog izvršnog agenta.

## Tok rada

1. **Dizajn:** Claude izrađuje `DESIGN_BRIEF.md` i prototipove početne i kontakt strane (390 i 1440 px). Naručilac ih odobrava (ACCEPTANCE.md, „Dizajn pre izrade“). Vreme i tokeni za ovaj korak beleže se posebno (`--version D`) i ne pripisuju se ni A ni B.
2. **Fotografije:** zamena privremenih slika profesionalnim fotografijama sa licencom (`assets/manifest.json`) pre oba pokretanja.
3. `git tag pilot-spec-v1` na zamrznutom briefu, specifikaciji, fotografijama, QA i starteru.
4. **B:** nova sesija → `metrics start --version B` → faza 1c (probni test GPU-a, ako nije urađen) → zadaci → `qa.sh` → `metrics end` → `metrics claude` → GPU `down` → `runpod.sh audit`.
5. **A:** nova sesija → `metrics start --version A` → izrada → `qa.sh` → `metrics end` → `metrics claude`.
6. Preview objava obe verzije na Cloudflare Pages (`noindex`).
7. Slepo ocenjivanje → otvaranje ključa → `metrics report` → izveštaj `docs/PILOT_RESULTS.md`.
