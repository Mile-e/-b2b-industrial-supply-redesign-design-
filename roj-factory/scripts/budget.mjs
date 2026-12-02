#!/usr/bin/env node
// Budžetski čuvar. Sabira GPU troškove iz metrics/events.jsonl (kind=gpu) i trenutno
// aktivni pod (metrics/gpu-state.json) i odbija rad iznad limita.
//   budget check   -> exit 0 ako je dozvoljeno nastaviti, 3 ako je limit dostignut
//   budget status  -> ispis potrošnje
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const b = JSON.parse(readFileSync(join(ROOT, "metrics/budget.json"), "utf8"));
const ev = existsSync(join(ROOT, "metrics/events.jsonl")) ? readFileSync(join(ROOT, "metrics/events.jsonl"), "utf8").trim().split("\n").filter(Boolean).map(JSON.parse) : [];
const spent = ev.filter((e) => e.kind === "gpu").reduce((a, e) => a + (e.costUSD ?? 0), 0);
let running = 0, runningHours = 0;
const statePath = join(ROOT, "metrics/gpu-state.json");
if (existsSync(statePath)) {
  const s = JSON.parse(readFileSync(statePath, "utf8"));
  if (s.podId) { runningHours = (Date.now() - Date.parse(s.startedAt)) / 3.6e6; running = runningHours * s.usdPerHour; }
}
const total = spent + running;
const status = { spentUSD: +spent.toFixed(2), runningUSD: +running.toFixed(2), runningHours: +runningHours.toFixed(2), totalUSD: +total.toFixed(2), stopAtUSD: b.stopAtUSD, capUSD: b.experimentCapUSD };
const cmd = process.argv[2] ?? "status";
console.log(JSON.stringify(status));
if (cmd === "check") {
  if (total >= b.stopAtUSD) { console.error(`BUDŽET: potrošeno ${total.toFixed(2)} USD >= ${b.stopAtUSD} USD. Ugasi pod i traži odobrenje.`); process.exit(3); }
  if (runningHours >= b.maxPodRuntimeHours) { console.error(`BUDŽET: pod radi ${runningHours.toFixed(2)} h >= ${b.maxPodRuntimeHours} h.`); process.exit(3); }
}
