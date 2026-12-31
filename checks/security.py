"""Independent regression tests for the local HTTP server and browser guard."""
import http.client
from pathlib import Path
import sys
import tempfile
import threading
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from browser import RequestPolicy
from scripts.serve import ASSETS, make_server


def create_fixture(root):
    for route in ASSETS:
        path = root / route.lstrip("/")
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(f"Public fixture for {route}".encode("utf-8"))


class StaticServerTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name) / "site"
        self.root.mkdir()
        create_fixture(self.root)
        (self.root / "private.txt").write_text("synthetic confidential placeholder")
        (self.root / ".env").write_text("synthetic-secret")
        (self.root / "checks").mkdir()
        (self.root / "checks" / "test.py").write_text("# synthetic private test")
        (self.root / "course" / "private.js").write_text("// synthetic private file")
        (Path(self.temp.name) / "outside.txt").write_text("outside secret")

    def start_server(self):
        server = make_server(0, self.root)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        self.assertEqual(server.server_address[0], "127.0.0.1")
        return server

    @staticmethod
    def request(server, path, method="GET", headers=None):
        connection = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=5)
        try:
            connection.request(method, path, headers=headers or {})
            response = connection.getresponse()
            return response.status, dict(response.getheaders()), response.read()
        finally:
            connection.close()

    def test_allowlisted_assets_and_head(self):
        server = self.start_server()
        for route, content_type in ASSETS.items():
            with self.subTest(route=route):
                status, headers, body = self.request(server, route)
                self.assertEqual(status, 200)
                self.assertEqual(body, (self.root / route.lstrip("/")).read_bytes())
                self.assertEqual(headers["Content-Type"], content_type)
                self.assertEqual(headers["X-Content-Type-Options"], "nosniff")
                self.assertEqual(headers["Cache-Control"], "no-store")
                status, headers, head_body = self.request(server, route, method="HEAD")
                self.assertEqual(status, 200)
                self.assertEqual(head_body, b"")
                self.assertEqual(int(headers["Content-Length"]), len(body))
        self.assertEqual(self.request(server, "/")[2], self.request(server, "/index.html")[2])
        self.assertEqual(self.request(server, "/style.css?v=1")[0], 200)

    def test_private_unknown_directory_and_traversal_paths_denied(self):
        server = self.start_server()
        for path in (
            "/unknown", "/private.txt", "/.env", "/checks/", "/checks/test.py",
            "/course/", "/course/private.js", "/.git/config", "/README.md", "/package.json",
            "/../outside.txt", "/%2e%2e/outside.txt", "/%2E%2E%2Foutside.txt",
            "/%252e%252e/outside.txt", "/course/../private.txt", "/course/%2e%2e/private.txt",
            "/course%2f..%2fprivate.txt", "/course/%2e%2e/index.html", "/%69ndex.html",
            "//index.html", "/index.html/", "/style.css/../private.txt",
            "/course\\..\\private.txt", "/private.txt?foo=index.html",
            f"http://127.0.0.1:{server.server_port}/index.html",
        ):
            with self.subTest(path=path):
                status, _, body = self.request(server, path)
                self.assertEqual(status, 404)
                self.assertNotIn(b"synthetic", body)
                self.assertNotIn(b"outside secret", body)

    def test_untrusted_host_denied(self):
        server = self.start_server()
        self.assertEqual(self.request(server, "/", headers={"Host": "example.invalid"})[0], 400)
        self.assertEqual(self.request(server, "/", headers={"Host": f"localhost:{server.server_port}"})[0], 200)

    def test_symlinked_asset_and_directory_denied_at_startup(self):
        secret = Path(self.temp.name) / "outside.txt"
        public = self.root / "app.js"
        public.unlink()
        public.symlink_to(secret)
        with self.assertRaisesRegex(ValueError, "Symlinked"):
            make_server(0, self.root)
        public.unlink()
        public.write_text("restored")
        source = self.root / "course"
        renamed = self.root / "renamed-course"
        source.rename(renamed)
        source.symlink_to(renamed, target_is_directory=True)
        with self.assertRaisesRegex(ValueError, "Symlinked"):
            make_server(0, self.root)

    def test_post_start_symlink_does_not_expose_target(self):
        server = self.start_server()
        public = self.root / "app.js"
        original = public.read_bytes()
        public.unlink()
        public.symlink_to(Path(self.temp.name) / "outside.txt")
        status, _, body = self.request(server, "/app.js")
        self.assertEqual(status, 200)
        self.assertEqual(body, original)
        self.assertNotIn(b"outside secret", body)


class BrowserGuardTests(unittest.TestCase):
    def test_exact_http_origin(self):
        policy = RequestPolicy("http://127.0.0.1:8123/")
        self.assertTrue(policy.allows("http://127.0.0.1:8123/course/logic-gates.js"))
        self.assertTrue(policy.allows("http://127.0.0.1:8123/index.html?v=2"))
        self.assertTrue(policy.allows("data:image/svg+xml,%3Csvg%3E"))
        for forbidden in (
            "http://127.0.0.1:8124/", "http://127.0.0.1:80/", "http://localhost:8123/",
            "https://127.0.0.1:8123/", "http://127.0.0.1:8123@example.invalid/",
            "http://example.invalid/", "file:///etc/passwd", "data:text/plain,unexpected",
        ):
            with self.subTest(url=forbidden):
                self.assertFalse(policy.allows(forbidden))

    def test_offline_file_scope(self):
        entry = (ROOT / "index.html").as_uri()
        policy = RequestPolicy(entry)
        self.assertTrue(policy.allows(entry))
        for route in ASSETS:
            self.assertTrue(policy.allows((ROOT / route.lstrip("/")).as_uri()))
        for forbidden in (
            (ROOT / "checks" / "security.py").as_uri(), (ROOT / ".env").as_uri(),
            "file:///etc/passwd", "http://127.0.0.1:8123/", "http://example.invalid/",
        ):
            with self.subTest(url=forbidden):
                self.assertFalse(policy.allows(forbidden))
        preview = RequestPolicy("file:///tmp/Logic-Lab-preview.html")
        self.assertTrue(preview.allows("file:///tmp/Logic-Lab-preview.html"))
        self.assertFalse(preview.allows((ROOT / "app.js").as_uri()))
        self.assertFalse(preview.allows("file:///tmp/private.txt"))

    def test_unapproved_entry_urls(self):
        for forbidden in ("https://example.invalid/", "http://localhost:8123/",
                          "http://bad@127.0.0.1:8123/", "http://127.0.0.1/",
                          "file://remote/index.html"):
            with self.subTest(url=forbidden):
                with self.assertRaises(ValueError):
                    RequestPolicy(forbidden)


if __name__ == "__main__":
    unittest.main(verbosity=2)
