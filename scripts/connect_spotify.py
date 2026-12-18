"""Choose a recent Spotify track to share on the portfolio."""

import argparse
import base64
import hashlib
from html import escape
import json
import re
import secrets
import tempfile
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from stat import S_IMODE
from urllib.error import URLError
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import Request, urlopen


CALLBACK_PORT = 8765
CALLBACK_URL = f"http://127.0.0.1:{CALLBACK_PORT}/callback"
SETUP_URL = f"http://127.0.0.1:{CALLBACK_PORT}/"


class SpotifySetup(BaseHTTPRequestHandler):
    def log_message(self, *_args):
        # The callback URL contains an authorization code.
        pass

    def page(self, title, content, status=200):
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(f"""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(title)}</title>
<style>
body {{color:#f7f8ed;background:#161914;font:16px/1.5 system-ui;margin:0 auto;padding:32px 18px;max-width:600px}}
h1 {{font-size:clamp(28px,6vw,44px);letter-spacing:-.05em;line-height:1.1;margin:0}}
p {{color:#c3c8b9}} label {{display:block;padding:9px;border-top:1px solid #454b3e}}
input {{accent-color:#dcf565;margin-right:8px}} button {{background:#dcf565;color:#1b2015;font:600 16px system-ui;
padding:10px 16px;margin-top:15px;border:0;border-radius:7px;cursor:pointer}}
</style><main><h1>{escape(title)}</h1>{content}</main></html>""".encode())

    def chooser(self):
        tracks = "".join(
            f'<label><input type="radio" name="track" value="{identifier}" required>{escape(title)} — {escape(artist)}</label>'
            for identifier, (title, artist) in self.server.tracks.items()
        )
        self.page("Choose a track to feature", f"""<p>Select one from your recent Spotify plays.
Only the selected track will appear in Off the Record.</p>
<form action="/select" method="post"><input type="hidden" name="selection_key" value="{self.server.selection_key}">
{tracks}<button type="submit">Feature this track</button></form>""")

    def do_GET(self):
        url = urlsplit(self.path)
        if url.path == "/" and self.server.tracks:
            self.chooser()
            return
        if url.path != "/callback":
            self.send_error(404)
            return

        query = parse_qs(url.query)
        state = query.get("state", [""])[0]
        if not self.server.state or not secrets.compare_digest(state.encode(), self.server.state.encode()):
            self.send_error(400, "This Spotify sign-in session could not be verified.")
            return
        self.server.state = None
        code = query.get("code", [None])[0]
        if not code:
            self.server.finished = True
            self.page("Spotify sign-in was declined", "<p>You can close this page.</p>", 400)
            return

        try:
            token = spotify_access_token(self.server.client_id, self.server.verifier, code)
            self.server.tracks = recent_tracks(token)
        except (URLError, OSError, ValueError, KeyError) as error:
            self.server.finished = True
            print(f"Spotify could not load recent tracks ({getattr(error, 'code', type(error).__name__)}).", flush=True)
            self.page("Couldn’t load Spotify tracks", "<p>Check your Spotify app access and try again.</p>", 502)
            return

        if not self.server.tracks:
            self.server.finished = True
            self.page("No recent Spotify tracks", "<p>Play a track on Spotify and try again.</p>")
            return

        self.server.deadline = time.monotonic() + 300
        print("Spotify authorized. Waiting for the featured track selection in your browser.", flush=True)
        self.send_response(303)
        self.send_header("Location", SETUP_URL)
        self.end_headers()

    def do_POST(self):
        if self.path != "/select":
            self.send_error(404)
            return
        size = self.headers.get("Content-Length", "0")
        if not size.isdecimal() or not 0 < int(size) <= 1024:
            self.send_error(400, "Invalid selection.")
            return
        form = parse_qs(self.rfile.read(int(size)).decode(errors="replace"))
        key = form.get("selection_key", [""])[0]
        selected = form.get("track", [""])[0]
        if not secrets.compare_digest(key.encode(), self.server.selection_key.encode()) or selected not in self.server.tracks:
            self.send_error(400, "Choose a track from the current Spotify session.")
            return

        self.server.selected = (selected, *self.server.tracks[selected])
        self.server.finished = True
        self.page("Track selected", "<p>You can close this page. Your selection is ready to add to Off the Record.</p>")


def choose_track(client_id):
    verifier = secrets.token_urlsafe(64)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
    state = secrets.token_urlsafe(32)
    authorize = "https://accounts.spotify.com/authorize?" + urlencode({
        "client_id": client_id,
        "response_type": "code",
        "redirect_uri": CALLBACK_URL,
        "scope": "user-read-recently-played",
        "state": state,
        "code_challenge_method": "S256",
        "code_challenge": challenge
    })

    with HTTPServer(("127.0.0.1", CALLBACK_PORT), SpotifySetup) as server:
        server.client_id = client_id
        server.verifier = verifier
        server.state = state
        server.finished = False
        server.selected = None
        server.tracks = {}
        server.selection_key = secrets.token_urlsafe(32)
        server.timeout = 1
        server.deadline = time.monotonic() + 300
        print("Approve read-only access in Spotify, then choose a track to feature.", flush=True)
        if not webbrowser.open(authorize):
            print(authorize, flush=True)
        while not server.finished and time.monotonic() < server.deadline:
            server.handle_request()
        if not server.finished:
            raise RuntimeError("Spotify setup timed out.")
        return server.selected


def spotify_access_token(client_id, verifier, code):
    request = Request("https://accounts.spotify.com/api/token", data=urlencode({
        "grant_type": "authorization_code",
        "client_id": client_id,
        "code": code,
        "redirect_uri": CALLBACK_URL,
        "code_verifier": verifier
    }).encode())
    with urlopen(request, timeout=10) as response:
        return json.load(response)["access_token"]


def recent_tracks(access_token):
    request = Request("https://api.spotify.com/v1/me/player/recently-played?limit=20", headers={
        "Authorization": f"Bearer {access_token}"
    })
    with urlopen(request, timeout=10) as response:
        items = json.load(response)["items"]
    tracks = {}
    for item in items:
        track = item.get("track") or {}
        identifier = track.get("id") or ""
        if not re.fullmatch(r"[a-zA-Z0-9]{22}", identifier) or identifier in tracks:
            continue
        artists = ", ".join(artist["name"] for artist in track.get("artists", []))
        tracks[identifier] = (track["name"], artists)
    return tracks


def update_portfolio(track_id, title, artist):
    page = Path(__file__).resolve().parents[1] / "index.html"
    marker = r'id="spotify-activity"(?:\s+data-featured-(?:track|title|artist|art)="[^"]*")*'
    replacement = (f'id="spotify-activity" data-featured-track="{track_id}"'
                   f'\n                data-featured-title="{escape(title)}" data-featured-artist="{escape(artist)}"')
    updated, matches = re.subn(marker, lambda _match: replacement, page.read_text(encoding="utf-8"))
    if matches != 1:
        raise ValueError("Could not find a single Spotify card in index.html.")
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=page.parent, delete=False) as output:
        temporary_page = Path(output.name)
        try:
            output.write(updated)
            output.close()
            temporary_page.chmod(S_IMODE(page.stat().st_mode))
            temporary_page.replace(page)
        finally:
            temporary_page.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("client_id", nargs="?")
    parser.add_argument("--update-portfolio", action="store_true", help="Save the featured track in the portfolio after you select it.")
    options = parser.parse_args()
    client_id = (options.client_id or input("Spotify app Client ID: ")).strip()
    if not re.fullmatch(r"[a-fA-F0-9]{32}", client_id):
        raise ValueError("Use the Client ID from your Spotify Developer Dashboard.")
    selected = choose_track(client_id)
    if selected:
        print(f"SPOTIFY_FEATURED_URL=https://open.spotify.com/track/{selected[0]}")
        if options.update_portfolio:
            update_portfolio(*selected)
            print("Featured track and record label saved in index.html.")


if __name__ == "__main__":
    try:
        main()
    except (EOFError, KeyboardInterrupt):
        raise SystemExit("Spotify setup ended.") from None
    except (URLError, OSError, RuntimeError, ValueError) as error:
        raise SystemExit(str(error)) from None
