# Lažni Runpod REST API v2 (oblici odgovora prema zvaničnoj OpenAPI šemi) za test runpod.sh bez troškova.
import http.server, json, os, re
STATE = {"pods": {}}; OUT = os.environ.get("MOCK_OUT", "/tmp/mock-runpod")
os.makedirs(OUT, exist_ok=True)
MODE = os.environ.get("MOCK_BILLING_MODE", "PREPAID")
class H(http.server.BaseHTTPRequestHandler):
    def _send(self, code, obj=None):
        self.send_response(code); self.send_header("Content-Type", "application/json"); self.end_headers()
        if obj is not None: self.wfile.write(json.dumps(obj).encode())
    def _auth(self):
        ok = self.headers.get("Authorization") == "Bearer " + os.environ["MOCK_KEY"]
        if not ok: self._send(401, {"detail": "missing bearer token"})
        return ok
    def do_GET(self):
        if not self._auth(): return
        p = self.path.split("?")[0]
        if p == "/v2/billing/balance": return self._send(200, {"balanceAmount": 25.0, "billingMode": MODE})
        if p == "/v2/pods": return self._send(200, {"pods": list(STATE["pods"].values()), "pagination": {}})
        if p == "/v2/network-volumes": return self._send(200, {"networkVolumes": [], "pagination": {}})
        if p == "/v2/catalog/gpus": return self._send(200, {"gpus": [
            {"id": "NVIDIA L40S", "memory": 48, "price": {"secure": 0.99, "community": 0.79}, "availability": "HIGH", "cudaVersions": ["12.8", "13.0"]},
            {"id": "NVIDIA A100 80GB PCIe", "memory": 80, "price": {"secure": 1.39, "community": 1.19}, "availability": "MEDIUM", "cudaVersions": ["13.0"]}]})
        m = re.match(r"^/v2/pods/([\w-]+)$", p)
        if m and m.group(1) in STATE["pods"]: return self._send(200, STATE["pods"][m.group(1)])
        return self._send(404, {"detail": "not found"})
    def do_POST(self):
        if not self._auth(): return
        body = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        if self.path == "/v2/pods":
            open(f"{OUT}/create-body.json", "wb").write(body)
            pod = {"id": "mockpod1", "name": json.loads(body)["name"], "status": "PROVISIONING", "cost": 0.99}
            STATE["pods"]["mockpod1"] = pod; return self._send(201, pod)
        return self._send(400, {"detail": "bad"})
    def do_DELETE(self):
        if not self._auth(): return
        m = re.match(r"^/v2/pods/([\w-]+)$", self.path)
        if m and STATE["pods"].pop(m.group(1), None): return self._send(204)
        return self._send(404, {"detail": "not found"})
    def log_message(self, *a): pass
http.server.HTTPServer(("127.0.0.1", int(os.environ.get("MOCK_PORT", "8098"))), H).serve_forever()
