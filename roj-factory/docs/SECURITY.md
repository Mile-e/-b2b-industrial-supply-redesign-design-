# Bezbednosni model

## Izvršni agent (Nanbeige preko OpenCode-a)

| Pretnja | Zaštita | Gde | Provereno |
|---|---|---|---|
| Pristup produkcijskim serverima, SSH ključevima, tokenima | `env -i` (prazno okruženje), privremeni `HOME` bez `~/.ssh`, `~/.gitconfig` i `~/.config`; prosleđuju se samo `PATH`, `ROJ_LLM_BASE_URL` i `ROJ_LLM_API_KEY` | `scripts/roj-exec` | ✔ test `EX-ENV`: `FAKE_TOKEN`, `GH_TOKEN`, `~/.ssh` i git remote nisu vidljivi |
| Objavljivanje ili push | Sandbox je nova `git init` kopija **bez remote-a**. U okruženju nema GitHub ni Cloudflare tokena | `scripts/roj-exec` | ✔ |
| Izmena van zadatka (konfiguracija, zavisnosti, sadržaj, šema) | Lista dozvoljenih putanja iz zadatka i stalna lista zabrana (`package*.json`, `astro.config.mjs`, `content/*`, `schema.ts`, `content.ts`). Izmena van liste odbija **ceo** patch | `scripts/roj-exec` | ✔ test `STUB_MODE=escape` |
| Direktna izmena pravog sajta | Agent radi u kopiji u `/tmp`. Patch se primenjuje **tek posle Claude-ovog pregleda** (`git apply`) | `scripts/roj-exec` | ✔ original netaknut |
| Mreža i instalacija paketa | OpenCode dozvole: `webfetch: deny`, bash podrazumevano `deny`, dozvoljene samo komande za čitanje i build. Bez `npm install`, `curl`, `git push` | `config/opencode.sandbox.json` | ☐ proveriti u fazi 1c sa instaliranom verzijom OpenCode-a |
| Beskonačna petlja ili trošenje GPU-a | Najviše 3 pokušaja po zadatku, 30 min po pokušaju, budžetska provera pre svakog pokušaja | `metrics/budget.json`, `roj-exec` | ✔ test `STUB_MODE=bad` (3 pokušaja, pa stop) |
| Klijentski podaci | Pilot koristi isključivo izmišljene, jasno označene podatke. Sandbox sadrži samo kod i demo sadržaj sajta | spec | ✔ |
| Tajne u kodu | Skener obrazaca (API ključevi, privatni ključevi) u `src/` i `dist/` u svakoj QA rundi. `.gitignore` za `.env` i `config/roj-exec.env` | `qa/static-check.mjs` | ✔ |

**Preostali rizik:** dozvoljene bash komande (npr. `npm run build`) izvršavaju kod iz projekta, pa bi agent teorijski mogao da upiše skriptu u `src/` koju build pokrene. Ublažavanje: build nema pristup tajnama (`env -i`), a svaki patch pregleda Claude pre primene. Za jaču izolaciju (bez mreže na nivou kernela) potreban je Docker ili bubblewrap na kontrolnoj mašini. To je opcija za fazu 4.

## GPU i troškovi

- Prepaid kredit 25 USD, **automatska dopuna isključena**. RunPod zaustavlja podove kada stanje padne na 0.
- `runpod.sh up` zahteva `--confirm` i prolazi budžetsku proveru (stop na 20 USD, najviše 3 h po podu, samo L40S).
- `volumeInGb: 0` i bez network volume-a. `down` uvek **terminira** pod, nikad ga ne zaustavlja, jer zaustavljen pod naplaćuje disk.
- `watchdog.sh` gasi pod posle 15 min neaktivnosti (vLLM brojač tokena), po isteku vremena ili kada se dostigne budžet.
- vLLM zahteva API ključ (`VLLM_API_KEY`). Ključ se ne čuva u repozitorijumu.
- `vllm /metrics` nije zaštićen ključem (vLLM ga ne štiti). Otkriva samo brojače, bez sadržaja.

### Provera posle eksperimenta (obavezno)

```bash
scripts/gpu/runpod.sh down        # ako postoji aktivan pod
scripts/gpu/runpod.sh audit       # mora biti prazno: nijedan pod, nijedan network volume
npm run budget                     # konačan zbir
```

Zatim u RunPod konzoli: Billing → proveriti da nema aktivnih resursa i da je automatska dopuna isključena. Opozvati RunPod API ključ.

## Šta Claude ne radi bez posebnog odobrenja

Kreiranje plaćenih resursa (`runpod.sh up`), instaliranje OpenCode-a, objava na Cloudflare Pages produkciju, izmene Radulović GI, Borove priče, Hetzner servera i postojećih produkcijskih servisa.
