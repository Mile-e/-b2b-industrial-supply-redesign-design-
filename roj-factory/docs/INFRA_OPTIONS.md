# Nanbeige4.3-33B: API ili Runpod GPU (provereno prema zvaničnim izvorima)

> Dopune iz treće runde (Marlin na sm89, FlashInfer za FP8 KV, CUDA 13 image, poklapanje chat šablona i parsera, naplata po sekundi, rezerva DELETE→STOP): [`FINAL_VERIFICATION_REPORT.md`](FINAL_VERIFICATION_REPORT.md).

Stanje: 2. decembar 2026. Izvori su na dnu. Sve što piše „provereno“ dolazi iz same zvanične dokumentacije, model card-a ili izvornog koda, ne iz članaka.

## 1. Gotov API

**Ne postoji pouzdan provajder.** Hugging Face za Nanbeige4.3-33B, kao i za INT8 i INT4, navodi da model ne služi nijedan inference provajder. Zvaničnog API-ja nema, na OpenRouter-u ga nema, a Artificial Analysis prikazuje samo placeholder cenu.
Pre faze 1c ponovo proveriti, za 5 minuta. Ako se pojavi provajder, koristi se **bez ikakve izmene koda**: dovoljno je napraviti profil `config/models/<provajder>.env` (`docs/EXECUTORS.md`).

## 2. Tačna INT8 verzija i vLLM (provereno)

| Stavka | Činjenica | Izvor |
|---|---|---|
| Repozitorijum | `Nanbeige/Nanbeige4.3-33B-INT8`, commit `879049b6…` (31.10.2026), **Apache 2.0**, nije gated | HF API |
| Kvantizacija | **W8A16**: 8-bitne težine (int, simetrično, grupe po 128), aktivacije BF16, `lm_head` nije kvantizovan. Format `compressed-tensors`, `pack-quantized` | `config.json`, `recipe.yaml` |
| Veličina | 9 safetensors fajlova = **36,01 GB** (33,5 GiB) | HF API |
| Arhitektura | Llama: 52 sloja, hidden 7168, 56 Q-glava, **8 KV glava**, head_dim 128, rečnik 166.912 | `config.json` |
| Preporuka proizvođača | vLLM: `--enable-auto-tool-choice --reasoning-parser qwen3 --tool-call-parser qwen3_coder`. U primeru je TP=4, što nije obavezno za INT8. Agentski zadaci: temperature 1.0, top_p 0.95, `preserve_thinking=true`, `tool_call_format="xml"` | model card |
| Parser `qwen3_coder` | Aktuelna dokumentacija vLLM-a ga **ne navodi** (navodi `qwen3_xml`). U izvornom kodu **vLLM 0.32.0 postoji kao alias** za istu klasu (`Qwen3EngineToolParser`). Parser `qwen3` za reasoning takođe postoji | vLLM wheel 0.32.0, `vllm/tool_parsers/__init__.py` |
| Podrška za W8A16 | `CompressedTensorsWNA16`: 8 bita podržano, minimalna arhitektura Turing (sm75). **A100 (sm80) i L40S (sm89) su podržani** | isti wheel, `compressed_tensors_wNa16.py` |
| Verzija formata | Model je sačuvan sa `compressed-tensors` **0.19.0**, a vLLM 0.32–0.34 zahteva **0.17.0**. Šema u 0.17.0 ignoriše nepoznata polja (`extra="ignore"`) i poznaje sva polja iz konfiguracije modela, pa je učitavanje statički kompatibilno. **Konačna potvrda je linija u vLLM logu pri prvom startu** (go/no-go u fazi 1c) | PyPI metapodaci, kod compressed-tensors 0.17.0 |
| Image | `vllm/vllm-openai:v0.32.0` postoji (amd64) | Docker Hub manifest |

## 3. VRAM proračun (stvarni parametri modela)

- Težine u GPU-u: ~33,5 GiB.
- KV keš po tokenu: 2 × 52 sloja × 8 glava × 128 × 2 B = **208 KiB (BF16)**, odnosno **104 KiB (FP8)**.
- Rezerva za aktivacije i CUDA grafove: ~2,5–3 GiB (procena; vLLM pri startu ispisuje tačan kapacitet).

| GPU (Runpod ID) | Upotrebljivo | Prostor za KV | Kapacitet BF16 / FP8 | Podešavanje |
|---|---|---|---|---|
| `NVIDIA L40S` (48 GB) | 0,94 × 45 GiB ≈ 42,3 GiB | ~6 GiB | ~31K / ~63K tokena | **`--kv-cache-dtype fp8 --max-model-len 49152`**: jedna sesija, KV kvantizovan (mali rizik po kvalitet) |
| `NVIDIA A100 80GB PCIe` | 0,92 × 80 GiB ≈ 73,6 GiB | ~37 GiB | **~180K** / ~360K tokena | **`--max-model-len 65536`, BF16 KV**: bez kompromisa, ~2–3 paralelne sesije |

**Zaključak:** model staje na jedan L40S, ali samo uz FP8 KV keš i kontekst ograničen na 48K. OpenCode sistemski prompt i alati troše oko 10–20K tokena, pa je 32K premalo, a 48K je granično prihvatljivo.
**Preporuka: A100 80GB** (podrazumevano u `runpod.sh`) ako je u katalogu najviše ~1,6× skuplji od L40S. U suprotnom L40S sa FP8 profilom. Odluka se donosi na osnovu `runpod.sh prices`, gde je cena iz kataloga uvek tačna, neposredno pre vašeg odobrenja.
Go/no-go pri startu: vLLM log mora prijaviti KV kapacitet ≥ 65.536 (A100) ili ≥ 49.152 (L40S).

## 4. Runpod (provereno prema docs.runpod.io)

| Stavka | Činjenica |
|---|---|
| API | **REST v2, `https://api.runpod.io/v2`. REST v1 je ukinut** („deprecated and no longer available“). Raniji `rest.runpod.io/v1` iz moje skripte je zamenjen |
| Autentikacija | `Authorization: Bearer <api_key>` |
| Kreiranje | `POST /v2/pods` sa `name`, `image`, `gpu: {id, count}`, `cloud` (`SECURE`/`COMMUNITY`), `disk`, `ports`, `env`, `entrypoint`/`cmd`. **Bez polja za automatsko gašenje** |
| Brisanje | `DELETE /v2/pods/{id}`. `POST /v2/pods/{id}/action {"action":"stop"}` samo zaustavlja (disk se i dalje naplaćuje) |
| Promenljive u podu | `RUNPOD_POD_ID`, `RUNPOD_API_KEY` („pod-scoped API key“). Dokumentacija pokazuje upravo `DELETE …/pods/$RUNPOD_POD_ID` sa ovim ključem. Na tome počiva čuvar unutar poda |
| Katalog i stanje računa | `GET /v2/catalog/gpus` (cene `secure`/`community` po GPU-u), `GET /v2/billing/balance` |
| Skladištenje | Container disk se ne naplaćuje posle zaustavljanja i briše se. Volume disk 0,10 / 0,20 USD po GB mesečno. Network volume 0,07 USD po GB mesečno. **Koristimo samo container disk** (bez `mounts`) |
| Stanje 0 USD | Podovi bez network volume-a se **terminiraju**. Podrazumevani limit potrošnje je 80 USD/h za ceo nalog |
| HTTP proxy | `https://<pod>-8000.proxy.runpod.net`, kroz Cloudflare, **sa 100 s limita po zahtevu**. OpenCode koristi streaming, pa to nije problem. Probni test koristi kratke odgovore |

## 5. OpenCode (provereno prema opencode.ai/docs)

- Aktuelna verzija je **V2**: npm paket `@opencode/cli`, 2.4.3, MIT. Fiksira se u `sandbox/Dockerfile.agent`.
- **Format dozvola je promenjen u odnosu na V1:** sada je to niz `permissions` sa pravilima `{action, resource, effect}`, a pobeđuje poslednje poklapanje. Bez poklapanja važi `ask`. Akcije su `read`, `edit`, `glob`, `grep`, `shell`, `webfetch`, `websearch`, `external_directory`... Naša konfiguracija je prepisana na V2 i **prolazi zvaničnu JSON šemu** (`opencode.ai/config.json`), a namerno pokvarena verzija pada.
- Dokumentacija upozorava: „`shell` runs with the host user's filesystem, process, and network authority“, a `external_directory` je podrazumevano **dozvoljen**. Zato je OS sandbox obavezan (`docs/SECURITY.md`).
- Custom provajder: `providers.<id>` sa `package: "@opencode/ai/providers/openai-compatible"` i `settings.baseURL`. Kredencijal ide preko `env`. Kod nas je to gateway, pa OpenCode nikad ne vidi pravi ključ.
- V2 podrazumevano pokreće deljeni pozadinski servis. U sandbox-u se koristi `opencode run --standalone`.

## 6. Procena budžeta (pre potvrde cena iz kataloga)

| Faza | GPU sati | Napomena |
|---|---|---|
| 1c probni test (start, učitavanje 36 GB, smoke test, 1 zadatak, **čekanje samogašenja**) | ~1,5 | uključuje 15 min neaktivnosti do samobrisanja |
| Verzija B | ~5–8 | 2–3 sesije |
| Rezerva | ~2 | |

Sa A100 80GB ili L40S u rasponu od ~0,8 do 1,7 USD/h, ukupno je **~7–19 USD**. Tvrdi stop je na 20 USD, a prepaid kredit 25 USD bez automatske dopune. Tačan iznos se izračunava iz kataloga pre zahteva za odobrenje.

## Izvori

- Hugging Face: [Nanbeige4.3-33B-INT8](https://huggingface.co/Nanbeige/Nanbeige4.3-33B-INT8) (README, `config.json`, `recipe.yaml`, API), [Nanbeige4.3-33B](https://huggingface.co/Nanbeige/Nanbeige4.3-33B)
- vLLM: [Tool calling](https://docs.vllm.ai/en/latest/features/tool_calling/), [Quantized KV cache](https://docs.vllm.ai/en/latest/features/quantization/quantized_kvcache/), [Reasoning outputs](https://docs.vllm.ai/en/latest/features/reasoning_outputs/), izvorni kod `vllm==0.32.0` (PyPI wheel), [PyPI metapodaci 0.32–0.34](https://pypi.org/project/vllm/)
- Runpod: [API v2](https://docs.runpod.io/api-reference-v2/overview), [Create a pod](https://docs.runpod.io/api-reference-v2/pods/create-a-pod), [Manage Pods](https://docs.runpod.io/pods/manage-pods), [Environment variables](https://docs.runpod.io/pods/templates/environment-variables), [Pricing](https://docs.runpod.io/pods/pricing), [GPU types](https://docs.runpod.io/references/gpu-types), [Expose ports](https://docs.runpod.io/pods/configuration/expose-ports), [Account balance](https://docs.runpod.io/api-reference-v2/billing/get-the-account-balance)
- OpenCode: [Permissions](https://opencode.ai/docs/permissions/), [Providers](https://opencode.ai/docs/providers/), [Config](https://opencode.ai/docs/config/), [CLI](https://opencode.ai/docs/cli/), [Network](https://opencode.ai/docs/network/), [Migrate from V1](https://opencode.ai/docs/migrate-v1/), [JSON šema](https://opencode.ai/config.json)
