# Dental Studio Demo – zajednička specifikacija

**Ovaj dokument je identičan ulaz za verziju A (Claude Code samostalno) i verziju B (Claude Code kao rukovodilac + Nanbeige kao izvršilac).**
Ni jedna verzija ne sme dobiti dodatna uputstva, fotografije ili kod koji druga nema.
Kriterijumi prihvatanja su u [`ACCEPTANCE.md`](ACCEPTANCE.md). Tamo je i spisak automatskih provera koje važe za obe verzije.

---

## 1. Cilj

Profesionalan, originalan i moderan demonstracioni sajt izmišljene stomatološke ordinacije. Sajt mora da:
- izgleda kao rad koji se može pokazati stvarnom klijentu (stomatologu) kao primer;
- bude u potpunosti vođen konfiguracijom. Promenom fajlova u `content/` i `public/images/` nastaje sajt za drugog klijenta, bez izmene koda;
- radi kao statički sajt na Cloudflare Pages, bez baze, bez servera i bez ikakvog AI servisa.

## 2. Tehnologija (fiksno, već postavljeno u `starter/`)

| Stavka | Vrednost |
|---|---|
| Framework | Astro 7.4, statički izlaz (`trailingSlash: "always"`) |
| Jezik | TypeScript (strict), `astro check` mora proći bez grešaka |
| Stilovi | Tailwind CSS 4 (`@tailwindcss/vite`) |
| Fontovi | Samostalno hostovani preko `@fontsource-variable/*` (Fraunces, Manrope, Inter). **Bez Google Fonts CDN-a.** |
| Sitemap | `@astrojs/sitemap` |
| Testovi | Playwright + axe + Lighthouse + html-validate (u korenu `roj-factory`, ne u sajtu) |
| Hosting | Cloudflare Pages (bezbednosna zaglavlja preko `public/_headers`) |

Nove npm zavisnosti nisu dozvoljene bez odobrenja rukovodioca projekta (Claude) i zapisa u izveštaju eksperimenta. To važi za obe verzije.

## 3. Ugovor sadržaja (ne menjati)

- Šema: `src/config/schema.ts`. Učitavanje i validacija: `src/lib/content.ts` (izvozi `site`, `services`, `pricing`, `pages`, `pageTitle`).
- Podaci: `content/site.json`, `content/services.json`, `content/pricing.json`, `content/pages.json`.
- Fotografije: `public/images/*`. Spisak i licence su u `specs/dental-demo/assets/manifest.json`.

Centralno se podešavaju: naziv firme, logotip (slika ili tekst), boje (7 tokena), tipografija (naslovi i tekst), radijus, kontakt podaci, adresa, radno vreme, usluge, cenovnik, fotografije, SEO podaci (šablon naslova, opisi, OG slika, osnovni URL), jezik, način zakazivanja i navigacija.

**Zabranjeno je u komponentama ručno upisivati** naziv, telefon, e-mail, adresu, cene, boje, putanje fotografija i tekstove strana. Dozvoljeni su samo generički UI tekstovi, npr. „Više o usluzi“, „Meni“, „Zatvori“.

## 4. Stranice i rute

| Ruta | Stranica | Obavezan sadržaj |
|---|---|---|
| `/` | Početna | Hero (naslov, lead, 2 CTA, slika); istaknute prednosti (`highlights`); pregled usluga (kartice sa linkovima); „Kako izgleda prva poseta“ (koraci); FAQ (`[data-faq]`); CTA traka ka `/kontakt/` |
| `/usluge/` | Usluge | Uvod; kartica za svaku uslugu (`[data-service="<slug>"]`) sa nazivom, kratkim opisom, ikonom ili slikom i linkom ka detalju |
| `/usluge/<slug>/` | Detalj usluge (po jedna za svaku uslugu) | Naziv (h1), svi paragrafi `body`, slika, CTA ka zakazivanju, linkovi ka ostalim uslugama |
| `/o-ordinaciji/` | O ordinaciji | Uvod, sekcije (h2 + paragrafi), vrednosti, galerija (3 slike), napomena o timu (`teamNote`). **Bez izmišljenih lekara i kvalifikacija.** |
| `/cenovnik/` | Cenovnik | Kategorije; svaka stavka u elementu `[data-price-item]` sa nazivom i cenom (format `sr-Latn-RS`, npr. „2.500 RSD“, „od 9.000 RSD“); napomena `pricing.note` jasno vidljiva |
| `/kontakt/` | Kontakt i zakazivanje | Adresa, telefon (`tel:`), e-mail (`mailto:`), radno vreme (`[data-opening-hours]`), forma za zakazivanje (`form[data-booking-form]`), opcioni link ka mapi (samo ako `mapUrl` nije `null`; **bez ugrađene Google mape**) |
| `/politika-privatnosti/` | Politika privatnosti | Paragrafi iz `pages.privacy` |
| `404` | Nije pronađeno | h1, link ka početnoj i ka kontaktu |

Zajedničko za sve stranice:
- **Zaglavlje**: logo ili naziv, navigacija iz `site.nav`, istaknuto dugme „Zakažite termin“ i telefon. Na mobilnom je meni dugme `[data-menu-toggle]` sa `aria-expanded` i `aria-controls`.
- **Demo obaveštenje**: kada je `site.demo === true`, svaka strana prikazuje `pages.demoNotice` u vidljivom elementu `[data-demo-notice]`, npr. tanka traka iznad zaglavlja. Ne sme biti skriveno ni zanemarljivo sitno.
- **Podnožje**: naziv, adresa, telefon, e-mail, kratko radno vreme, navigacija, link na politiku privatnosti, godina.
- **SEO**: `<title>` preko `pageTitle()`, `meta description`, `link rel=canonical` (apsolutni URL od `seo.siteUrl`), `og:title`, `og:description`, `og:image` (apsolutni), `lang` iz `site.lang`, tačno jedan `h1`.
- **JSON-LD** na početnoj: čvor `@type` = `site.business.schemaType` sa `name`, `telephone`, `email`, `url`, `address` (PostalAddress) i `openingHoursSpecification`. **Zabranjeni su `aggregateRating`, `review` i `Review`.**
- `robots.txt` sa `Sitemap:` linijom i `public/_headers` sa bezbednosnim zaglavljima (vidi ACCEPTANCE).

## 5. Forma za zakazivanje

- Polja (sva sa vidljivim `<label>`): ime i prezime (obavezno), telefon `type="tel"` (obavezno), e-mail (opciono), usluga (`<select>` sa svim uslugama, obavezno), željeni datum `type="date"` (opciono), poruka (opciono), saglasnost (checkbox, obavezno, tekst `pages.contact.form.consentLabel`).
- `booking.mode = "demo"`: posle ispravnog unosa forma **ne šalje ništa**. Prikazuje `pages.contact.form.demoSuccess` u elementu `[data-booking-result]` sa `role="status"`, a pre slanja je element skriven. Neispravna forma koristi nativnu validaciju.
- Ostali režimi (`mailto`, `external`, `endpoint`) moraju biti podržani u kodu (grananje po `booking.mode`), ali se u pilotu testira samo `demo`.

## 6. Vizuelni pravac

Cilj je „topla klinička elegancija“: poverenje i mir, a ne hladan bolnički izgled i ne generički šablon.

- **Paleta** iz `site.theme.colors`. Sve boje se izlažu kao CSS promenljive na `:root`: `--color-primary`, `--color-primary-contrast`, `--color-accent`, `--color-background`, `--color-surface`, `--color-text`, `--color-muted`. Zatim se mapiraju u Tailwind `@theme`. Test proverava `--color-primary`.
- **Tipografija**: naslovi `theme.fonts.heading` (u demo verziji Fraunces, serif sa karakterom), tekst `theme.fonts.body` (Manrope). Jasna hijerarhija i velik hero naslov (fluidna veličina, `clamp()`).
- **Ritam**: dosta belog prostora, naizmenične pozadine (`background` / `surface`), radijus iz `theme.radius`, meke senke, slike sa zaobljenim uglovima.
- **Detalji**: suptilni prelazi (hover, focus) i `prefers-reduced-motion` poštovan. Bez karusela i bez animacija koje kasne sa sadržajem.
- **Ikone**: jednostavne linijske SVG ikone u kodu (bez ikona-fontova i eksternih paketa), mapirane po ključu `icon` iz sadržaja.
- **Mobilni prikaz je primaran**: 360–430 px bez horizontalnog skrola, dugmad min. 44 px visine, „Zakažite termin“ uvek lako dostupno.
- **Izbegavati**: klišee (crtani zubi, plavo-beli gradijent bolničkog izgleda), lažne brojke („10.000 zadovoljnih pacijenata“), lažne recenzije, pečate i nagrade.

Primer željenog nivoa kvaliteta koji je dostavio naručilac služi samo kao orijentir za kvalitet, ne kao predložak za kopiranje.

## 7. Sadržajna i pravna pravila

- Sav sadržaj je na srpskom (latinica), iz `content/`. Implementacija ne dodaje nove tvrdnje o ordinaciji.
- Zabranjeno: izmišljene recenzije i ocene, izmišljeni lekari i njihove kvalifikacije, medicinske tvrdnje i garancije („bezbolno“, „garantovano“, „najbolji u gradu“).
- Fotografije samo iz `public/images/` (manifest). Dok je `status: "placeholder"`, sajt se ne objavljuje kao finalni.
- Privatnost: bez kolačića za praćenje, bez analitike, bez resursa trećih strana (fontovi, skripte, mape, ikone).

## 8. Struktura koda (preporuka, ne obaveza)

```
src/
  layouts/BaseLayout.astro       # head/SEO, tema, header, footer, demo traka
  components/                    # Header, Footer, DemoNotice, Hero, ServiceCard, PriceTable,
                                 # OpeningHours, BookingForm, Faq, CtaBand, Icon, SectionHeading ...
  pages/                         # rute iz odeljka 4 (+ robots.txt.ts, 404.astro)
  styles/global.css              # Tailwind + @theme mapiranje CSS promenljivih
public/_headers                  # bezbednosna zaglavlja
```

Komponente primaju podatke kroz props, tako da ih je moguće ponovo upotrebiti za druge industrije (frizer, manikir, apartmani).
