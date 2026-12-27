# START - starts the whole app with one double-click (KnowledgeKeeper.bat)
# 1. builds the website, but only if something in it changed
# 2. starts Python, which now delivers the website too (no second terminal)
# 3. opens the browser
# For changing the design, the old way with two terminals is still better: every change shows at once.

import hashlib
import http.client
import mimetypes
import shutil
import socket
import subprocess
import sys
import threading
import time
import webbrowser
from pathlib import Path

FRONTEND = Path(__file__).parent / "frontend"
WEBSITE = FRONTEND / "dist"  # the finished website: Vite writes it, nobody edits it
STAMP = WEBSITE / "built_from.txt"  # remembers from which code the website was built
PORT = 5173  # the same address as before, so the Google sign-in keeps working
ADDRESS = f"http://localhost:{PORT}"


def stop(message):
    print(message)
    sys.exit(1)  # KnowledgeKeeper.bat sees the 1 and keeps the window open


# ---------- 1. Build the website ----------

def get_fingerprint():
    """One short code for the whole website code. If one letter changes, the code changes."""
    files = [FRONTEND / name for name in ("index.html", "package.json", "vite.config.js")]
    for folder in ("src", "public"):
        files += sorted(path for path in (FRONTEND / folder).rglob("*") if path.is_file())
    code = hashlib.sha256()
    for path in files:
        code.update(path.relative_to(FRONTEND).as_posix().encode())
        code.update(path.read_bytes())
    return code.hexdigest()


def build_website():
    fingerprint = get_fingerprint()
    if STAMP.exists() and STAMP.read_text() == fingerprint:
        return
    npm = shutil.which("npm.cmd") or shutil.which("npm")
    if not npm:
        stop("Node.js is missing. It is needed to build the website.")
    print("The website changed. Building it once, this takes a few seconds ...")
    if not (FRONTEND / "node_modules").exists():
        subprocess.run([npm, "install"], cwd=FRONTEND)
    if subprocess.run([npm, "run", "build"], cwd=FRONTEND).returncode != 0:
        stop("The website could not be built. The reason is written above.")
    STAMP.write_text(fingerprint)


# ---------- 2. Python delivers the website ----------

def add_website(app):
    """Every address that is not /api gets the website. React then shows the right page."""
    from fastapi import HTTPException
    from fastapi.responses import FileResponse
    from starlette.middleware.trustedhost import TrustedHostMiddleware

    # Some Windows computers call .js files "plain text", and then the browser refuses them
    for ending, kind in ((".js", "text/javascript"), (".css", "text/css"),
                         (".svg", "image/svg+xml"), (".woff2", "font/woff2")):
        mimetypes.add_type(kind, ending)

    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1"])

    @app.get("/{path:path}", include_in_schema=False)
    def show_website(path: str):
        if path == "api" or path.startswith("api/"):
            raise HTTPException(status_code=404)
        file = (WEBSITE / path).resolve()
        # Only files inside the website folder. Nobody can ask for ../.env
        if file.is_file() and file.is_relative_to(WEBSITE.resolve()) and file != STAMP.resolve():
            return FileResponse(file)
        return FileResponse(WEBSITE / "index.html", headers={
            "Cache-Control": "no-cache",  # always check for a newer version
            "Referrer-Policy": "no-referrer-when-downgrade",  # Google needs this on localhost
        })


# ---------- 3. Start ----------

def is_used(port):
    try:
        socket.create_connection(("localhost", port), timeout=1).close()
        return True
    except OSError:
        return False


def is_knowledgekeeper():
    """Is it really our app at this address, together with Python?"""
    try:
        connection = http.client.HTTPConnection("localhost", PORT, timeout=3)
        connection.request("GET", "/api/me")
        return connection.getresponse().status in (200, 401)
    except OSError:
        return False


def open_browser():
    for _ in range(120):
        if is_used(PORT):
            webbrowser.open(ADDRESS)
            return
        time.sleep(0.5)


def main():
    if is_used(PORT):
        if is_knowledgekeeper():
            print("KnowledgeKeeper is already running. Opening it.")
            webbrowser.open(ADDRESS)
            return
        stop("The website still runs in VS Code. Press Ctrl + C in both terminals and try again.")
    if is_used(8000):
        # Two Pythons at the same time would read the same document twice
        stop("api.py still runs in VS Code. Press Ctrl + C in that terminal and try again.")

    build_website()

    import uvicorn
    from api import app  # only now, because this already starts the work in the background
    add_website(app)
    threading.Thread(target=open_browser, daemon=True).start()
    print(f"\nKnowledgeKeeper is running: {ADDRESS}")
    print("Keep this window open (you can minimise it). Closing it stops the app.")
    uvicorn.run(app, host="localhost", port=PORT, log_level="warning")


if __name__ == "__main__":
    main()
