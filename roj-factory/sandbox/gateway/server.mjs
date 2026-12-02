// ROJ LLM gateway – jedini izlaz izvršnog agenta ka modelu.
//
// * Agent (u kontejneru bez interneta) vidi samo http://gateway:8080/v1 i model "executor".
// * Gateway jedini zna stvarni endpoint i API ključ (ključ se čita iz FAJLA, ne iz env-a,
//   pa ga nema u `docker inspect`, logovima ni promptovima).
// * Propušta samo GET /v1/models i POST /v1/chat/completions; sve ostalo 403.
// * Zamena modela = promena UPSTREAM_BASE_URL / UPSTREAM_MODEL (bilo koji OpenAI-kompatibilni API).
// * Beleži samo metapodatke i tokene (bez sadržaja zahteva, bez zaglavlja).
// * Tvrdi limit tokena po pokretanju (MAX_TOKENS_PER_RUN) -> 429.
import { createServer } from "node:http";
import { readFileSync, appendFileSync } from "node:fs";

const UPSTREAM = (process.env.UPSTREAM_BASE_URL ?? "").replace(/\/$/, "");
const MODEL = process.env.UPSTREAM_MODEL ?? "";
const KEY_FILE = process.env.UPSTREAM_API_KEY_FILE ?? "/run/secrets/upstream_key";
const MAX_TOKENS = Number(process.env.MAX_TOKENS_PER_RUN ?? 3_000_000);
const MAX_BODY = 8 * 1024 * 1024;
const LOG = process.env.USAGE_LOG ?? "/logs/usage.jsonl";
const EXTRA_BODY = JSON.parse(process.env.UPSTREAM_EXTRA_BODY || "{}"); // npr. chat_template_kwargs
if (!UPSTREAM || !MODEL) { console.error("UPSTREAM_BASE_URL i UPSTREAM_MODEL su obavezni"); process.exit(2); }
let KEY = "";
try { KEY = readFileSync(KEY_FILE, "utf8").trim(); } catch { console.error("upozorenje: nema fajla sa ključem, šaljem bez Authorization"); }

const totals = { prompt: 0, completion: 0, requests: 0 };
const log = (o) => { try { appendFileSync(LOG, JSON.stringify({ ts: new Date().toISOString(), ...o }) + "\n"); } catch {} };
const deny = (res, code, msg) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify({ error: { message: msg } })); };

createServer(async (req, res) => {
  const t0 = Date.now();
  const path = (req.url ?? "").split("?")[0];
  if (req.method === "GET" && path === "/healthz") return res.end("ok");
  if (req.method === "GET" && path === "/v1/models")
    return res.end(JSON.stringify({ object: "list", data: [{ id: "executor", object: "model", owned_by: "roj" }] }));
  if (req.method !== "POST" || path !== "/v1/chat/completions") { log({ blocked: `${req.method} ${path}` }); return deny(res, 403, "not allowed"); }
  if (totals.prompt + totals.completion >= MAX_TOKENS) { log({ blocked: "token budget" }); return deny(res, 429, "token budget for this run exhausted"); }

  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > MAX_BODY) return deny(res, 413, "body too large"); chunks.push(c); }
  let body;
  try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { return deny(res, 400, "invalid json"); }
  body = { ...body, ...EXTRA_BODY, model: MODEL };
  if (body.stream) body.stream_options = { ...(body.stream_options ?? {}), include_usage: true };

  let up;
  try {
    up = await fetch(`${UPSTREAM}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", ...(KEY ? { authorization: `Bearer ${KEY}` } : {}) },
      body: JSON.stringify(body),
    });
  } catch (e) { log({ error: "upstream unreachable" }); return deny(res, 502, "upstream unreachable"); }

  res.writeHead(up.status, { "content-type": up.headers.get("content-type") ?? "application/json" });
  let usage = null, tail = "";
  const dec = new TextDecoder();
  for await (const chunk of up.body) {
    res.write(chunk);
    tail = (tail + dec.decode(chunk, { stream: true })).slice(-65536);
  }
  res.end();
  // usage: poslednji SSE "data:" sa usage poljem, ili ceo JSON odgovor
  for (const line of tail.split("\n").reverse()) {
    const s = line.replace(/^data:\s*/, "").trim();
    if (!s.startsWith("{")) continue;
    try { const j = JSON.parse(s); if (j.usage) { usage = j.usage; break; } } catch {}
  }
  if (!usage) { try { usage = JSON.parse(tail).usage ?? null; } catch {} }
  totals.requests++; totals.prompt += usage?.prompt_tokens ?? 0; totals.completion += usage?.completion_tokens ?? 0;
  log({ status: up.status, ms: Date.now() - t0, stream: !!body.stream, prompt_tokens: usage?.prompt_tokens ?? null,
        completion_tokens: usage?.completion_tokens ?? null, total_prompt: totals.prompt, total_completion: totals.completion });
}).listen(8080, "0.0.0.0", () => console.log(`gateway -> ${new URL(UPSTREAM).host} model=${MODEL}`));
