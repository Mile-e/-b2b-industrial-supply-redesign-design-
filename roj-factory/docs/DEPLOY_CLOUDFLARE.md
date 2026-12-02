# Objava na Cloudflare Pages

Gotovi sajtovi su statički (`dist/`) i ne zavise od AI modela, GPU-a ni pretplata.
Objavu **pokreće čovek**: ni Claude ni izvršni agent nemaju Cloudflare token.

## Jednokratno podešavanje (naručilac, ~10 min po sajtu)

1. Cloudflare nalog (besplatan plan je dovoljan) → **Workers & Pages → Create → Pages → Connect to Git**.
2. Izabrati repozitorijum `roj-factory` (Cloudflare GitHub aplikacija sa pristupom **samo** ovom repozitorijumu).
3. Podešavanja projekta (primer za verziju A):

| Polje | Vrednost |
|---|---|
| Project name | `dental-studio-demo-a` (adresa: `dental-studio-demo-a.pages.dev`) |
| Production branch | `pilot/a` (kasnije `main`) |
| Root directory | `sites/dental-demo-a` |
| Build command | `npm ci && npm run build && printf '/*\n  X-Robots-Tag: noindex\n' >> dist/_headers` |
| Build output directory | `dist` |
| Environment variable | `NODE_VERSION=22` |

Isto za verziju B (`dental-studio-demo-b`, grana `pilot/b`, root `sites/dental-demo-b`).

**Zašto `noindex`:** demo ordinacija je izmišljena i ne sme se pojaviti u pretrazi kao stvarna ordinacija. Za stvarne klijente se taj deo build komande uklanja.

4. **Preview objave:** Cloudflare automatski objavljuje svaku granu ili PR na privremenoj adresi. To je dovoljno za pregled sa klijentom.
5. **Domen klijenta:** Pages projekat → Custom domains → dodati domen. Ako je DNS kod Cloudflare-a, podešavanje je automatsko. Ako nije, upisuje se CNAME kod registra. HTTPS je automatski.

## Pre produkcijske objave za klijenta

- [ ] `ROJ_RELEASE=1 bash scripts/qa.sh sites/<sajt>` → „SVE KAPIJE PROŠLE“ (u release režimu pada ako ijedna fotografija nema licencu)
- [ ] `content/site.json`: `demo: false`, tačan `seo.siteUrl` (domen klijenta), stvarni kontakt podaci koje je klijent odobrio
- [ ] sve fotografije u manifestu sa `status: "final"` i upisanom licencom ili dozvolom klijenta
- [ ] politika privatnosti prilagođena klijentu (rukovalac podacima, svrha, rok)
- [ ] `booking.mode` podešen (`mailto`, `external` ili `endpoint`) i testiran
- [ ] uklonjen `noindex` iz build komande
- [ ] posle objave: `curl -sI https://<domen>/ | grep -iE "content-security|strict-transport|x-content-type"`

## Zašto ne postojeći VPS

Postojeći VPS naručioca ostaje za automatizacije i baze podataka. Cloudflare Pages daje besplatan CDN, HTTPS, preview objave i nula opterećenja VPS-a.
