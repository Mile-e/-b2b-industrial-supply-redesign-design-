import type { APIRoute } from "astro";
import { site } from "../lib/content";
export const GET: APIRoute = () =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL("/sitemap-index.xml", site.seo.siteUrl)}\n`);
