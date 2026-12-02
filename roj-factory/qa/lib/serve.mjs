// Minimal static server for a built site (dist/). Mirrors Cloudflare Pages:
// /path/ -> /path/index.html, unknown paths -> 404.html with status 404.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const root = process.argv[2];
const port = Number(process.argv[3] ?? 4321);
if (!root) { console.error("usage: serve.mjs <dist> [port]"); process.exit(2); }

const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript",
  ".json": "application/json", ".xml": "application/xml", ".txt": "text/plain",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
};

async function resolve(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath.split("?")[0])).replace(/^(\.\.[/\\])+/, "");
  const candidates = clean.endsWith("/") ? [join(clean, "index.html")] : [clean, join(clean, "index.html")];
  for (const c of candidates) {
    const p = join(root, c);
    try { if ((await stat(p)).isFile()) return p; } catch {}
  }
  return null;
}

createServer(async (req, res) => {
  const file = await resolve(req.url ?? "/");
  if (file) {
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
    return res.end(await readFile(file));
  }
  try {
    const body = await readFile(join(root, "404.html"));
    res.writeHead(404, { "content-type": types[".html"] }); res.end(body);
  } catch { res.writeHead(404); res.end("Not found"); }
}).listen(port, "127.0.0.1", () => console.log(`serving ${root} on http://127.0.0.1:${port}`));
