// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { readFileSync } from "node:fs";

const site = JSON.parse(readFileSync(new URL("./content/site.json", import.meta.url), "utf8"));

export default defineConfig({
  site: site.seo.siteUrl,
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [sitemap()],
  vite: { plugins: [tailwindcss()] },
});
