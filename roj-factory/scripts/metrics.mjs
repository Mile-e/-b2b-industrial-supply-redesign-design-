#!/usr/bin/env node
// Evidencija merenja za uporedni test (append-only JSONL: metrics/events.jsonl).
//
//   metrics start   --version A|B [--note "..."]      početak rada na verziji
//   metrics end     --version A|B                     kraj rada
//   metrics human   --version A|B --minutes 12 [--note]   vreme ljudske kontrole
//   metrics fix     --version A|B --count 1 --note "..."  ispravka koju je tražio pregled
//   metrics takeover --version B --task B-007 [--note]   Claude preuzeo zadatak od izvršioca
//   metrics visual  --label X|Y --reviewer ime --scores '{"design":4,...}'  slepa ocena
//   metrics claude  --version A|B [--since ISO] [--until ISO] [--transcripts DIR]
//                   sabira Claude tokene iz Claude Code transkripata u periodu
//   metrics report                                    zbirna tabela (markdown)
import { appendFileSync, readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const EVENTS = join(ROOT, "metrics/events.jsonl");
const prices = JSON.parse(readFileSync(join(ROOT, "metrics/prices.json"), "utf8"));
const [cmd, ...rest] = process.argv.slice(2);
const args = {}; for (let i = 0; i < rest.length; i += 2) args[rest[i].replace(/^--/, "")] = rest[i + 1];
const log = (e) => { const ev = { ts: new Date().toISOString(), ...e }; appendFileSync(EVENTS, JSON.stringify(ev) + "\n"); console.log(JSON.stringify(ev)); };
const need = (k) => { if (!args[k]) { console.error(`--${k} je obavezan`); process.exit(2); } return args[k]; };
const events = () => existsSync(EVENTS) ? readFileSync(EVENTS, "utf8").trim().split("\n").filter(Boolean).map(JSON.parse) : [];

function claudeUsage(since, until, dir) {
  const base = dir ?? join(homedir(), ".claude/projects");
  const files = existsSync(base) ? readdirSync(base).flatMap((d) => {
    const p = join(base, d); return statSync(p).isDirectory() ? readdirSync(p).filter((f) => f.endsWith(".jsonl")).map((f) => join(p, f)) : [];
  }) : [];
  const t = { input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0, messages: 0, costUSD: 0 };
  const seen = new Set();
  for (const f of files) for (const line of readFileSync(f, "utf8").split("\n")) {
    if (!line.includes('"usage"')) continue;
    let e; try { e = JSON.parse(line); } catch { continue; }
    const u = e.message?.usage; if (!u || !e.timestamp) continue;
    if (since && e.timestamp < since) continue; if (until && e.timestamp > until) continue;
    const id = e.message?.id ?? e.uuid; if (seen.has(id)) continue; seen.add(id);
    const model = e.message?.model ?? "claude-opus-5-5";
    const p = prices.claude[model] ?? prices.claude["claude-opus-5-5"];
    const cw1h = u.cache_creation?.ephemeral_1h_input_tokens ?? 0;
    const cw5m = u.cache_creation?.ephemeral_5m_input_tokens ?? Math.max(0, (u.cache_creation_input_tokens ?? 0) - cw1h);
    t.input += u.input_tokens ?? 0; t.output += u.output_tokens ?? 0; t.cacheRead += u.cache_read_input_tokens ?? 0;
    t.cacheWrite5m += cw5m; t.cacheWrite1h += cw1h; t.messages++;
    t.costUSD += ((u.input_tokens ?? 0) * p.inputPerMTok + (u.output_tokens ?? 0) * p.outputPerMTok +
      (u.cache_read_input_tokens ?? 0) * p.cacheReadPerMTok + cw5m * p.cacheWrite5mPerMTok + cw1h * p.cacheWrite1hPerMTok) / 1e6;
  }
  t.costUSD = +t.costUSD.toFixed(4); return t;
}

function report() {
  const ev = events(); const out = {};
  for (const v of ["A", "B"]) {
    const mine = ev.filter((e) => e.version === v);
    const starts = mine.filter((e) => e.kind === "start"), ends = mine.filter((e) => e.kind === "end");
    let wallMin = 0; starts.forEach((s, i) => { if (ends[i]) wallMin += (Date.parse(ends[i].ts) - Date.parse(s.ts)) / 60000; });
    const claude = mine.filter((e) => e.kind === "claude");
    const tasks = ev.filter((e) => e.kind === "task" && e.version === v);
    const gpu = ev.filter((e) => e.kind === "gpu" && e.version === v);
    const qa = mine.filter((e) => e.kind === "qa").at(-1);
    out[v] = {
      wallMinutes: +wallMin.toFixed(0),
      claudeTokens: claude.reduce((a, e) => a + e.usage.input + e.usage.output + e.usage.cacheRead + e.usage.cacheWrite5m + e.usage.cacheWrite1h, 0),
      claudeUSD: +claude.reduce((a, e) => a + e.usage.costUSD, 0).toFixed(2),
      gpuUSD: +gpu.reduce((a, e) => a + (e.costUSD ?? 0), 0).toFixed(2),
      executorTasks: tasks.length,
      failedAttempts: tasks.reduce((a, e) => a + (e.failedAttempts ?? 0), 0),
      claudeTakeovers: mine.filter((e) => e.kind === "takeover").length,
      reviewFixes: mine.filter((e) => e.kind === "fix").reduce((a, e) => a + Number(e.count ?? 1), 0),
      humanMinutes: mine.filter((e) => e.kind === "human").reduce((a, e) => a + Number(e.minutes), 0),
      qaGates: qa ? `${Object.values(qa.gates).filter((g) => g === "pass").length}/${Object.keys(qa.gates).length}` : "-",
    };
    out[v].totalUSD = +(out[v].claudeUSD + out[v].gpuUSD).toFixed(2);
  }
  const rows = Object.keys(out.A);
  console.log("| Metrika | A: Claude Code | B: Claude + Nanbeige |\n|---|---|---|");
  for (const r of rows) console.log(`| ${r} | ${out.A[r]} | ${out.B[r]} |`);
  const vis = ev.filter((e) => e.kind === "visual");
  if (vis.length) console.log(`\nSlepe vizuelne ocene (oznake X/Y otkrivaju se tek posle ocenjivanja): ${vis.length} unosa`);
}

switch (cmd) {
  case "start": case "end": log({ kind: cmd, version: need("version"), note: args.note }); break;
  case "human": log({ kind: "human", version: need("version"), minutes: Number(need("minutes")), note: args.note }); break;
  case "takeover": log({ kind: "takeover", version: need("version"), task: need("task"), note: args.note }); break;
  case "fix": log({ kind: "fix", version: need("version"), count: Number(args.count ?? 1), note: args.note }); break;
  case "visual": log({ kind: "visual", label: need("label"), reviewer: need("reviewer"), scores: JSON.parse(need("scores")), note: args.note }); break;
  case "qa": log({ kind: "qa", version: need("version"), gates: JSON.parse(readFileSync(need("summary"), "utf8")).gates }); break;
  case "claude": {
    const v = need("version");
    const st = events().filter((e) => e.version === v && e.kind === "start").at(-1);
    const since = args.since ?? st?.ts; const until = args.until ?? new Date().toISOString();
    log({ kind: "claude", version: v, since, until, usage: claudeUsage(since, until, args.transcripts) }); break;
  }
  case "report": report(); break;
  default: console.error("komande: start | end | human | fix | takeover | visual | qa | claude | report"); process.exit(2);
}
