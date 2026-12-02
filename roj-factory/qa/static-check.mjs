#!/usr/bin/env node
// Static checks on a built site (dist/): SEO files, security headers, links,
// JS/image budgets, third-party assets, leftovers and secrets.
// usage: node qa/static-check.mjs <site-dir>   -> prints JSON, exit 1 on failure
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, relative, extname, dirname } from "node:path";

const siteDir = process.argv[2];
const dist = join(siteDir, "dist");
const site = JSON.parse(readFileSync(join(siteDir, "content/site.json"), "utf8"));
const services = JSON.parse(readFileSync(join(siteDir, "content/services.json"), "utf8"));
const LIMITS = { jsPerPageKB: 60, imageKB: 400, imagesPerPageKB: 1500, cssPerPageKB: 60 };

const failures = [], warnings = [], info = {};
const fail = (m) => failures.push(m), warn = (m) => warnings.push(m);
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = existsSync(dist) ? walk(dist) : (fail("dist/ ne postoji – sajt nije build-ovan"), []);
const htmlFiles = files.filter((f) => f.endsWith(".html"));
const kb = (p) => statSync(p).size / 1024;

// 1. SEO files
const routes = ["/", "/usluge/", "/o-ordinaciji/", "/cenovnik/", "/kontakt/", site.legal.privacyPath, ...services.map((s) => `/usluge/${s.slug}/`)];
const sitemapFiles = files.filter((f) => /sitemap.*\.xml$/.test(f));
if (!sitemapFiles.length) fail("nema sitemap*.xml");
const sitemapText = sitemapFiles.map((f) => readFileSync(f, "utf8")).join("\n");
for (const r of routes) if (!sitemapText.includes(new URL(r, site.seo.siteUrl).toString())) fail(`sitemap ne sadrži ${r}`);
const robots = join(dist, "robots.txt");
if (!existsSync(robots)) fail("nema robots.txt");
else if (!/^Sitemap:\s*https:\/\//m.test(readFileSync(robots, "utf8"))) fail("robots.txt nema Sitemap: liniju");
if (!existsSync(join(dist, "404.html"))) fail("nema 404.html");
for (const r of routes) if (!existsSync(join(dist, r, "index.html"))) fail(`ruta ne postoji: ${r}`);

// 2. Security headers (Cloudflare Pages _headers)
const headersFile = join(dist, "_headers");
if (!existsSync(headersFile)) fail("nema _headers (bezbednosna zaglavlja za Cloudflare Pages)");
else {
  const h = readFileSync(headersFile, "utf8");
  for (const name of ["Content-Security-Policy", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy", "Strict-Transport-Security"])
    if (!h.includes(name)) fail(`_headers nema ${name}`);
  if (!/frame-ancestors|X-Frame-Options/i.test(h)) fail("_headers nema zaštitu od clickjacking-a (frame-ancestors / X-Frame-Options)");
  if (/unsafe-eval/.test(h)) fail("CSP sadrži unsafe-eval");
  if (/script-src[^;]*unsafe-inline/.test(h)) warn("CSP dozvoljava inline skripte (unsafe-inline)");
}

// 3. Per-page budgets, links, third-party assets, leftovers
const attr = (html, re) => [...html.matchAll(re)].map((m) => m[1]);
info.pages = {};
for (const f of htmlFiles) {
  const html = readFileSync(f, "utf8");
  const page = "/" + relative(dist, f).replace(/index\.html$/, "");
  const srcs = attr(html, /\ssrc="([^"]+)"/g).concat(attr(html, /\ssrcset="([^"]+)"/g).flatMap((s) => s.split(",").map((x) => x.trim().split(" ")[0])));
  const hrefs = attr(html, /\shref="([^"]+)"/g);
  const local = (u) => u.startsWith("/") && !u.startsWith("//");
  let js = 0, css = 0, img = 0;
  for (const u of new Set([...srcs, ...hrefs].filter(local))) {
    const p = join(dist, decodeURI(u.split(/[?#]/)[0]));
    const target = existsSync(p) && statSync(p).isFile() ? p : join(p, "index.html");
    if (!existsSync(target)) { fail(`${page}: pokvaren link/resurs ${u}`); continue; }
    const ext = extname(target);
    if (ext === ".js") js += kb(target);
    if (ext === ".css") css += kb(target);
    if ([".jpg", ".jpeg", ".png", ".webp", ".avif"].includes(ext) && srcs.includes(u)) {
      img += kb(target);
      if (kb(target) > LIMITS.imageKB) fail(`${page}: slika ${u} ima ${kb(target).toFixed(0)} KB (> ${LIMITS.imageKB})`);
    }
  }
  const inlineJs = attr(html, /<script(?![^>]*type="application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/g).join("").length / 1024;
  js += inlineJs;
  info.pages[page] = { jsKB: +js.toFixed(1), cssKB: +css.toFixed(1), imgKB: +img.toFixed(0) };
  if (js > LIMITS.jsPerPageKB) fail(`${page}: JS ${js.toFixed(0)} KB > ${LIMITS.jsPerPageKB}`);
  if (css > LIMITS.cssPerPageKB) warn(`${page}: CSS ${css.toFixed(0)} KB > ${LIMITS.cssPerPageKB}`);
  if (img > LIMITS.imagesPerPageKB) warn(`${page}: slike ukupno ${img.toFixed(0)} KB > ${LIMITS.imagesPerPageKB}`);
  for (const u of srcs.filter((u) => /^(https?:)?\/\//.test(u))) fail(`${page}: resurs treće strane ${u}`);
  for (const m of html.matchAll(/<link[^>]+rel="(?:stylesheet|preload|preconnect|dns-prefetch)"[^>]*href="(https?:\/\/[^"]+)"/g)) fail(`${page}: eksterni ${m[1]}`);
  if (/lorem ipsum|TODO|FIXME|undefined<|>null</i.test(html)) fail(`${page}: ostaci (lorem/TODO/undefined/null)`);
}

// 4. Licence fotografija (content/assets.json). Za objavu (ROJ_RELEASE=1) sve slike moraju biti "final" sa licencom.
const manifestPath = join(siteDir, "content/assets.json");
if (existsSync(manifestPath)) {
  const m = JSON.parse(readFileSync(manifestPath, "utf8"));
  const listed = new Set(m.images.map((i) => i.file));
  const pubImages = existsSync(join(siteDir, "public/images")) ? readdirSync(join(siteDir, "public/images")) : [];
  for (const f of pubImages) if (!listed.has(f)) fail(`slika public/images/${f} nije u manifestu licenci`);
  const notFinal = m.images.filter((i) => i.status !== "final" || !i.license || (!i.source && !i.author));
  info.images = { total: m.images.length, final: m.images.length - notFinal.length };
  if (notFinal.length) (process.env.ROJ_RELEASE === "1" ? fail : warn)(`${notFinal.length} slika nema status "final" sa licencom (npr. ${notFinal[0].file})`);
} else warn("nema content/assets.json (manifest licenci fotografija)");

// 5. Secrets in source and output
const secretRe = /(sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|xox[abp]-[A-Za-z0-9-]{10,})/;
const srcFiles = existsSync(join(siteDir, "src")) ? walk(join(siteDir, "src")) : [];
for (const f of [...srcFiles, ...files.filter((f) => /\.(html|js|css|txt|json)$/.test(f))])
  if (secretRe.test(readFileSync(f, "utf8"))) fail(`moguća tajna u ${relative(siteDir, f)}`);

const out = { ok: failures.length === 0, failures, warnings, info };
console.log(JSON.stringify(out, null, 2));
process.exit(out.ok ? 0 : 1);
