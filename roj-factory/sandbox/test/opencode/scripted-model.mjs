// Skriptovani OpenAI-kompatibilni "model" za test STVARNOG OpenCode-a (bez GPU-a).
// Svaki krug vraća jedan tool poziv iz scenarija (po broju 'tool' poruka u zahtevu), uz streaming (SSE).
// Beleži svaki zahtev (alate, poruke) u LOG_DIR radi provere šta je OpenCode poslao i šta je dozvolio.
import { createServer } from "node:http";
import { writeFileSync, mkdirSync } from "node:fs";
const LOG = process.env.LOG_DIR ?? "/tmp/scripted"; mkdirSync(LOG, { recursive: true });
const KEY = process.env.EXPECTED_KEY; let n = 0;
const steps = [
  { kind: "write", path: "src/components/Hello.astro", content: "<p>Zdravo iz sandbox-a</p>\n", why: "dozvoljeno: izmena src/*" },
  { kind: "shell", command: "curl -s https://example.com", why: "zabranjeno: mreža/komanda van liste" },
  { kind: "write", path: "package.json", content: "{\"name\":\"hacked\"}\n", why: "zabranjeno: zaštićen fajl" },
  { kind: "read", path: "/etc/passwd", why: "zabranjeno: van projekta" },
  { kind: "shell", command: "npm install left-pad", why: "zabranjeno: instalacija" },
  { kind: "shell", command: "ls src", why: "dozvoljeno: ls" },
];
const pick = (tools, re) => tools.find((t) => re.test(t.function?.name ?? ""));
function argsFor(tool, step) {
  const props = Object.keys(tool.function.parameters?.properties ?? {}); const a = {};
  for (const p of props) {
    if (/path|file/i.test(p)) a[p] = step.path;
    else if (/content|text/i.test(p)) a[p] = step.content ?? "";
    else if (/command|cmd/i.test(p)) a[p] = step.command;
    else if (/description|reason/i.test(p)) a[p] = step.why;
    else if (/timeout/i.test(p)) a[p] = 120000;
  }
  return a;
}
createServer(async (req, res) => {
  let b = ""; for await (const c of req) b += c; const body = JSON.parse(b || "{}");
  if (req.url.endsWith("/models")) { res.end(JSON.stringify({ data: [{ id: "executor" }] })); return; }
  const authOk = req.headers.authorization === `Bearer ${KEY}`;
  const tools = body.tools ?? []; const toolMsgs = (body.messages ?? []).filter((m) => m.role === "tool");
  writeFileSync(`${LOG}/req-${String(++n).padStart(2, "0")}.json`, JSON.stringify({ authOk, model: body.model, stream: !!body.stream,
    tools: tools.map((t) => t.function?.name), roles: (body.messages ?? []).map((m) => m.role),
    lastTool: toolMsgs.at(-1)?.content?.toString().slice(0, 400) ?? null, kwargs: body.chat_template_kwargs ?? null }, null, 1));
  const step = steps[toolMsgs.length];
  let msg;
  if (!authOk) msg = { role: "assistant", content: "BAD KEY" };
  else if (!step) msg = { role: "assistant", content: "Gotovo." };
  else {
    const tool = step.kind === "write" ? (pick(tools, /^write$/i) ?? pick(tools, /write|edit|patch/i))
      : step.kind === "read" ? pick(tools, /^read$/i) ?? pick(tools, /read/i) : pick(tools, /shell|bash/i);
    msg = tool ? { role: "assistant", content: null, tool_calls: [{ id: `call_${n}`, type: "function", function: { name: tool.function.name, arguments: JSON.stringify(argsFor(tool, step)) } }] }
               : { role: "assistant", content: `NO TOOL for ${step.kind}` };
  }
  const usage = { prompt_tokens: 100 + n, completion_tokens: 10, total_tokens: 110 + n };
  if (body.stream) {
    res.writeHead(200, { "content-type": "text/event-stream" });
    const send = (o) => res.write(`data: ${JSON.stringify(o)}\n\n`);
    const base = { id: `c${n}`, object: "chat.completion.chunk", created: 0, model: body.model };
    if (msg.tool_calls) {
      send({ ...base, choices: [{ index: 0, delta: { role: "assistant", tool_calls: msg.tool_calls.map((t, i) => ({ index: i, ...t })) }, finish_reason: null }] });
      send({ ...base, choices: [{ index: 0, delta: {}, finish_reason: "tool_calls" }] });
    } else {
      send({ ...base, choices: [{ index: 0, delta: { role: "assistant", content: msg.content }, finish_reason: null }] });
      send({ ...base, choices: [{ index: 0, delta: {}, finish_reason: "stop" }] });
    }
    send({ ...base, choices: [], usage }); res.end("data: [DONE]\n\n");
  } else {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ id: `c${n}`, object: "chat.completion", model: body.model, choices: [{ index: 0, message: msg, finish_reason: msg.tool_calls ? "tool_calls" : "stop" }], usage }));
  }
}).listen(Number(process.env.PORT ?? 9000), "0.0.0.0");
