// Lažni OpenAI-kompatibilni server za testove (bez GPU-a). Proverava da gateway šalje ključ.
import { createServer } from "node:http";
const EXPECTED = process.env.EXPECTED_KEY;
createServer(async (req, res) => {
  const ok = req.headers.authorization === `Bearer ${EXPECTED}`;
  let b = ""; for await (const c of req) b += c;
  let body = {}; try { body = JSON.parse(b); } catch {}
  res.writeHead(ok ? 200 : 401, { "content-type": "application/json" });
  res.end(JSON.stringify({ id: "mock", object: "chat.completion", model: body.model ?? null,
    choices: [{ index: 0, message: { role: "assistant", content: ok ? `ok model=${body.model}` : "bad key" }, finish_reason: "stop" }],
    usage: { prompt_tokens: 11, completion_tokens: 7, total_tokens: 18 } }));
}).listen(9000, "0.0.0.0");
