import http.server, os
DELETE_STATUS = int(os.environ.get("MOCK_DELETE_STATUS", "204"))   # 403 = pod ključ ne sme da briše
class H(http.server.BaseHTTPRequestHandler):
    def _auth(self): return self.headers.get("Authorization") == "Bearer pod-scoped-test"
    def do_DELETE(self):
        code = DELETE_STATUS if self._auth() else 401
        print("DELETE", self.path, code, flush=True); self.send_response(code); self.end_headers()
    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0)); body = self.rfile.read(n).decode()
        code = 200 if self._auth() and self.path.endswith("/action") and '"stop"' in body else 400
        print("POST", self.path, body, code, flush=True); self.send_response(code); self.end_headers()
    def log_message(self, *a): pass
http.server.HTTPServer(("127.0.0.1", int(os.environ.get("MOCK_PORT", "8099"))), H).serve_forever()
