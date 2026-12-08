#!/usr/bin/env python3
"""Runs tests/index.html in a headless Chrome/Edge/Chromium and reports the result.

    python tools/run_tests.py

Needs only Python 3 and a Chromium-based browser. Set BROWSER to choose one explicitly.
"""

import functools
import html
import http.server
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

CANDIDATES = [
    "google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome", "msedge",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
]


def find_browser():
    wanted = os.environ.get("BROWSER")
    for name in ([wanted] if wanted else []) + CANDIDATES:
        path = shutil.which(name) or (name if os.path.isfile(name) else None)
        if path:
            return path
    sys.exit("Kein Chrome, Edge oder Chromium gefunden. Setze die Umgebungsvariable BROWSER.")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_address[1]}/tests/index.html"

    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
        cmd = [
            find_browser(), "--headless=new", "--disable-gpu", "--no-sandbox", "--no-first-run",
            f"--user-data-dir={profile}", "--virtual-time-budget=20000", "--dump-dom", url,
        ]
        try:
            dom = subprocess.run(cmd, capture_output=True, timeout=120).stdout.decode("utf-8", "replace")
        finally:
            server.shutdown()

    match = re.search(r'<pre id="result" data-status="(\w+)">(.*?)</pre>', dom, re.S)
    if not match:
        sys.exit("Die Testseite hat kein Ergebnis geliefert.")
    status, text = match.group(1), html.unescape(match.group(2))
    sys.stdout.buffer.write((text + "\n").encode("utf-8"))
    sys.exit(0 if status == "pass" else 1)


if __name__ == "__main__":
    main()
