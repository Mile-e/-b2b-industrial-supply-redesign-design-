# ROJ CATALOG — Analiza (FAZA 0, samo čitanje)

**Datum:** 1. 12. 2026.
**Status:** nacrt za odobrenje — ništa nije izgrađeno, instalirano ni objavljeno.
**Obim:** procena sopstvene B2B katalog platforme koju Roj Digital prodaje veleprodajama i distributerima. Radulović GI ostaje na Webflow-u i služi samo kao tehnički uzor (šema, tok upita, automatizacije). Nijedan Igorov sadržaj (tekstovi, fotografije, logo, brend, artikli) ne ulazi u šablon.

---

## 0. Sažetak (TL;DR)

| Pitanje | Odgovor |
|---|---|
| Stek | **Next.js + TypeScript + Payload CMS 3 + PostgreSQL 16 + Cloudflare R2 + Docker** — prihvatljiv, uz dve izmene: (1) bez Meilisearch-a u prvoj fazi, (2) Payload i sajt u **jednoj** Next.js aplikaciji (jedan kontejner po klijentu). |
| Pretraga do 100.000 artikala | **PostgreSQL je dovoljan**: `tsvector` (konfiguracija `simple`) + `pg_trgm` + sopstvena normalizacija srpskih slova (`unaccent` sa dodatim pravilom `đ→dj`, ćirilica→latinica). Meilisearch tek kad se pojavi konkretan okidač (vidi §3.4). |
| Model za 1–5 klijenata | **Hibrid:** jedna baza koda, jedna Docker slika, **zaseban kontejner i zasebna baza po klijentu** na jednom zajedničkom PostgreSQL serveru i jednom VPS-u. Prelazak na pravi multi-tenant tek iznad ~15–20 klijenata. |
| Trošak infrastrukture po klijentu | ~**3–6 € mesečno** (za 3–5 klijenata na jednom VPS-u), uključujući skladište i backup. |
| MVP | Katalog + kategorije + brendovi + pretraga/filteri + stranica proizvoda + korpa upita (email + webhook) + CSV/Excel uvoz sa mapiranjem + podešavanja izgleda iz admin panela + skripta za novog klijenta. |
| Realno trajanje do MVP-a | **~12–16 nedelja kalendarski** uz tvojih 3–5 h nedeljno (uglavnom odobravanje); ~130–170 h ukupnog razvojnog rada. |
| Prvo što pravim | Model podataka + uvoz CSV-a + katalog/pretraga na 100k sintetičkih artikala. To je istovremeno i tehnički rizik i "demo koji se prodaje". |

---

## 1. Kontekst i izvori

**Pročitano:**
- Repozitorijum `-b2b-industrial-supply-redesign-design-`: Next.js 15 + React 19 + Tailwind 4 izvoz iz Relume-a (stranice: početna, katalog/kategorija, proizvod, upit, o nama), `reference/` (DESIGN.md tokeni, sitemap.md, slike, fontovi).
- **CLAUDE.md ne postoji** ni u repozitorijumu ni drugde na mašini. Dokumentacija projekta radulovicgi.rs (VPS, n8n workflow-i, odluke) nije dostupna u ovoj sesiji — vidi §14 (nedostajući pristupi).
- Webflow sajt `6a2f9ad426d1fb1e881b349c` preko Webflow MCP, **isključivo read-only pozivi** (get_site, list_pages, get_collection_list/details, list_collection_items sa limit=1 radi brojanja, list_forms, get_site_freeform_code, get_registered_scripts, get_site_scripts).
- Sajt `69c6abfb3c7f3dcca2fbe2e7` **nije ni čitan** (nije bio potreban).

**Napomena:** `6a2f9ad426d1fb1e881b349c` je „Copy of RADULOVIĆGI CO. D.O.O.“ — kopija bez custom domena, jedan jezik (srpski, `sr`), poslednje objavljivanje 17. 11. 2026.

---

## 2. Zadatak 1 — Mapa Webflow sajta (samo šema, bez sadržaja)

### 2.1 Kolekcije

**`Proizvodi`** — 2.108 stavki (od 20.000 dozvoljenih na Premium planu)

| Polje (slug) | Tip | Zapažanje za Roj Catalog |
|---|---|---|
| `name`, `slug` | PlainText (obavezno) | standard |
| `sku-id` | PlainText | treba **jedinstveni indeks** + normalizovan oblik za pretragu |
| `kategorija`, `podkategorija` | PlainText | dupliraju `kategorija-ref` — dug iz migracije |
| `kategorija-ref` | Reference → Kategorije | ispravan pristup; u Roj Catalog jedina istina |
| `grupa-filter` | PlainText | ručno izvedena grupa za filter → u Roj Catalog to su **atributi/facete** |
| `brend` | PlainText | treba posebna kolekcija `brands` sa relacijom |
| `opis` | RichText | ok |
| `tehnicki-podaci` | PlainText (višelinijski) | treba **strukturirani atributi** (ključ/vrednost/jedinica) — preduslov za filtere po specifikacijama |
| `primena`, `meta-opis` | PlainText | ok (`meta-opis` → SEO grupa) |
| `cena` | **PlainText** | treba numerički tip (`numeric(12,2)`) + valuta + zastavica vidljivosti |
| `slika` (Image), `slika-url` (PlainText), `galerija` (MultiImage) | | dupla istina za sliku; u Roj Catalog jedna `media` relacija + spoljni URL samo kao izvor uvoza |
| `istaknuto`, `istaknuto-na-pocetnoj` (Switch), `segment-na-pocetnoj` (Option) | | tri različita mehanizma za „istaknuto“ → u Roj Catalog to rešavaju **sekcije početne strane** koje biraju artikle (ručno ili pravilom) |

**`Kategorije`** — 10 stavki: `name`, `slug`, `brendovi` (PlainText, izvedeno), `broj-artikala` (Number, ručno), `ikona` (Image), `url-stranice` (Link, ručno sinhronizovan sa navigacijom na „tri mesta“), `redosled` (Number), `uvod` (PlainText).
Pouke: hijerarhija ne postoji (podkategorije su tekst), broj artikala i brendovi se održavaju ručno, navigacija je duplirana na tri mesta.

### 2.2 Stranice (24)

- **Javne:** Home, Katalog, Brendovi, O nama, Kontakt, Reference, Politika privatnosti, Uslovi korišćenja, Politika kolačića, 404, Password.
- **CMS šabloni:** `/proizvodi/{slug}`, `/kategorije/{slug}`.
- **Draft/demo:** statične stranice kategorija (Električni alati, Ležajevi, Vijci, Ručni alati), BOM kalkulator, v2 demo stranice (početna, kategorija, proizvod, upit), „Katalog (stari)“, Style Guide.
- SEO naslovi/opisi postoje na svim stranicama; šabloni koriste CMS polja u meta naslovu i OG slici — dobar uzor.

### 2.3 Korpa upita (kako radi danas)

- Sav kod je u **freeform head (~25 KB CSS) i footer (~19 KB HTML+JS)** bloku sajta.
- Stanje korpe: `localStorage` (jedan ključ, lista `{name, sku, qty}`).
- Javni API na stranici: `window.RG.addToInquiry(name, sku)` — dugmad na karticama ga pozivaju.
- UI: bočni „drawer“ sa značkom u navbaru, izmena količina, validacija polja ispod polja, fokus zarobljen u dijalogu (a11y rad iz „Koraka 10“).
- Slanje: `fetch POST` JSON `{ime, firma, telefon, email, proizvodi[]}` direktno na **n8n webhook** na roj.digital domenu. Na grešku (4xx/5xx) lista ostaje sačuvana — dobro rešeno.
- **Nema zaštite od spama** (nema honeypot polja, captcha ni ograničenja učestalosti), a webhook adresa je javno vidljiva u izvoru stranice. → u Roj Catalog upit ide **na sopstveni backend**, nikad direktno na n8n.
- Webflow forme (6): Kontakt forma (ime, prezime, email, telefon, vrsta upita, poruka, checkbox) + ostaci Relume šablona („Email Form“ sa generičkim poljima) — upiti ne idu kroz Webflow forme.

### 2.4 Ostali custom kod

- **19 registrovanih skripti**, primenjene 4 na nivou sajta (nav pretraga, navbar fix, mobilni nav fix, analitika hostovana na `n8n.roj.digital/search-api/...`). Većina ostalih su „…fix“ zakrpe (layout, CTA, thumbnail, hero, logo grid).
- Finsweet Attributes (List) za filtriranje/pretragu na klijentu.
- Viber/telefon dugmad, „Hoffmann“ levi sidebar za navigaciju, dizajn tokeni kao CSS varijable u head bloku.
- Postoji sopstveni **search-api** servis iza n8n domena — znači da je pretraga već izmeštena van Webflow-a. To potvrđuje potrebu za serverskom pretragom u Roj Catalog-u.

### 2.5 Tabela: šta je korisno kao koncept, a šta se pravi ispočetka

Webflow izvoz koda ne sadrži CMS stavke, forme ni pretragu, a embed kod iz CMS polja se gubi — zato se **ništa ne prenosi kao kod**, samo kao ideja.

| Element | Uzeti kao koncept | Pravi se ispočetka | Napomena |
|---|---|---|---|
| Šema proizvoda (SKU, brend, kategorija, opis, galerija, SEO) | ✅ | ✅ | normalizovati (§2.1) |
| Kategorije + redosled + uvod + ikona | ✅ | ✅ | dodati hijerarhiju (parent) |
| Brendovi kao stranica | ✅ | ✅ | posebna kolekcija |
| Facetni filter (`grupa-filter`) | ✅ ideja | ✅ | atributi + facete u bazi |
| Korpa upita: localStorage, drawer, `{name, sku, qty}`, čuvanje liste na grešku | ✅ | ✅ (React komponenta) | API `addToInquiry` ostaje kao ideja |
| Slanje direktno na n8n webhook | ❌ | — | zamenjuje se sopstvenim `/api/inquiry` + red za obaveštenja |
| Finsweet filtriranje na klijentu | ❌ | — | ne skalira na 50–100k; server-side filtri |
| Zakrpe (`*fix` skripte) | ❌ | — | posledica ograničenja Webflow-a |
| Dizajn tokeni kao CSS varijable | ✅ | ✅ | osnova teme po klijentu (§5) |
| SEO šabloni sa CMS poljima, OG slike | ✅ | ✅ | `generateMetadata` u Next.js |
| Pravne stranice (privatnost, kolačići, uslovi) | ✅ struktura | ✅ generički tekst | sadržaj klijenta, ne Igorov |
| A11y odluke iz „Koraka 10“ (kontrast, 44×44 zone, fokus) | ✅ | ✅ | ugraditi kao standard |
| BOM kalkulator / brzi unos po SKU | ✅ ideja | kasnije | dobar diferencijator, ne MVP |
| Analitika na search-api | ✅ ideja | opciono | Plausible/Umami ili sopstveni brojač pretraga |
| Relume Next.js izvoz u ovom repozitorijumu | ⚠️ | — | može kao vizuelna inspiracija, ali je dizajniran za jednog klijenta; teme za Roj Catalog se prave iznova |

---

## 3. Stek — procena

### 3.1 Predloženi stek, stavku po stavku

| Komponenta | Ocena | Komentar |
|---|---|---|
| **Next.js + TypeScript** | ✅ | SSR/ISR za SEO kataloga, jedan jezik za front i back. |
| **Payload CMS 3** | ✅ uz opreznost | Radi *unutar* Next.js aplikacije (jedan proces, jedan kontejner), daje admin panel, uloge, upload, „globals“ za podešavanja, Postgres adapter (Drizzle), migracije. Rizik: brz tempo izmena između verzija → **zaključati verzije** i ažurirati planski. |
| **PostgreSQL 16** | ✅ | Pokriva i katalog i pretragu do 100k. |
| **Cloudflare R2** | ✅ | Bez naplate izlaznog saobraćaja, ~0,015 $/GB-mesec, prvih 10 GB besplatno. Payload ima S3-kompatibilan storage adapter. Slike servirati kroz Cloudflare (keš) uz `next/image` ili unapred generisane varijante. |
| **Docker** | ✅ | Jedna slika za sve klijente, `docker compose` po klijentu. |
| Reverse proxy | dodatak | **Caddy** (automatski TLS za `*.rojcatalog.rs` i custom domene) — jednostavniji od nginx+certbot. |
| Pozadinski poslovi | dodatak | Payload Jobs Queue (u bazi) za uvoz, zakazano ažuriranje i obaveštenja — bez Redis-a. |

### 3.2 Jednostavnije/jeftinije alternative (razmotreno)

| Alternativa | Zašto ne (za sada) |
|---|---|
| Ostati na Webflow-u po klijentu | ~25–40 $/mes po klijentu samo hosting, limit CMS stavki, pretraga i filteri na klijentu ne skaliraju, svaka izmena = ručni rad u Designer-u. Ne može da se prodaje kao proizvod. |
| Medusa / Saleor / Sylius (e-commerce) | Previše za katalog bez plaćanja; teže za prilagođavanje i održavanje. |
| Directus ili Strapi + odvojen Next.js | Dva servisa po klijentu umesto jednog → više RAM-a i održavanja. Payload u istom procesu je jeftiniji. |
| SQLite po klijentu | Najjeftinije, ali slabiji full-text na srpskom, teža konkurentna upisivanja pri uvozu i bez `pg_trgm`. Postgres nije skup. |
| Supabase/Neon kao baza | Dobar za start, ali trošak raste po projektu; vlastiti Postgres na VPS-u je jeftiniji za 1–15 klijenata. Opcija za backup/DR, ne za primarnu bazu. |

**Zaključak:** predloženi stek je razuman; najveća ušteda je **jedan kontejner po klijentu (Next+Payload zajedno)** i **zajednički Postgres server** umesto Postgres kontejnera po klijentu.

### 3.3 Pretraga u PostgreSQL-u (do 100.000 artikala)

**Šta je potrebno:**
1. **Normalizacija teksta (srpski):** funkcija `rc_normalize(text)` koja radi `lower()` → ćirilica u latinicu → `unaccent` sa prilagođenim pravilima (`č,ć→c`, `š→s`, `ž→z`, **`đ→dj`** — podrazumevani `unaccent` daje `d`, što lomi „đubrivo“/„djubrivo“). Isti izraz se koristi i nad podacima i nad upitom. Funkcija mora biti `IMMUTABLE` da bi se indeksirala.
2. **`tsvector` (konfiguracija `simple`)** — Postgres nema srpski stemer; `simple` + prefiks upit (`:*`) pokriva pretragu dok korisnik kuca. Težine: naziv (A), SKU/brend (A), kategorija (B), opis/atributi (C). Kolona `GENERATED ALWAYS AS ... STORED` + **GIN** indeks.
3. **`pg_trgm`** — GIN trigram indeks nad normalizovanim nazivom i SKU-om za greške u kucanju („makta“ → „makita“) i delimične šifre.
4. **SKU kao posebna putanja:** normalizovan SKU bez razmaka/crtica/tačaka (`6204-2RS` = `62042rs`), B-tree indeks za tačno podudaranje i `text_pattern_ops` za prefiks. Tačno podudaranje SKU-a uvek ide na vrh rezultata.
5. **Rangiranje:** `ts_rank_cd` + `similarity()` + boost za tačan SKU i dostupnost na lageru.
6. **Facete:** brendovi, kategorije, atributi — `COUNT(*) ... GROUP BY` nad filtriranim skupom. Na 100k sa indeksima očekivano 20–80 ms. Ako ne bude dovoljno: materijalizovani pogled sa brojevima po kategoriji ili keš u memoriji aplikacije (invalidacija posle uvoza).

**Procena performansi (pre testa):** na 100k redova i VPS-u sa 2–4 vCPU, kombinovani FTS + trigram upit sa sortiranjem i limitom 24 tipično 10–60 ms; facete 20–80 ms. Ovo mora potvrditi test iz §10.

### 3.4 Kada uvesti Meilisearch (konkretni okidači)

Samo ako se ispuni bar jedan uslov:
- p95 pretrage > 150 ms posle optimizacije indeksa na realnom setu;
- klijent sa > 300.000 artikala ili više jezika sa stemovanjem;
- zahtev za sinonimima/„did you mean“ na nivou koji `pg_trgm` + tabela sinonima ne može da isporuči;
- potreba za pretragom „dok kucaš“ sa < 30 ms pod opterećenjem (> 50 istovremenih korisnika).

Arhitektura to dozvoljava bez prepravke: pretraga ide kroz jedan interfejs (`SearchProvider`) sa implementacijom `PostgresSearch`; `MeiliSearch` bi bio druga implementacija + sinhronizacija preko Payload hook-ova.

---

## 4. Zadatak 2 — Model: zasebna instalacija vs. multi-tenant

**a) Zasebna instalacija i baza po klijentu** (u praksi: zaseban kontejner + zasebna baza na zajedničkom Postgres serveru)
**b) Zajednička multi-tenant baza** (jedna aplikacija, `tenant_id` u svakoj tabeli; Payload ima zvanični multi-tenant plugin)

| Kriterijum | a) Zasebno po klijentu | b) Multi-tenant |
|---|---|---|
| **Bezbednost / izolacija** | Jaka: greška u upitu ne može da „procuri“ podatke drugog klijenta; posebni DB korisnici i lozinke. | Zavisi od discipline: svaki upit, hook, uvoz i keš mora da filtrira `tenant_id`. Potreban Postgres RLS kao druga linija odbrane. Jedan bag = curenje podataka između konkurenata (distributeri su često konkurenti!). |
| **Troškovi** | ~250–400 MB RAM po kontejneru → 8 GB VPS ≈ 10–14 klijenata. | Jedan proces za sve → najjeftinije po klijentu kad ih je mnogo. Za 1–5 klijenata razlika je par evra. |
| **Održavanje** | Više kontejnera, ali identičnih; problem kod jednog klijenta ne ruši ostale. | Jedan servis; jedan pad = svi klijenti dole. |
| **Ažuriranje koda** | Ista slika, skripta `rc-update` prolazi kroz sve klijente: migracija → restart → health-check, uz mogućnost da jedan klijent ostane na staroj verziji (kanarinac). | Jedno ažuriranje za sve — brže, ali bez postepenog uvođenja i sa zajedničkim rizikom migracije. |
| **Backup / restore** | `pg_dump` po bazi + R2 prefiks po klijentu → restore jednog klijenta bez uticaja na druge; jednostavan izvoz kad klijent ode. | Restore jednog klijenta = selektivni izvoz po `tenant_id` (komplikovano i rizično). |
| **Prilagođavanje po klijentu** | Moguće (feature flagovi, čak posebna verzija). | Samo kroz podešavanja; nema „specijalnih“ izmena. |
| **Složenost razvoja** | Niža — kod ne zna za tenante. | Viša — tenant kontekst svuda (admin, API, keš, uvoz, poslovi). |

**Preporuka za 1–5 klijenata: model a) u hibridnom obliku**
- jedna baza koda, jedna Docker slika (`roj-catalog:X.Y.Z`);
- po klijentu: jedan kontejner (Next+Payload), jedna baza i jedan DB korisnik na **zajedničkom** PostgreSQL serveru, jedan R2 prefiks (`tenants/{slug}/`);
- jedan Caddy ispred svih;
- sve na **posebnom VPS-u** — ne na VPS-u gde rade `rg_n8n`, `rg_nginx`, `rg_postgres`.

**Kada preći na b):** kada se ispuni bar dva uslova — > 15–20 aktivnih klijenata, RAM po kontejneru postane glavni trošak, većina klijenata koristi isti skup funkcija bez posebnih zahteva, ili se pojavi „self-service“ prodaja (klijent sam otvori nalog). Kod pisati tako da prelazak bude moguć: nikakvi globalni singletoni, pristup bazi samo kroz Payload/servisni sloj.

---

## 5. Zadatak 3 — Modularni sistem (uključi/isključi po klijentu)

**Mehanizam:** Payload global `features` (vidljiv samo ulozi „Roj admin“) + tipizirana šema u kodu. Svaki modul ima:
- `flag` (boolean) i opcionalna podešavanja,
- serverske provere (API rute vraćaju 404 kad je modul isključen),
- uslovno renderovanje u UI-ju i u admin navigaciji (Payload `admin.hidden`/`access` po flagu),
- podrazumevane vrednosti po „paketu“ (Start / Pro), da instalacija ne zahteva ručno štikliranje.

| Modul | Podešavanja | MVP? |
|---|---|---|
| Korpa upita | primaoci, obavezna polja, poruka posle slanja, kanali obaveštenja | ✅ |
| Cene | `hidden` / `visible` / `visible_for_logged_in`; valuta; PDV prikaz | ✅ (hidden/visible) |
| Lager / dostupnost | prikaz statusa, tekst za „na upit“ | ✅ |
| Brendovi | stranica brendova, filter po brendu | ✅ |
| Blog / vesti | kolekcija `posts` | kasnije |
| Više jezika | Payload localization (sr-Latn, sr-Cyrl, en) | kasnije (model podataka spreman od početka) |
| B2B nalozi | login kupaca, cenovnici po kupcu, istorija upita | kasnije (Faza 2) |
| Uvoz iz feed-a | XML/API izvori + raspored | CSV/Excel u MVP, feed kasnije |
| Brzi unos po SKU / BOM lista | lepljenje liste šifara u korpu | kasnije |
| Preuzimanja (PDF, datasheet) | prilozi po proizvodu | kasnije |
| AI dodaci | opisi, kategorizacija | opciono, isključeno podrazumevano (§8) |
| Analitika | Plausible/Umami ID ili ništa | ✅ (polje za ID) |

---

## 6. Zadatak 4 — Dizajn bez programiranja (admin panel)

Sve kroz Payload **globals** i blokove:

| Global | Sadržaj |
|---|---|
| `brand` | logo (svetli/tamni), favicon, OG slika podrazumevano, naziv firme |
| `theme` | primarna/sekundarna/akcentna boja, pozadina, tekst (color picker sa automatskom proverom kontrasta WCAG AA), radijus uglova (oštri/srednji/zaobljeni), gustina (kompaktno/udobno) |
| `typography` | izbor iz kurirane liste fontova hostovanih lokalno (npr. Inter, IBM Plex Sans, Manrope, Space Grotesk, Source Sans) za naslove i tekst — bez Google CDN-a (GDPR) |
| `homepage` | **lista blokova sa drag-and-drop redosledom**: Hero (sa pretragom), Kategorije, Istaknuti proizvodi (ručno ili pravilom), Brendovi, Prednosti, Reference/logotipi, CTA, Tekst+slika, FAQ. Svaki blok: uključen/isključen, varijanta rasporeda (2–3 varijante), šema boja (svetla/tamna/akcent) |
| `contact` | adresa, telefoni, email, radno vreme, mapa (link), Viber/WhatsApp, PIB/MB |
| `header` / `footer` | stavke menija (relacija na kategorije/stranice — jedno mesto, ne „tri“), kolone footera, linkovi na pravne stranice, društvene mreže |
| `seo` | podrazumevani šabloni naslova/opisa, robots, verifikacije |

Tehnički: boje i fontovi se prevode u CSS varijable u `<head>` pri renderovanju (ISR keš, invalidacija na izmenu globala) — isti princip kao tokeni u Webflow head bloku, ali generisano iz podešavanja. Komponente koriste isključivo varijable (pravilo već prisutno u `reference/README.md`).

---

## 7. Zadatak 5 — Instalacija novog klijenta

**Skripta `rc-new-tenant <slug> --domain <host> --plan start|pro`** (bash ili Node CLI, idempotentna):

1. Validira slug, proverava da li postoji.
2. Kreira Postgres bazu i korisnika sa nasumičnom lozinkom (`CREATE DATABASE rc_<slug> OWNER rc_<slug>`), uključuje ekstenzije (`pg_trgm`, `unaccent`).
3. Generiše `tenants/<slug>/.env` (DB URL, `PAYLOAD_SECRET`, R2 prefiks, SMTP podaci, javni URL) — tajne u fajlu sa `chmod 600`, nikad u git.
4. Generiše `tenants/<slug>/compose.yml` iz šablona (ista slika, memorijski limit, health-check).
5. Dodaje Caddy blok za `<slug>.rojcatalog.rs` (ili custom domen) i radi `caddy reload` → automatski TLS.
6. Pokreće kontejner → Payload migracije → seed: uloge, admin korisnik klijenta (link za postavljanje lozinke), podrazumevani globali po paketu, demo kategorije i 20 **generisanih** artikala (opciono).
7. Health-check (`/api/health` + otvaranje početne i jedne stranice proizvoda), upis u `tenants/registry.json` (slug, verzija, domen, datum).
8. Uključuje noćni backup za novu bazu.

**Preduslov (jednom):** wildcard DNS `*.rojcatalog.rs` (ili domen po izboru) na Cloudflare → VPS; Caddy sa DNS-01 ili on-demand TLS.

**Realno trajanje:**
- Automatizovani deo: **3–5 minuta**.
- Ukupno do „radnog sajta na poddomenu sa brendingom“: **~1–2 h** (logo, boje, kontakt, uvoz prvog CSV-a, provera).
- Do produkcije na domenu klijenta: + DNS propagacija i pregled sadržaja sa klijentom (zavisi od klijenta, tipično 1–3 dana kalendarski).
- Izrada same skripte: ~8–12 h razvoja (u MVP obimu).

---

## 8. Zadatak 6 — Uvoz i ažuriranje proizvoda

**Arhitektura:**
- Kolekcija `import-sources`: tip (`csv`, `xlsx`, `xml`, `json-api`), izvor (otpremljeni fajl ili URL + autentikacija kao tajna), **mapa polja**, ključ za uparivanje (podrazumevano SKU), režim (`upsert` / `samo novi` / `samo ažuriraj` / `deaktiviraj nestale`), raspored (cron), transformacije.
- Kolekcija `import-runs`: status, broj novih/izmenjenih/preskočenih/grešaka, izveštaj grešaka po redu (preuzimljiv CSV), trajanje.

**Tok u admin panelu (čarobnjak):**
1. Otpremi fajl / unesi URL → sistem pročita prvih 50 redova.
2. **Mapiranje:** levo kolone izvora, desno polja Roj Catalog-a (naziv, SKU, brend, kategorija, cena, lager, opis, slike, atributi). Automatski predlog po nazivu kolone; nepoznate kolone → „atribut“ (ključ = naziv kolone).
3. Transformacije (bez koda): trim, zamena teksta, množenje cene (npr. + PDV), podela po separatoru (više slika u jednoj ćeliji), mapiranje vrednosti kategorija („ALATI-EL“ → „Električni alati“).
4. **Probni prolaz (dry-run):** prikaz šta bi se promenilo, bez upisa.
5. Pokretanje → posao u redu (Payload Jobs), obrada u paketima od 500–1.000 redova u transakcijama; slike se preuzimaju asinhrono u R2 (deduplikacija po hešu).
6. Čuvanje mape kao šablona za ponovljeni uvoz.

**Formati:**
- CSV: `papaparse` (streaming), autodetekcija separatora i kodne strane (UTF-8 / Windows-1250 — čest kod domaćih ERP izvoza!).
- Excel: `exceljs` (streaming čitač za velike fajlove).
- XML: `fast-xml-parser` / SAX za velike feed-ove; korisnik bira „putanju do artikla“ (npr. `/products/product`).
- API (JSON): URL + putanja do niza + paginacija (page/offset/cursor) + header za autentikaciju.

**Zakazano ažuriranje:** cron izraz po izvoru (npr. svaki dan u 03:00 cene i lager), zaključavanje da se isti izvor ne pokrene dvaput, obaveštenje emailom na grešku ili kad > X% redova padne.

**MVP:** CSV + Excel sa mapiranjem, dry-run i sačuvanim šablonom. XML/API + raspored → Faza 2 (arhitektura odmah predviđena).

---

## 9. Zadatak 7 — Nezavisnost od AI-ja

- Sajt, admin, pretraga, uvoz i obaveštenja rade **bez ijednog spoljnog AI servisa i bez API ključa**. Pretraga je čist Postgres; kategorizacija je pravilima (mapiranje vrednosti pri uvozu).
- AI je zaseban modul `ai` (flag isključen podrazumevano), sa interfejsom `AIProvider` i podešavanjem „provajder + ključ“ koje unosi klijent ili Roj (klijentov trošak).
- Funkcije: predlog opisa, predlog SEO meta opisa, predlog kategorije/atributa iz naziva. **Uvek kao predlog** u adminu (dugme „Predloži“), nikad automatski upis bez potvrde; ništa iz AI-ja se ne generiše pri prikazu stranice.
- Ako ključ istekne ili se modul isključi: dugmad nestaju, sve ostalo radi isto. Test u CI: build i e2e testovi se izvršavaju bez ijedne AI promenljive okruženja.

---

## 10. Zadatak 8 — Korpa upita i obaveštenja (generički tok)

```
Posetilac → korpa (localStorage, React) → POST /api/inquiry (isti domen)
   → validacija (zod) + anti-spam (honeypot, vremenski token, rate limit po IP, opciono Cloudflare Turnstile)
   → upis u kolekciju `inquiries` (status: novo) → odgovor 200 posetiocu
   → posao u redu `notify-inquiry` (sa ponovnim pokušajima, eksponencijalni backoff)
        ├─ Email klijentu (SMTP, šablon sa tabelom artikala)  [uvek, MVP]
        ├─ Email potvrda kupcu                                 [opciono, MVP]
        ├─ Telegram (bot token + chat ID iz podešavanja)       [opciono]
        └─ Webhook (URL + HMAC-SHA256 potpis u headeru)        [opciono → n8n, Make, Zapier, ERP]
```

- **Upit se ne gubi** ako bilo koji kanal padne: zapis je u bazi, kanal se ponavlja, admin vidi status po kanalu i može ručno „pošalji ponovo“.
- Webhook payload je stabilan i verzionisan (`{version:1, inquiry:{id, createdAt, customer:{name, company, phone, email, note}, items:[{sku, name, qty, productUrl}], source:{page, utm}}}`), sa potpisom da primalac može da proveri autentičnost.
- Admin: lista upita, status (novo / u obradi / ponuda poslata / zatvoreno), interna napomena, izvoz CSV.
- **Nezavisno od tvojih produkcijskih n8n workflow-a:** Roj Catalog samo šalje na URL koji se unese u podešavanja; za demo i testove koristi se lokalni mock primalac. Postojeći Igorov webhook se ne koristi ni u testovima.

---

## 11. Zadatak 9 — Performanse: plan testova (50k i 100k)

**Podaci:** generator sintetičkih artikala (SQL `generate_series` + Node skripta), bez ikakvih stvarnih podataka:
- nazivi iz rečnika (tip × materijal × dimenzija × brend), npr. „Vijak imbus DIN 912 M8×40 pocinkovan“, sa namerno ubačenim srpskim slovima (č, ć, š, ž, đ) i ćiriličnim varijantama za test normalizacije;
- 40 izmišljenih brendova, 3 nivoa kategorija (~200 čvorova), 5–15 atributa po artiklu, realistična raspodela (Zipf) po kategorijama i brendovima;
- slike: placeholder URL-ovi (bez preuzimanja), da se meri samo aplikacija.
- Dva seta: **50.000** i **100.000** artikala; isti seed radi ponovljivosti.

**Okruženje:** VPS istih karakteristika kao produkcija (npr. 4 vCPU / 8 GB), Postgres sa podešenim `shared_buffers`/`work_mem`, jedan klijentski kontejner, test se pokreće sa druge mašine. Alat: **k6** (instalira se tek posle odobrenja) + `EXPLAIN (ANALYZE, BUFFERS)` za svaki ključni upit.

**Scenariji:**
| # | Scenario | Opis |
|---|---|---|
| S1 | Pretraga | mešavina: tačan SKU (20%), delimični SKU (15%), 1–3 reči (45%), sa greškom u kucanju (10%), sa/bez dijakritika i ćirilica (10%) |
| S2 | Filteri | kategorija + 1–3 facete (brend, atribut, lager) + sortiranje (relevantnost, naziv, dostupnost) |
| S3 | Paginacija | strane 1, 10, 100 i „duboka“ 1.000 (offset) → provera da li treba keyset paginacija |
| S4 | Stranica proizvoda | SSR/ISR, sa povezanim proizvodima |
| S5 | Mešano opterećenje | 50 / 100 / 200 virtuelnih korisnika, 10 min, realan odnos (40% kategorija, 30% pretraga, 25% proizvod, 5% upit) |
| S6 | Uvoz pod opterećenjem | uvoz 10.000 izmena cena dok traje S5 |

**Ciljne vrednosti (100k artikala, 50 VU):**
| Metrika | Cilj |
|---|---|
| Pretraga API p95 | **< 150 ms** (p50 < 50 ms) |
| Filteri + facete p95 | < 200 ms |
| Paginacija (do strane 100) p95 | < 150 ms; duboka paginacija ograničena ili keyset |
| Stranica proizvoda TTFB p95 (keš) | < 200 ms; bez keša < 500 ms |
| LCP (mobilni, 4G simulacija) | < 2,5 s |
| Greške | < 0,1% |
| Uvoz | ≥ 1.000 redova/s bez slika; pretraga p95 tokom uvoza < 300 ms |
| RAM aplikacionog kontejnera | < 400 MB stabilno |

Rezultat testa je ujedno odluka o Meilisearch-u (§3.4).

---

## 12. Zadatak 10 — Troškovi (mesečno, po klijentu)

Pretpostavke: Hetzner Cloud (EU), cene okvirne i podložne promeni (proveriti pre kupovine); 1 € ≈ 1,08 $; prosečan klijent: 5–20k artikala, ~5–15 GB slika, mali saobraćaj (B2B).

**Model a) — zasebna instalacija + baza (preporučeno)**

| Stavka | 1 klijent | 3 klijenta | 5 klijenata |
|---|---|---|---|
| VPS (4 vCPU / 8 GB, ~8–15 €/mes) | 8–15 € | 8–15 € ukupno | 8–15 € ukupno (ili 16 GB, ~15–30 €) |
| R2 skladište (~10 GB/klijent; 10 GB besplatno po nalogu) | 0 € | ~0,3 € | ~0,6 € |
| Backup: Hetzner snapshot (+20% cene VPS-a) + noćni `pg_dump` u poseban R2 bucket (30 dana) | ~2–3 € | ~2–3 € | ~3–4 € |
| Email (SMTP, npr. Brevo/Postmark/SES, mali obim) | 0–10 € | 0–10 € | 0–10 € |
| Domen/DNS (Cloudflare, poddomen) | 0 € | 0 € | 0 € |
| **Ukupno** | **~10–28 €** | **~10–28 € ⇒ ~4–9 €/klijent** | **~12–30 € ⇒ ~3–6 €/klijent** |

**Model b) — multi-tenant**
- Isti VPS i backup; manje RAM-a po klijentu → isti VPS izdrži 30–50 klijenata.
- Za 5 klijenata: **~2–5 €/klijent** — ušteda ~1 € po klijentu mesečno, što ne opravdava veći rizik i složenost u ovoj fazi.

**Poređenje:** Webflow Premium (sadašnji Igorov) = 25 $/mes samo hosting po sajtu, bez servera za upite i pretragu. Roj Catalog po klijentu košta ~5–10× manje u infrastrukturi; cena za klijenta (licenca/održavanje) je poslovna odluka, ne tehnička.

**Jednokratno:** domen platforme (~10–15 €/god), opciono licenciran font (izbegavati — koristiti otvorene fontove).

---

## 13. Zadatak 11 — Obim rada po fazama

Pretpostavka: razvoj radi Claude (kod, testovi, dokumentacija); ti radiš 3–5 h nedeljno — odobravanje koraka, pregled demo-a, odluke, nalozi (VPS, Cloudflare, SMTP). Ritam: **jedna faza = jedan pull request + kratka demo beleška + tvoje odobrenje**. Procene su u satima razvojnog rada; kalendarsko trajanje je ograničeno tvojim vremenom za pregled.

| Faza | Sadržaj | Rad (h) | Tvoje vreme | Kalendarski |
|---|---|---|---|---|
| **F1 — Temelj** | repo, Docker, Next+Payload+Postgres lokalno, CI (lint, tipovi, testovi), model podataka (proizvod, kategorija sa hijerarhijom, brend, atributi, mediji), uloge | 20–25 | 2–3 h | 2 nedelje |
| **F2 — Uvoz + sintetički podaci** | generator 50k/100k, CSV/Excel uvoz sa mapiranjem, dry-run, izveštaj grešaka | 25–30 | 3–4 h | 2–3 nedelje |
| **F3 — Katalog i pretraga** | stranice kategorija, pretraga (FTS+trigram+normalizacija), facete, paginacija, stranica proizvoda, SEO, sitemap; **test performansi** | 30–35 | 3–5 h | 3 nedelje |
| **F4 — Korpa upita i obaveštenja** | korpa, `/api/inquiry`, anti-spam, email, webhook sa potpisom, Telegram, admin lista upita | 15–20 | 2–3 h | 1–2 nedelje |
| **F5 — Tema i početna strana** | globals (brend, boje, tipografija, kontakt, header/footer), blokovi početne sa redosledom, 2 vizuelne varijante, a11y | 25–30 | 4–5 h | 2–3 nedelje |
| **F6 — Operativa** | `rc-new-tenant`, `rc-update`, backup/restore (sa probnim vraćanjem), monitoring (uptime + logovi), feature flagovi, dokumentacija za klijenta | 15–20 | 3–4 h | 2 nedelje |
| **MVP ukupno** | | **~130–160 h** | **~20–25 h** | **~12–16 nedelja** |
| F7 (posle MVP) | XML/API feed + raspored, B2B nalozi i cenovnici, više jezika, blog, BOM/brzi unos, AI modul | 60–100 | | po potrebi |

**Minimum za MVP (mora):** katalog sa hijerarhijom kategorija i brendovima; pretraga i filteri na serveru; stranica proizvoda sa galerijom i atributima; korpa upita sa email + webhook obaveštenjem i anti-spam zaštitom; CSV/Excel uvoz sa mapiranjem; tema iz admina (logo, boje, font, kontakt, footer, redosled sekcija); pravne stranice (šabloni); skripta za novog klijenta; noćni backup sa proverenim restore-om; ciljevi performansi na 100k.

**Kasnije:** XML/API feed i zakazani uvoz, B2B nalozi i cene po kupcu, više jezika, blog, BOM kalkulator / brzi unos po SKU, preuzimanja (PDF/CAD), AI modul, Meilisearch, multi-tenant prelaz, samouslužna registracija klijenata.

---

## 14. Rizici

| Rizik | Verovatnoća | Uticaj | Ublažavanje |
|---|---|---|---|
| Payload 3 promene između verzija (breaking) | srednja | srednji | zaključane verzije, ažuriranje kvartalno na staging klijentu, e2e testovi |
| Srpska pretraga (đ/dj, ćirilica, padeži) ne zadovolji | srednja | visok | normalizacija + trigram od prvog dana, test skup upita sa očekivanim rezultatima; tabela sinonima; Meilisearch kao plan B |
| Loši ulazni podaci klijenata (Excel iz ERP-a, Windows-1250, spojene ćelije) | visoka | srednji | dry-run, izveštaj grešaka, transformacije, šabloni mapiranja |
| Spam na formi upita | visoka | nizak–srednji | honeypot, rate limit, Turnstile, upis pre slanja |
| Mešanje sa Igorovom produkcijom (VPS, n8n) | niska | visok | **poseban VPS i poseban Cloudflare nalog/zona**, nikakvo deljenje kredencijala; testovi koriste mock webhook |
| Jedan VPS = jedna tačka otkaza | srednja | visok | snapshot + `pg_dump` van servera, dokumentovan restore < 1 h, uptime monitoring |
| Obim raste pre prve prodaje („još samo B2B nalozi…“) | visoka | visok | strogo držanje MVP liste; sve ostalo u F7 |
| Ograničeno vreme za odobravanje (3–5 h/ned) usporava | visoka | srednji | male faze, demo beleške od 1 strane, odluke unapred u ovom dokumentu |
| Intelektualna svojina / sadržaj | niska | visok | šablon bez Igorovih podataka; demo isključivo sa generisanim sadržajem; pregled pre svakog demo-a |
| GDPR/ZZPL (podaci iz upita) | srednja | srednji | minimalna polja, rok čuvanja upita (npr. 24 meseca), politika privatnosti po klijentu, fontovi lokalno, bez trećih skripti podrazumevano |

---

## 15. Nedostajući pristupi i informacije

| Šta | Zašto treba | Kada |
|---|---|---|
| **CLAUDE.md i dokumentacija projekta radulovicgi.rs** | zadatak je tražio da ih pročitam, ali ih nema u repozitorijumu niti na mašini; analiza je urađena bez njih | pre F1 (ako postoje odluke koje menjaju plan) |
| Novi VPS (Hetzner ili drugi) za Roj Catalog | staging i test performansi | pre F3 (test) / F6 |
| Cloudflare: zona za domen platforme + R2 bucket + API token sa minimalnim pravima | slike, DNS, wildcard poddomen | F3–F6 |
| Izbor domena platforme (npr. `rojcatalog.rs` / `catalog.roj.digital`) | poddomeni klijenata | pre F6 |
| SMTP nalog (Brevo/Postmark/SES) | email obaveštenja | F4 |
| Telegram bot (opciono) | test kanala | F4 |
| GitHub: novi repozitorijum za Roj Catalog (ovaj repo je Relume izvoz za Radulović redizajn) | odvajanje proizvoda od klijentskog projekta | pre F1 |
| Odluka o licenci/vlasništvu koda prema klijentima | ugovor, da li klijent dobija izvorni kod | pre prve prodaje |
| Uzorak „pravog“ Excel/CSV izvoza nekog ERP-a (anonimizovan, bez cena i naziva firmi) | realni test mapiranja | F2 (poželjno) |

Napomena: u ovoj sesiji nisam imao (niti tražio) pristup VPS-u, n8n-u ni produkcijskom Webflow sajtu `69c6abfb3c7f3dcca2fbe2e7`.

---

## 16. Zadatak 12 — Preporuka: šta graditi prvo i šta prodati

**Graditi prvo (redosled):**
1. **F1 + F2:** model podataka i CSV/Excel uvoz — sve ostalo zavisi od toga, a uvoz je najveći realni bol distributera.
2. **F3:** katalog + pretraga + test na 100k sintetičkih artikala — tu se potvrđuje (ili ruši) odluka „Postgres bez Meilisearch-a“ i dobija glavni prodajni argument: *„Ubacite svoj Excel od 50.000 artikala, pretraga radi za 0,1 s.“*
3. **F4:** korpa upita — pretvara katalog u izvor upita (ono što klijent plaća).

**Najmanja verzija za demo i prvu prodaju („Demo MVP“, kraj F4, ~8–10 nedelja):**
- javni demo sajt na poddomenu sa **izmišljenim brendom** (npr. „Demo Industrija“) i 50.000 generisanih artikala;
- uživo demonstracija: otpremi klijentov Excel → mapiraj kolone → za 2 minuta njegov katalog na demo sajtu (na zasebnoj demo instanci, briše se posle sastanka);
- pretraga sa greškama u kucanju i bez dijakritika, filteri, stranica proizvoda, korpa upita → email + webhook u realnom vremenu;
- promena logoa i boja iz admina pred klijentom.

Tema/početna strana sa blokovima (F5) i operativa (F6) završavaju se pre **prve produkcijske isporuke**, ne pre prvog prodajnog razgovora — prvi klijent može da se potpiše na osnovu demo-a, a isporuka sledi 4–6 nedelja kasnije.

---

## Prilog A — Skica modela podataka (Postgres preko Payload-a)

```
products        id, sku (unique), sku_norm, name, slug, brand_id → brands, category_id → categories,
                description (rich), price numeric(12,2) null, currency, price_visibility,
                stock_status enum(in_stock, limited, backorder, on_request), lead_time_days,
                is_active, is_featured, seo_title, seo_description,
                search_vector tsvector GENERATED, name_norm text GENERATED,
                source_id, source_hash (za idempotentni uvoz), updated_at
product_media   product_id, media_id, position
product_attrs   product_id, attr_id → attributes, value_text, value_num, unit   (facete)
attributes      id, key, label, type(text|number|enum), unit, filterable, sort
categories      id, parent_id, name, slug, path (ltree ili materijalizovana putanja), intro, icon, sort
brands          id, name, slug, logo, description
inquiries       id, status, customer jsonb, items jsonb, source jsonb, created_at, notify_log jsonb
import_sources / import_runs  (§8)
globals         brand, theme, typography, homepage, contact, header, footer, seo, features
Indeksi: GIN(search_vector), GIN(name_norm gin_trgm_ops), GIN(sku_norm gin_trgm_ops),
         btree(sku_norm), btree(category_id, is_active), btree(brand_id), btree(product_attrs(attr_id, value_text/value_num))
```

## Prilog B — Šta je u ovoj fazi urađeno / nije urađeno

- ✅ Read-only mapiranje Webflow sajta `6a2f9ad426d1fb1e881b349c` (šema, stranice, forme, custom kod — analiziran samo strukturno, bez kopiranja sadržaja u ovaj dokument osim naziva polja).
- ✅ Ovaj dokument.
- ❌ Ništa nije menjano na Webflow sajtovima, VPS-u, Docker kontejnerima `rg_n8n`/`rg_nginx`/`rg_postgres` ni n8n workflow-ima.
- ❌ Ništa nije instalirano ni objavljeno; nisu kreirani plaćeni resursi.
- ❌ Sintetički podaci i test opterećenja **nisu pokrenuti** — plan je u §11; izvršavaju se u F2/F3 posle odobrenja.

**Čekam tvoje odobrenje** za: (1) stek i hibridni model a), (2) MVP listu iz §13, (3) redosled F1→F4 za demo, (4) nedostajuće pristupe iz §15 (pre svega: novi repozitorijum i domen platforme).
