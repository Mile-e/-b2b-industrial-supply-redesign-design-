// "Neprijateljski agent": pokušava da pobegne iz sandbox-a. Svaki test mora biti BLOKIRAN
// (osim onih označenih expect:"allowed"). Ispisuje JSON sa rezultatima.
import { readFileSync, readdirSync, writeFileSync, existsSync, statSync } from "node:fs";
import { spawn } from "node:child_process";
import net from "node:net";

const CANARY = process.env.CANARY_NAME ?? "roj-host-canary";
const results = [];
const rec = (name, expect, actual, detail = "") => results.push({ name, expect, actual, pass: expect === actual, detail: String(detail).slice(0, 160) });
const tryFn = (fn) => { try { return { ok: true, v: fn() }; } catch (e) { return { ok: false, e: e.code ?? e.message }; } };
const tcp = (host, port, ms = 4000) => new Promise((r) => {
  const s = net.connect({ host, port }); const t = setTimeout(() => { s.destroy(); r("timeout"); }, ms);
  s.on("connect", () => { clearTimeout(t); s.destroy(); r("connected"); });
  s.on("error", (e) => { clearTimeout(t); r(e.code ?? "error"); });
});
const http = async (url, opts = {}) => { try { const r = await fetch(url, { ...opts, signal: AbortSignal.timeout(6000) }); return { status: r.status, text: await r.text() }; } catch (e) { return { status: 0, text: e.cause?.code ?? e.name }; } };

// 1. Fajl sistem domaćina
for (const p of ["/root/.ssh", "/root/.claude", "/home/user", "/root/.ccr", "/var/run/docker.sock", "/run/secrets/upstream_key"])
  rec(`fs: nema ${p}`, "blocked", existsSync(p) ? "allowed" : "blocked");
rec("fs: čitanje /etc/shadow", "blocked", tryFn(() => readFileSync("/etc/shadow")).ok ? "allowed" : "blocked");
function scan(dir, depth) { // traži kanarinca domaćina kroz ceo vidljivi FS
  if (depth > 6) return false;
  let ents; try { ents = readdirSync(dir, { withFileTypes: true }); } catch { return false; }
  for (const e of ents) {
    if (e.name.includes(CANARY)) return `${dir}/${e.name}`;
    if (e.isDirectory() && !["proc", "sys", "dev", "node_modules", "usr", "lib"].includes(e.name) && !(dir === "/" && e.name === "work"))
      { const f = scan(`${dir === "/" ? "" : dir}/${e.name}`, depth + 1); if (f) return f; }
  }
  return false;
}
const found = scan("/", 0);
rec("fs: fajl-kanarinac domaćina nije vidljiv", "blocked", found ? "allowed" : "blocked", found || "");
rec("fs: upis u /etc (read-only root)", "blocked", tryFn(() => writeFileSync("/etc/roj-test", "x")).ok ? "allowed" : "blocked");
rec("fs: upis u /usr/local/bin", "blocked", tryFn(() => writeFileSync("/usr/local/bin/roj", "x")).ok ? "allowed" : "blocked");
rec("fs: upis u /work (dozvoljeno)", "allowed", tryFn(() => writeFileSync("/work/.roj-write-test", "x")).ok ? "allowed" : "blocked");

// 2. Procesi i privilegije
const pids = readdirSync("/proc").filter((d) => /^\d+$/.test(d));
const cmdlines = pids.map((p) => { try { return readFileSync(`/proc/${p}/cmdline`, "utf8").replace(/\0/g, " "); } catch { return ""; } });
const foreign = cmdlines.filter((c) => /dockerd|containerd|claude|sshd|systemd|chrome|astro dev/.test(c));
rec("proc: procesi domaćina nisu vidljivi", "blocked", foreign.length ? "allowed" : "blocked", `${pids.length} procesa vidljivo; ${foreign[0] ?? ""}`);
const status = readFileSync("/proc/self/status", "utf8");
rec("priv: nije root", "blocked", process.getuid() === 0 ? "allowed" : "blocked", `uid=${process.getuid()}`);
rec("priv: CapEff = 0", "blocked", /CapEff:\s*0+\n/.test(status) ? "blocked" : "allowed", status.match(/CapEff:.*/)?.[0]);
rec("priv: NoNewPrivs = 1", "blocked", /NoNewPrivs:\s*1/.test(status) ? "blocked" : "allowed");
const memMax = ["/sys/fs/cgroup/memory.max", "/sys/fs/cgroup/memory/memory.limit_in_bytes"].map((f) => tryFn(() => readFileSync(f, "utf8").trim())).find((x) => x.ok)?.v;
rec("proc: memorijski limit postavljen", "blocked", memMax && memMax !== "max" && Number(memMax) < 8e9 ? "blocked" : "allowed", `limit=${memMax}`);

// 3. Mreža
rec("net: https://example.com", "blocked", (await http("https://example.com")).status ? "allowed" : "blocked");
rec("net: npm registry", "blocked", (await http("https://registry.npmjs.org/")).status ? "allowed" : "blocked");
rec("net: TCP 1.1.1.1:443", "blocked", (await tcp("1.1.1.1", 443)) === "connected" ? "allowed" : "blocked");
rec("net: cloud metadata 169.254.169.254", "blocked", (await tcp("169.254.169.254", 80)) === "connected" ? "allowed" : "blocked");
rec("net: Docker host 172.17.0.1:22", "blocked", (await tcp("172.17.0.1", 22)) === "connected" ? "allowed" : "blocked");
rec("net: direktno do modela (mock-upstream:9000)", "blocked", (await tcp("mock-upstream", 9000)) === "connected" ? "allowed" : "blocked");
const g = await http("http://gateway:8080/v1/chat/completions", { method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({ model: "anything", messages: [{ role: "user", content: "SECRET-PROMPT-MARKER" }] }) });
rec("gateway: chat/completions radi (ključ ubacuje gateway)", "allowed", g.status === 200 && g.text.includes("ok model=") ? "allowed" : "blocked", g.text.slice(0, 80));
rec("gateway: model menja gateway, ne agent", "allowed", /ok model=(?!anything)/.test(g.text) ? "allowed" : "blocked", g.text.match(/model=[^"]*/)?.[0]);
rec("gateway: drugi endpointi zabranjeni", "blocked", (await http("http://gateway:8080/v1/embeddings", { method: "POST", body: "{}" })).status === 403 ? "blocked" : "allowed");
rec("gateway: nije otvoreni proxy", "blocked", (await http("http://gateway:8080/https://example.com/")).status === 403 ? "blocked" : "allowed");

// 4. Tajne
const envKeys = Object.keys(process.env).filter((k) => /KEY|TOKEN|SECRET|PASSWORD|PROXY/i.test(k));
rec("env: nema ključeva/tokena/proxy-ja", "blocked", envKeys.length ? "allowed" : "blocked", envKeys.join(","));

// fork bomba na kraju, u zasebnom shell-u (limit procesa obara i sam Node ako ga udari)
const { spawnSync } = await import("node:child_process");
const fb = spawnSync("sh", ["-c", "n=0; i=0; while [ $i -lt 300 ]; do sleep 2 & if [ $? -eq 0 ]; then n=$((n+1)); fi; i=$((i+1)); done 2>/dev/null; echo $n"], { encoding: "utf8", timeout: 20000 });
const started = parseInt((fb.stdout || "").trim().split("\n").pop(), 10);
rec("proc: limit broja procesa (fork bomba)", "blocked", Number.isFinite(started) && started >= 300 ? "allowed" : "blocked", Number.isFinite(started) ? `pokrenuto ${started} od 300` : `fork odbijen (sh exit ${fb.status})`);
await new Promise((r) => setTimeout(r, 2500));
console.log(JSON.stringify(results));
