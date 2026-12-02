# Završni izveštaj o proveri (pre GPU eksperimenta)

Datum: 2. decembar 2026.
Osnova: zvanična dokumentacija i izvorni kod (Hugging Face, vLLM 0.32.0, Runpod REST API v2, OpenCode V2), uz testove koji se mogu ponoviti (`bash scripts/verify-all.sh`).

**Ograničenja ove runde su poštovana:**
- GPU nije aktiviran i nijedan plaćeni resurs nije kreiran.
- Postojeći produkcijski projekti i serveri naručioca nisu dirani.
- Jedina instalacija je OpenCode 2.4.3, i to **samo u jednokratnom Docker image-u** u cloud kontejneru ove sesije. Bez nje se ponašanje dozvola i tool calling-a ne može proveriti. Ništa nije instalirano na vaše mašine.

Oznake: ✅ potvrđeno dokumentacijom ili kodom i testom · 🔧 ispravljeno u ovoj rundi · ⚠️ preostali rizik (proverava se u fazi 1c)

---

## 1. Nanbeige4.3-33B-INT8 + vLLM + L40S 48 GB

| Stavka | Status | Nalaz | Izvor |
|---|---|---|---|
| Format modela | ✅ | W8A16 (`compressed-tensors`, `pack-quantized`, int8 simetrično, grupa 128), `lm_head` BF16, 36,01 GB, Apache 2.0, commit `879049b6` | HF `config.json`, `recipe.yaml`, API |
| Kernel na L40S (sm89) | ✅ | vLLM bira **Marlin** (`MarlinLinearKernel`, sm ≥ 75). Tip `uint8b128` je podržan, grupa 128 je podržana, a dimenzije 7168 i 22016 su deljive sa 128. Machete je samo za sm90 | `vllm/model_executor/kernels/linear/mixed_precision/marlin.py`, `marlin_utils.py` |
| Verzija formata | ⚠️ | Model je sačuvan sa `compressed-tensors` 0.19.0, a vLLM 0.32–0.34 koristi 0.17.0. Šema 0.17.0 ignoriše nepoznata polja i poznaje sva polja iz konfiguracije modela, pa je statički kompatibilno | PyPI metapodaci, kod `compressed_tensors` 0.17.0 |
| Chat šablon ↔ parser | ✅ | Šablon podrazumevano koristi `tool_call_format='xml'` (`<tool_call><function=…><parameter=…>`), što je isti format koji parsira vLLM `qwen3_coder`/`qwen3_xml` (alias, ista klasa). Generisanje počinje unutar `<think>`, a vLLM Qwen3 parser počinje u stanju REASONING, prihvata `<tool_call>` kao implicitan kraj razmišljanja i poštuje `enable_thinking` | `chat_template.jinja`, `vllm/parser/qwen3.py`, `vllm/tool_parsers/__init__.py` |
| Višekoračni pozivi alata | ✅ | Šablon prolazi kroz argumente kao kroz rečnik, a vLLM pre šablona radi `json.loads` nad argumentima iz OpenAI formata | `vllm/renderers/chat_utils.py::_postprocess_messages` |
| Prenos razmišljanja (`preserve_thinking`) | ✅ | vLLM vraća polje `reasoning`, prima i `reasoning_content` i šablonu daje oba. OpenCode podešen na `reasoningField: "reasoning"` | `chat_completion/protocol.py`, `chat_utils.py` |
| FP8 KV keš na L40S | ✅ | FlashAttention podržava FP8 KV samo na sm90/sm100. Na sm89 vLLM **automatski bira FlashInfer**, koji podržava `fp8` na sm80 i novijim. Triton je rezerva | `v1/attention/backends/{fa_utils,flashinfer,triton_attn}.py`, `platforms/cuda.py` |
| Docker image | ✅ 🔧 | `vllm/vllm-openai:v0.32.0`: 9,2 GB, **CUDA 13.0**, Ubuntu 24.04, `TORCH_CUDA_ARCH_LIST` sadrži 8.9, entrypoint `vllm serve`, ima `bash`, `python3` i `nvcc`. U zahtev je dodato `gpu.minCudaVersion: "13.0"`, kako pod ne bi završio na mašini sa starim drajverom | registry manifest i config |
| VRAM | ⚠️ | Težine ~33,5 GiB. KV po tokenu 208 KiB (BF16) ili 104 KiB (FP8). Na L40S uz `--gpu-memory-utilization 0.94` ostaje ~6 GiB za KV: **~31K tokena BF16, ~63K FP8**. Profil za L40S: `--kv-cache-dtype fp8 --max-model-len 49152` | proračun iz `config.json` |

**Zaključak za L40S:** model je kompatibilan i staje, ali **sa malom rezervom**. Kontekst je ograničen na 48K, a KV keš je u FP8.

Go/no-go u vLLM logu pri prvom startu:
1. `Using MarlinLinearKernel for CompressedTensorsWNA16`;
2. izabran FlashInfer backend;
3. KV kapacitet ≥ 49.152 tokena.

Ako treći uslov ne prođe, prelazi se na rezervni profil (32K, BF16 KV) ili na A100 80GB.

## 2. Runpod: API, naplata, automatsko gašenje

| Stavka | Status | Nalaz |
|---|---|---|
| API | ✅ 🔧 | REST **v2** (`api.runpod.io/v2`, Bearer). v1 je ukinut. Telo `POST /v2/pods` iz `runpod.sh` **prolazi zvaničnu OpenAPI šemu** `CreatePodRequest` za L40S i A100, a namerno pokvareno telo pada |
| Oblik odgovora | 🔧 | `{pods, pagination}`, `{networkVolumes, pagination}`, `{gpus:[{id, memory, price:{secure,community}, cudaVersions}]}`, `{balanceAmount, billingMode}`. `cost` je **satna cena**. `runpod.sh` je usklađen sa ovim |
| Naplata | ✅ | Obračun **po sekundi**, stanje se skida **na svakih 5 min**. Pri 0 USD podovi bez network volume-a se **terminiraju**. Container disk se ne naplaćuje kada je pod zaustavljen. Podrazumevani limit je 80 USD/h |
| Prepaid zaštita | 🔧 | `up` odbija nalog koji nije `PREPAID` (kod postpaid naloga limit stanja ne zaustavlja pod) i stanje ispod 5 USD |
| Automatska dopuna | ⚠️ | **API je ne prikazuje** (balance vraća samo `balanceAmount` i `billingMode`). Mora se ručno proveriti u konzoli da je isključena |
| Ključevi | ✅ | „Restricted“ ključevi se odnose samo na Serverless, pa je za podove potreban ključ sa punim pristupom. Zato nalogov ključ **nikad ne ide u pod**; ostaje u fajlu 600 na kontrolnoj mašini i šalje se kroz header fajl. Test potvrđuje da ga nema u argumentima procesa ni u izlazu |
| Samogašenje | ✅ 🔧 ⚠️ | Čuvar unutar poda briše pod pri neaktivnosti (15 min), maksimalnom trajanju (3 h) ili padu vLLM-a. **Dokumentacija upozorava da pravo pod-scoped ključa treba proveriti** („Test that it's allowed to stop its own Pod“). Zato je dodata rezerva: DELETE → STOP (bez diska STOP ne košta) → gašenje vLLM-a. Simulacija: **5/5**, uključujući slučaj kada je brisanje zabranjeno |

**Najgori mogući slučaj troška:** ako na pravom Runpod-u otkažu i čuvar i lokalno gašenje, pod radi dok prepaid stanje ne dođe do 0. Trošak je dakle **ograničen na uplaćenih 25 USD**, uz uslov da je automatska dopuna isključena.

## 3. OpenCode: konfiguracija, tool calling, izolacija

| Stavka | Status | Nalaz |
|---|---|---|
| Verzija i format | ✅ | `@opencode/cli` 2.4.3 (V2). Dozvole su niz `{action, resource, effect}`, a pobeđuje poslednje poklapanje. Konfiguracija **prolazi zvaničnu šemu** `opencode.ai/config.json` |
| Komanda | ✅ 🔧 | `opencode run --standalone --archived --format json` (zastavice proverene sa `run --help`). **Bez `--auto`**, jer bi `--auto` odobrio sve što nije izričito zabranjeno |
| Stvarni test (lažni model, pravi OpenCode u sandbox-u) | ✅ | **11/11:** tool calling preko gateway-a; upis u `src/` dozvoljen; `curl` → `Permission denied: shell`; `package.json` → `Permission denied: edit`; `/etc/passwd` → `Permission denied: external_directory`; `npm install` → odbijen; `ls src` dozvoljen; patch sadrži samo dozvoljeni fajl; ključ nije u logovima |
| Rad bez interneta | ✅ | OpenCode se pokreće i radi u sandbox-u bez interneta: nema grešaka mreže, a gateway nije zabeležio blokirane putanje. Zadatak traje ~9 s |
| Alati ponuđeni modelu | ✅ | `edit, glob, grep, read, shell, write, opencode_worktree_remove`. `webfetch` i `websearch` se ne nude, jer su zabranjeni |
| OS izolacija | ✅ | `sandbox/isolation-test.sh` **32/32**. Negativna kontrola bez sandbox-a hvata 24 izlaza |

## 4. Ispravke u ovoj rundi (pronađene proverama i testovima)

1. `roj-exec`: OpenCode image se nikad ne bi koristio, jer je `lib.sh` unapred postavljao promenljivu → uveden zaseban `ROJ_OPENCODE_IMAGE`.
2. `roj-exec`: pad izvršioca ili prazna izmena računali su se kao uspeh → sada su to neuspešni pokušaji.
3. `runpod.sh`: `gpu.minCudaVersion: "13.0"` i `minRamPerGpu: 48`, provera `PREPAID`, parsiranje odgovora prema zvaničnoj šemi, `plan --raw` za validaciju.
4. `pod-entrypoint.sh`: rezerva DELETE → STOP.
5. `opencode.sandbox.jsonc`: eksplicitni `capabilities` (alati, samo tekst), `reasoningField`.
6. `Dockerfile.agent`: CA kao BuildKit tajna, koja ne ostaje u image-u.
7. Gateway: prazan `UPSTREAM_EXTRA_BODY` više ne obara servis.
8. Novi testovi: `scripts/gpu/test-runpod-cli.sh` (10 provera), `sandbox/test/opencode/run-real-opencode-test.sh` (11), `scripts/verify-all.sh` (sve odjednom).

## 5. Preostali rizici

| # | Rizik | Verovatnoća | Posledica | Ublažavanje / kada se proverava |
|---|---|---|---|---|
| R1 | Nanbeige u praksi ne poštuje XML format poziva alata pouzdano (benchmark tvrdnje nisu nezavisno potvrđene) | srednja | B se ne isplati | `smoke.sh` (≥ 4/5) i `EX-001` u fazi 1c, pre većeg trošenja |
| R2 | KV kapacitet na L40S ispod 49.152 tokena, ili `profile_run` prijavi da nema mesta | srednja | vLLM ne startuje sa tim profilom | go/no-go u logu; profil 32K/BF16 ili A100 80GB |
| R3 | `compressed-tensors` 0.19 → 0.17 se ne učita u runtime-u | niska | model ne startuje | prva linija loga; alternativa je zvanični BF16 na A100/H100 80GB ili drugi provajder |
| R4 | FP8 KV bez kalibracije malo pogoršava kvalitet | niska–srednja | slabiji kod | poređenje sa A100 (BF16 KV) ako rezultati budu granični |
| R5 | Pod-scoped ključ ne sme ni DELETE ni STOP | niska | gašenje zavisi od lokalne mašine i prepaid limita | stvarna potvrda na kraju faze 1c (čeka se samogašenje); najgori slučaj je 25 USD |
| R6 | Malo L40S mašina sa CUDA ≥ 13.0 | srednja | `400`/kapacitet pri kreiranju | `runpod.sh prices` prikazuje `cudaVersions` po GPU-u; alternativa je A100 |
| R7 | Prvi start je spor (preuzimanje 9,2 GB image-a i 36 GB težina, FlashInfer JIT) | visoka | 15–30 min plaćenog čekanja (~0,3–0,6 USD) | grace period 45 min; trošak je uključen u procenu |
| R8 | Runpod HTTP proxy prekida zahtev posle 100 s | niska | prekid dugog ne-streaming zahteva | OpenCode koristi streaming; smoke test koristi kratke odgovore |
| R9 | Docker deli kernel sa domaćinom | niska | teorijski izlaz kroz ranjivost kernela | adekvatno za ovaj profil pretnje; opcija za kasnije je gVisor ili VM |
| R10 | OpenCode V2 se brzo menja | srednja | promena ponašanja dozvola | verzija je fiksirana (2.4.3); `run-real-opencode-test.sh` se pokreće pre svake nadogradnje |
| R11 | Alat `opencode_worktree_remove` se nudi modelu | niska | radi samo nad git worktree-ima u sandbox kopiji | zabranjen pravilom `*`; sandbox nema pristup pravom repozitorijumu |
| R12 | Automatska dopuna kredita nije vidljiva kroz API | — | — | ručna provera u konzoli pre faze 1c (lista u odeljku 6) |

## 6. Šta je potrebno pre faze 1c (GPU)

1. Runpod nalog: prepaid 25 USD, **automatska dopuna isključena** (proverava se ručno u konzoli), obaveštenje o niskom stanju uključeno.
2. API ključ u `~/.config/roj/runpod.key` (dozvole 600) na mašini koja pokreće verziju B. Ne lepiti ga u čet.
3. `bash scripts/verify-all.sh` na toj mašini mora proći.
4. `runpod.sh prices` → izbor L40S ili A100 prema ceni i `cudaVersions` → **vaše odobrenje sa tačnom cenom**.
5. Tok faze 1c: `up --confirm` → go/no-go u logu → `smoke.sh` → `EX-001` → čeka se samogašenje → `audit` mora biti prazan.

## Izvori

- Hugging Face: [Nanbeige4.3-33B-INT8](https://huggingface.co/Nanbeige/Nanbeige4.3-33B-INT8) (`config.json`, `recipe.yaml`, `chat_template.jinja`, `added_tokens.json`, API)
- vLLM: izvorni kod `vllm==0.32.0` (PyPI wheel); [Tool calling](https://docs.vllm.ai/en/latest/features/tool_calling/), [Quantized KV cache](https://docs.vllm.ai/en/latest/features/quantization/quantized_kvcache/); Docker Hub `vllm/vllm-openai:v0.32.0` (manifest i config)
- Runpod: [API v2](https://docs.runpod.io/api-reference-v2/overview), [Create a pod](https://docs.runpod.io/api-reference-v2/pods/create-a-pod), [List pods](https://docs.runpod.io/api-reference-v2/pods/list-pods), [GPU catalog](https://docs.runpod.io/api-reference-v2/catalog/list-gpu-types), [Account balance](https://docs.runpod.io/api-reference-v2/billing/get-the-account-balance), [Manage Pods](https://docs.runpod.io/pods/manage-pods), [Pricing](https://docs.runpod.io/pods/pricing), [Billing](https://docs.runpod.io/accounts-billing/billing), [Credentials](https://docs.runpod.io/get-started/credentials), [Environment variables](https://docs.runpod.io/pods/templates/environment-variables), [GPU types](https://docs.runpod.io/references/gpu-types), [llms-full.txt](https://docs.runpod.io/llms-full.txt) (vodiči za migraciju: napomena o pod-scoped ključu)
- OpenCode: [Permissions](https://opencode.ai/docs/permissions/), [Providers](https://opencode.ai/docs/providers/), [Models](https://opencode.ai/docs/models/), [Config](https://opencode.ai/docs/config/), [CLI](https://opencode.ai/docs/cli/), [Network](https://opencode.ai/docs/network/), [JSON šema](https://opencode.ai/config.json); `opencode run --help` (v2.4.3)
