# Zamena izvršnog AI modela

Platforma je projektovana tako da Nanbeige bude **zamenljiv deo**. Šabloni, biblioteka komponenti, specifikacije, QA kapije, merenje i sandbox ne zavise od izbora modela.

## Tri nivoa zamene

| Nivo | Šta se menja | Kako | Izmena koda |
|---|---|---|---|
| 1. **Model** (najčešće) | drugi OpenAI-kompatibilan model: hostovani API (npr. Qwen, DeepSeek, Kimi, GLM preko provajdera ili OpenRouter-a) ili sopstveni vLLM/SGLang | novi profil `config/models/<ime>.env` (URL, ID modela, **putanja** do fajla sa ključem) i `--profile` u `roj-exec` | **nema** |
| 2. **Agentski alat** (image se bira sa `ROJ_OPENCODE_IMAGE`, podrazumevano `roj-agent:opencode-2.4.3`) | drugi agent umesto OpenCode-a (npr. Aider, mini-swe-agent) | nova grana u funkciji `run_executor` (`scripts/roj-exec`) i image sa tim alatom. Sandbox, gateway, čuvar putanja, provera i merenje ostaju isti | ~10 linija |
| 3. **Bez spoljnog izvršioca** | Claude Code radi zadatak sam (verzija A) | `npm run metrics -- takeover --version B --task <id>` za evidenciju | nema |

Zašto zamena modela ne zahteva izmenu koda: agent uvek zove `http://gateway:8080/v1` sa modelom `executor`. Gateway (`sandbox/gateway/server.mjs`) prepisuje ime modela, dodaje ključ i šalje zahtev pravom provajderu. **Dokaz:** `bash sandbox/test/model-swap-test.sh`. Isti agent i isti zahtev idu na dva različita „provajdera“ sa dva različita ključa (2/2 PASS).

## Kriterijumi za novog kandidata

Isti postupak kao za Nanbeige, kako bi poređenje bilo pošteno:
1. Licenca dozvoljava komercijalnu upotrebu izlaza.
2. `scripts/gpu/smoke.sh` (ili isti zahtevi ka API-ju): tool calling ≥ 4/5, ≥ 15 tok/s.
3. `scripts/roj-exec` na `specs/dental-demo/tasks/_example.md`: prolaz u ≤ 2 pokušaja.
4. Pun eksperiment po `docs/EXPERIMENT_PROTOCOL.md`, sa istim pravilom odlučivanja.

## Šablon profila

`config/models/openai-compatible.example.env`. Profil sadrži samo URL, ID modela i **putanju** do ključa. Sam ključ je u `~/.config/roj/keys/<ime>.key` (dozvole 600) i nikad ne ide u repozitorijum.
