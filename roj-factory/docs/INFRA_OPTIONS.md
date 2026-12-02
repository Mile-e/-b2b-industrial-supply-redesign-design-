# Nanbeige4.3-33B: gotov API ili RunPod GPU

Stanje provereno 2. decembra 2026. Pre faze 1c proveriti ponovno: za 5 minuta, spisak ispod.

## 1. Da li postoji gotov API?

**Ne, trenutno ne postoji pouzdan provajder.**

| Izvor | Nalaz |
|---|---|
| Hugging Face (stranice modela) | Instrukcioni model i zvanične INT4 i INT8 varijante: „not deployed by any Inference Provider“ |
| Zvanični API (Nanbeige / BOSS Zhipin) | Ne postoji. Model je objavljen samo kao otvorene težine |
| Artificial Analysis | Navodi samo „Nanbeige“ kao provajdera, sa cenom 0,00 USD (placeholder, nije stvarna ponuda) |
| OpenRouter | Nije pronađen |
| Groq | Pominje se samo uz filter za **Base** model na HF. Nije potvrđeno da služi instrukcioni model |
| LLM Reference | „No tracked provider pricing“ |

**Kontrolna lista pre faze 1c:** HF model stranica (Inference Providers), OpenRouter pretraga „nanbeige“, Together, Fireworks, DeepInfra, Groq, Novita.
Ako se pojavi provajder: OpenCode se povezuje na njegov OpenAI-kompatibilni endpoint tako što se u `config/opencode.sandbox.json` promeni samo `baseURL`, bez GPU-a.
**Procena troška preko API-ja:** verzija B ima oko 25–40 zadataka × agentska petlja ≈ 5–10 M ulaznih i 0,3–0,6 M izlaznih tokena. Po tipičnoj ceni za gust 33B model (~0,2–0,4 USD ulaz, ~0,8–1,5 USD izlaz po M) to je **~1,5–5 USD**, jeftinije i jednostavnije od GPU-a.

## 2. RunPod + L40S + vLLM

| Stavka | Vrednost |
|---|---|
| Težine | Zvanični `Nanbeige/Nanbeige4.3-33B-INT8` (~34 GB). Rezerva: zajednički `primitive-ai/Nanbeige4.3-33B-FP8` (W8A8, 33,4 GiB, vLLM 0.32.0, objavljen start ~171 s) |
| GPU | 1× L40S 48 GB (FP8/INT8 podržan). Ostaje ~10 GB za KV cache, pa je kontekst 64K realan |
| Slika | `vllm/vllm-openai:v0.32.0` |
| Parametri (zvanični model card) | `--enable-auto-tool-choice --tool-call-parser qwen3_coder --reasoning-parser qwen3`. Model card preporučuje XML format tool poziva |
| Cena GPU-a | Secure L40S ~1,09 USD/h (posle povećanja u sept. 2026), Community ~0,79 USD/h. **Potvrditi u konzoli** |
| Pokretanje | Preuzimanje ~34 GB sa HF-a + učitavanje ≈ 8–15 min ≈ 0,15–0,30 USD po startu |
| Skladištenje | **0 USD**: `volumeInGb: 0`, bez network volume-a, pod se uvek **terminira** (ne zaustavlja). Zaustavljen pod i dalje naplaćuje volume disk (0,20 USD/GB mesečno) |
| Prenos podataka | Bez naknade |

### Procena budžeta eksperimenta (L40S Secure, 1,09 USD/h)

| Faza | GPU sati | USD |
|---|---|---|
| 1c probni test (start, smoke test, 1 stvarni zadatak) | ~1–1,5 | ~1,1–1,6 |
| Verzija B (2–3 sesije po 2–3 h, sa startovima) | ~5–8 | ~5,5–8,7 |
| Rezerva za ponavljanje i greške | ~2 | ~2,2 |
| **Ukupno planirano** | **~8–11,5** | **~9–12,5** |

Tvrda granica u `metrics/budget.json`: rad se zaustavlja na **20 USD**. Prepaid kredit je **25 USD bez automatske dopune**.

## 3. Tool calling i kompatibilnost sa OpenCode-om

- OpenCode se povezuje preko `@ai-sdk/openai-compatible` (custom provajder), pa vLLM endpoint radi bez dodatnog koda.
- vLLM pretvara Nanbeige-ove tool pozive u OpenAI format preko `qwen3_coder` parsera, kako preporučuje model card.
- **Rizik:** jedan zajednički repozitorijum (KatterMobile NVFP4) tvrdi da je izvorni XML format modela nekompatibilan sa ugrađenim parserima i nudi sopstveni `nanbeige_xml` plugin. To je u suprotnosti sa zvaničnim model card-om. **Prvi test faze 1c (`scripts/gpu/smoke.sh`) to proverava:** potrebno je ≥ 4/5 ispravnih tool poziva.
- OpenCode šalje custom provajderima samo tekst (slike se odbacuju). Za nas to nije problem: vizuelnu kontrolu radi Claude, a Nanbeige ne treba da vidi snimke ekrana.
- Rezervni plan ako tool calling ne radi: Nanbeige vraća kompletne fajlove ili unified diff, a `roj-exec` ih primenjuje (opcija B iz plana faze 0).

## 4. Licenca i komercijalna upotreba

- Nanbeige4.3-33B: **Apache 2.0**. Komercijalna upotreba je dozvoljena, kao i izmene i hosting za sopstvene potrebe. Obaveza navođenja licence važi samo pri redistribuciji težina, a to ne radimo.
- Kod koji model generiše pripada nama i klijentu. Licenca modela ne postavlja ograničenja na izlaz.
- Zajedničke kvantizacije (FP8, AWQ) imaju sopstvene kartice. Pre upotrebe proveriti da nasleđuju Apache 2.0. Zvanični INT8 je prvi izbor upravo zato.
- Benchmark tvrdnje proizvođača **nisu nezavisno potvrđene**. Jedna analiza navodi da su vrednosti SWE-Bench Pro u tabeli verovatno zamenjene. Zato je merenje (EXPERIMENT_PROTOCOL.md) presudno.

## 5. Preporuka

1. Pre faze 1c ponovo proveriti spisak API provajdera. **Ako postoji pouzdan API, koristiti njega**, bez GPU-a.
2. Ako ne postoji: RunPod L40S Secure, zvanični INT8, pod se terminira posle svake sesije.
3. Faza 1c traje najviše 1,5 h GPU-a, uz jasne go/no-go kriterijume (`docs/READINESS_REPORT.md`).

## Izvori

- [Hugging Face – Nanbeige4.3-33B](https://huggingface.co/Nanbeige/Nanbeige4.3-33B), [INT8](https://huggingface.co/Nanbeige/Nanbeige4.3-33B-INT8), [INT4](https://huggingface.co/Nanbeige/Nanbeige4.3-33B-INT4)
- [primitive-ai/Nanbeige4.3-33B-FP8](https://huggingface.co/primitive-ai/Nanbeige4.3-33B-FP8), [KatterMobile NVFP4 (nanbeige_xml parser)](https://huggingface.co/KatterMobile/Nanbeige4.3-33B-WSP-MAX-NVFP4-QAD)
- [Artificial Analysis – provajderi](https://artificialanalysis.ai/models/nanbeige4-3-33b/providers), [LLM Reference](https://www.llmreference.com/model/nanbeige4.3-33b), [MarkTechPost](https://www.marktechpost.com/2026/10/25/nanbeige-releases-nanbeige4-3-33b-open-agentic-coding-model/), [Thaki Cloud](https://thakicloud.com/tech-blog/en/news/nanbeige43-33b-open-agentic-teacher/)
- [RunPod – naplata](https://docs.runpod.io/references/billing-information), [RunPod – cene podova](https://docs.runpod.io/pods/pricing), [RunPod – promena cena sept. 2026](https://pricingsaas.com/companies/runpod/diffs/2026W37)
- [OpenCode – provajderi](https://opencode.ai/docs/providers), [OpenCode – dozvole](https://opencode.ai/docs/permissions/), [LiteLLM – OpenCode (samo tekst za custom provajdere)](https://docs.litellm.ai/docs/tutorials/opencode_integration)
