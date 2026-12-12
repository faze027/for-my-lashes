"""Local dev server for For My Lashes: serves the repo root (like GitHub Pages) and accepts
PUT /upload/<name>.json from the in-browser bake tool, saving it to data/<name>.json.
Listens on 127.0.0.1 only. Run: python tools/dev_server.py [port]"""
import http.server
import os
import re
import sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
DEST = os.path.join(ROOT, "data")
ALLOWED = re.compile(r"^[A-Za-z0-9_.-]+\.json$")


class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm"}   # Windows can map these wrong
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_PUT(self):
        name = self.path.rsplit("/", 1)[-1]
        if not self.path.startswith("/upload/") or not ALLOWED.match(name):
            self.send_error(400, "bad name")
            return
        n = int(self.headers.get("Content-Length", 0))
        os.makedirs(DEST, exist_ok=True)
        with open(os.path.join(DEST, name), "wb") as f:
            f.write(self.rfile.read(n))
        print(f"saved data/{name} ({n / 1e3:.0f} KB)", flush=True)
        self.send_response(204)
        self.end_headers()

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8770
    http.server.ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
