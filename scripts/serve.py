#!/usr/bin/env python3
"""Serve only Logic Lab's public static assets, on IPv4 loopback.

The assets are loaded once into memory at startup. Restart after modifying
them. No project directory or other filesystem path is exposed to requests.
"""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# Keep this intentionally explicit; adding an asset requires a code review.
ASSETS = {
    "/index.html": "text/html; charset=utf-8",
    "/style.css": "text/css; charset=utf-8",
    "/app.js": "text/javascript; charset=utf-8",
    "/course/logic-gates.js": "text/javascript; charset=utf-8",
    "/course/circuit-practice.js": "text/javascript; charset=utf-8",
    "/course/circuit-practice.css": "text/css; charset=utf-8",
    "/course/course-logic-lab.js": "text/javascript; charset=utf-8",
    "/course/course-logic-lab.css": "text/css; charset=utf-8",
}


def load_static_files(root):
    """Read the fixed assets, rejecting symlinked directories and files."""
    root = Path(root)
    if root.is_symlink() or not root.is_dir():
        raise ValueError("The public asset root must be a real directory.")
    root = root.resolve(strict=True)
    resources = {}
    for route, content_type in ASSETS.items():
        path = root
        for part in route.lstrip("/").split("/"):
            path = path / part
            if path.is_symlink():
                raise ValueError(f"Symlinked public asset path: {route}")
        if not path.is_file() or path.resolve(strict=True) != path:
            raise ValueError(f"Missing or invalid public asset: {route}")
        # The handler has no access to the filesystem. The immutable payload
        # also prevents a later symlink replacement from exposing a file.
        resources[route] = (content_type, path.read_bytes())
    resources["/"] = resources["/index.html"]
    return resources


class StaticHandler(BaseHTTPRequestHandler):
    def _serve(self, include_body):
        # BaseHTTPRequestHandler normalizes leading "//". Check the original
        # request-target, not the normalized self.path, to enforce exact paths.
        parts = self.requestline.split()
        target = parts[1] if len(parts) >= 2 else ""
        route = target.partition("?")[0]

        # Also reject malformed or untrusted Host values, including requests
        # originating from a hostname that happens to resolve to loopback.
        hosts = self.headers.get_all("Host", [])
        allowed_hosts = {
            f"127.0.0.1:{self.server.server_port}",
            f"localhost:{self.server.server_port}",
        }
        if len(hosts) != 1 or hosts[0].lower() not in allowed_hosts:
            self.send_error(400, "Invalid Host")
            return

        resource = self.server.resources.get(route)
        if resource is None:
            self.send_error(404, "Asset not found")
            return
        content_type, payload = resource
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if include_body:
            self.wfile.write(payload)

    def do_GET(self):
        self._serve(True)

    def do_HEAD(self):
        self._serve(False)

    def log_message(self, *_args):
        # Do not record URLs/queries; the local server does not collect logs.
        pass


def make_server(port=8080, root=ROOT):
    resources = load_static_files(root)
    server = ThreadingHTTPServer(("127.0.0.1", port), StaticHandler)
    server.resources = resources
    return server


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8080)
    args = parser.parse_args()
    with make_server(args.port) as server:
        print(f"Logic Lab: http://127.0.0.1:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
