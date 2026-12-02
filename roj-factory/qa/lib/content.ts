// Loads the content of the site under test, so every test is data-driven:
// the same suite works for version A, version B and the alt-client build.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.env.SITE_DIR;
if (!dir) throw new Error("SITE_DIR is not set (path to the site project)");
const load = (f: string) => JSON.parse(readFileSync(join(dir, "content", f), "utf8"));

export const site = load("site.json");
export const services: any[] = load("services.json");
export const pricing = load("pricing.json");
export const pages = load("pages.json");

export const MAIN_ROUTES = ["/", "/usluge/", "/o-ordinaciji/", "/cenovnik/", "/kontakt/"];
export const ROUTES = [
  ...MAIN_ROUTES,
  ...services.map((s) => `/usluge/${s.slug}/`),
  site.legal.privacyPath,
];
export const digits = (s: string) => s.replace(/\D/g, "");
