import http.server, sys
class H(http.server.BaseHTTPRequestHandler):
    def do_DELETE(self):
        ok = self.headers.get("Authorization") == "Bearer pod-scoped-test"
        print("DELETE", self.path, "auth_ok" if ok else "auth_BAD", flush=True)
        self.send_response(204 if ok else 401); self.end_headers()
    def log_message(self, *a): pass
http.server.HTTPServer(("127.0.0.1", 8099), H).serve_forever()
