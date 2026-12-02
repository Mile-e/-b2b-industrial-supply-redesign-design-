#!/usr/bin/env node
// Slepo vizuelno ocenjivanje: snima obe verzije pod nasumičnim oznakama X i Y.
//   node qa/screenshots.mjs sites/dental-demo-a sites/dental-demo-b
// Rezultat: runs/review-<vreme>/{X,Y}/<strana>-<širina>.png + key.json (ključ NE otvarati
// pre ocenjivanja; ocene se unose sa: npm run metrics -- visual --label X ...).
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { randomInt } from "node:crypto";

const [a, b] = process.argv.slice(2);
if (!a || !b) { console.error("usage: screenshots.mjs <siteA> <siteB>"); process.exit(2); }
const swap = randomInt(2) === 1;
const labels = swap ? { X: b, Y: a } : { X: a, Y: b };
const out = `runs/review-${new Date().toISOString().replace(/[:.]/g, "")}`;
const ROUTES = ["/", "/usluge/", "/o-ordinaciji/", "/cenovnik/", "/kontakt/"];
const WIDTHS = [390, 1440];
const browser = await chromium.launch();
let port = 4501;
for (const [label, dir] of Object.entries(labels)) {
  const server = spawn("node", ["qa/lib/serve.mjs", `${dir}/dist`, String(port)], { stdio: "ignore" });
  await sleep(400);
  mkdirSync(`${out}/${label}`, { recursive: true });
  for (const w of WIDTHS) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
    for (const r of ROUTES) {
      await page.goto(`http://127.0.0.1:${port}${r}`, { waitUntil: "networkidle" });
      const name = r === "/" ? "pocetna" : r.replaceAll("/", "");
      await page.screenshot({ path: `${out}/${label}/${name}-${w}.png`, fullPage: true });
    }
    await page.close();
  }
  server.kill(); port++;
}
await browser.close();
writeFileSync(`${out}/key.json`, JSON.stringify(labels, null, 2));
console.log(`Snimci: ${out}/X i ${out}/Y  (ključ: ${out}/key.json – otvoriti tek posle ocenjivanja)`);
