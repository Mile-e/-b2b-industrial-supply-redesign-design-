#!/usr/bin/env node
// Lighthouse (mobile) on the main routes of a built site.
// usage: node qa/lighthouse.mjs <site-dir> [port]   -> JSON, exit 1 if below thresholds
import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const siteDir = process.argv[2], port = Number(process.argv[3] ?? 4399);
const THRESHOLDS = { performance: 90, accessibility: 95, "best-practices": 95, seo: 95 };
const ROUTES = ["/", "/usluge/", "/o-ordinaciji/", "/cenovnik/", "/kontakt/"];
const { chromium } = await import("playwright");
const chromePath = process.env.CHROME_PATH ?? chromium.executablePath();

const server = spawn("node", ["qa/lib/serve.mjs", `${siteDir}/dist`, String(port)], { stdio: "ignore" });
await sleep(500);
const chrome = await chromeLauncher.launch({ chromePath, chromeFlags: ["--headless=new", "--no-sandbox"] });
const results = {}; const failures = [];
try {
  for (const r of ROUTES) {
    const { lhr } = await lighthouse(`http://127.0.0.1:${port}${r}`, { port: chrome.port, output: "json", logLevel: "error" });
    const scores = Object.fromEntries(Object.keys(THRESHOLDS).map((k) => [k, Math.round((lhr.categories[k]?.score ?? 0) * 100)]));
    scores.lcpMs = Math.round(lhr.audits["largest-contentful-paint"]?.numericValue ?? 0);
    scores.cls = +(lhr.audits["cumulative-layout-shift"]?.numericValue ?? 0).toFixed(3);
    results[r] = scores;
    for (const [k, min] of Object.entries(THRESHOLDS)) if (scores[k] < min) failures.push(`${r} ${k} ${scores[k]} < ${min}`);
  }
} finally { await chrome.kill(); server.kill(); }
console.log(JSON.stringify({ ok: failures.length === 0, failures, results }, null, 2));
process.exit(failures.length ? 1 : 0);
