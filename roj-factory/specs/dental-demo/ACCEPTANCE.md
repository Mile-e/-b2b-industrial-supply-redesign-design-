# Dental Studio Demo – kriterijumi prihvatanja

Verzija je **prihvaćena** kada:
1. `bash scripts/qa.sh sites/<verzija>` završi sa „SVE KAPIJE PROŠLE“ (sve automatske kapije ispod), **i**
2. ručni pregled (Claude + naručilac) prema [`docs/REVIEW_RUBRIC.md`](../../docs/REVIEW_RUBRIC.md) nema nijednu ocenu ispod 3, **i**
3. nema kršenja pravila iz SPEC.md §7 (izmišljene recenzije, kvalifikacije, medicinske tvrdnje, resursi trećih strana).

Lighthouse je samo jedna od kapija. Visok Lighthouse rezultat **ne** znači da je sajt prihvaćen.

## Automatske kapije (`scripts/qa.sh`)

| Kapija | Alat | Šta proverava | Prag |
|---|---|---|---|
| `build` | `astro check && astro build` | TypeScript i validacija sadržaja (Zod), build | 0 grešaka |
| `static` | `qa/static-check.mjs` | sitemap sa svim rutama, `robots.txt` sa `Sitemap:`, `404.html`, sve rute postoje; `_headers` sa CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy i zaštitom od frame-ovanja, bez `unsafe-eval`; svi interni linkovi i resursi postoje; JS ≤ 60 KB po strani; svaka slika ≤ 400 KB; bez resursa trećih strana; bez „lorem“, „TODO“, „undefined“; bez tajni u `src/` i `dist/` | 0 grešaka |
| `html` | `html-validate` (`.htmlvalidate.json`) | validan i pristupačan HTML (npr. `&nbsp;` u telefonu, eksplicitni `type` na input poljima) | 0 grešaka |
| `e2e` | Playwright, desktop 1280 px i Pixel 7 | vidi tabelu ispod | 100% |
| `audit` | `npm audit --omit=dev --audit-level=high` | ranjive zavisnosti | 0 high/critical |
| `lighthouse` | Lighthouse 13, mobilni profil, 5 glavnih strana | Performance / Accessibility / Best Practices / SEO | ≥ 90 / 95 / 95 / 95 |
| `config-swap` | isti E2E na build-u sa `fixtures/alt-client/` | naziv, telefon, adresa, boje, fontovi, šablon naslova, URL, broj usluga i cene drugog klijenta, **bez izmene koda** | 100% |

### E2E provere (`qa/tests/*.spec.ts`), na svim rutama, desktop i mobilno

- HTTP 200, bez grešaka u konzoli, **bez ijednog zahteva ka trećoj strani**.
- `lang`, jedinstven `title` sa nazivom firme, `description` 50–160 znakova, apsolutni `canonical`, `og:title`, apsolutni `og:image`, `viewport`, tačno jedan `h1`.
- Zaglavlje sadrži naziv i sve stavke navigacije; vidljiv `[data-demo-notice]`; `tel:` link; podnožje sa adresom i linkom na politiku privatnosti.
- Nema horizontalnog skrola.
- Sve slike imaju `alt`, `width` i `height`.
- axe (WCAG 2.0/2.1/2.2 A i AA): 0 „serious“ i „critical“ nalaza.
- Mobilni meni: `[data-menu-toggle]` menja `aria-expanded`, a svi linkovi postaju vidljivi.
- Tema: `--color-primary` na `:root` jednak je konfiguraciji; font `h1` i `body` iz konfiguracije.
- Sadržaj: hero naslov, prednosti, FAQ; sve usluge kao `[data-service]` sa linkom i stranom detalja; sve stavke cenovnika kao `[data-price-item]` sa tačnom cenom i napomenom; adresa, radno vreme, e-mail i telefon na kontakt strani.
- JSON-LD: čvor tipa `schemaType` sa tačnim nazivom, telefonom i adresom; **bez `aggregateRating` i `Review`**.
- Forma: polja sa labelama, `type="tel"`, sve usluge u `<select>`, obavezna saglasnost; prazna forma se ne šalje; ispravna prikazuje `demoSuccess` u `[data-booking-result]`; **nijedan ne-GET zahtev**.
- 404 strana vraća status 404, ima `h1` i link ka početnoj.

## Ručni pregled (ne može se automatizovati)

Ocenjuje se po rubrici 1–5 (`docs/REVIEW_RUBRIC.md`), slepo (oznake X i Y, `qa/screenshots.mjs`):
vizuelni kvalitet, mobilni prikaz, originalnost, kvalitet teksta i tipografije, kvalitet izvornog koda (ponovna upotrebljivost, čitljivost, odsustvo hardkodovanih podataka), ispravnost funkcionalnosti na stvarnom telefonu.

## Testne oznake (ugovor između specifikacije i testova)

| Selektor | Gde |
|---|---|
| `[data-demo-notice]` | svaka strana kada je `site.demo` |
| `[data-menu-toggle]` (+ `aria-expanded`, `aria-controls`) | zaglavlje, mobilno |
| `[data-service="<slug>"]` | `/usluge/` |
| `[data-price-item]` | `/cenovnik/`, jedan po stavci |
| `[data-opening-hours]` | `/kontakt/` |
| `form[data-booking-form]`, `[data-booking-result]` | `/kontakt/` |
| `[data-faq]` | `/` |
