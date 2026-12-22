#!/usr/bin/env python3
"""Opens the site on this computer, with a working Refresh button.   python3 serve.py [--port 8377] [--no-open]"""
import argparse, json, subprocess, sys, threading, webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
job = dict(running=False, line="", ok=None)
lock = threading.Lock()


def run():
    p = subprocess.Popen([sys.executable, "-u", str(ROOT / "pipeline" / "refresh.py")], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, cwd=ROOT)
    for line in p.stdout:
        if line.strip():
            job["line"] = line.strip()
            print(line, end="", flush=True)
    job.update(ok=p.wait() == 0, running=False)


class Site(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def reply(self, code, obj):
        b = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def local(self):  # refuse requests that reach this server under another site's name
        return self.headers.get("Host", "").split(":")[0] in ("localhost", "127.0.0.1")

    def do_GET(self):
        if not self.local():
            return self.reply(403, {})
        if self.path == "/api/status":
            return self.reply(200, job)
        super().do_GET()

    def do_POST(self):
        # The custom header cannot be sent by another website without permission, so only this page can start a refresh
        if self.path != "/api/refresh" or not self.local() or self.headers.get("X-Refresh") != "1":
            return self.reply(403, {})
        with lock:
            if not job["running"]:
                job.update(running=True, line="Starting", ok=None)
                threading.Thread(target=run, daemon=True).start()
        self.reply(202, job)

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--port", type=int, default=8377)
    a.add_argument("--no-open", action="store_true")
    a = a.parse_args()
    s = ThreadingHTTPServer(("127.0.0.1", a.port), partial(Site, directory=str(ROOT / "docs")))
    url = f"http://localhost:{a.port}"
    print(f"Engineering Index is open at {url}  (close this window to stop)", flush=True)
    if not a.no_open:
        webbrowser.open(url)
    s.serve_forever()
