"""Optional real-browser checks; requires Python Playwright and Chromium.

Run with python3 checks/browser.py after installing Playwright; set
CHROMIUM_EXECUTABLE to a trusted local Chromium binary when necessary.
"""
import functools
import http.server
import os
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def verify(page, url, width, height):
    errors = []
    external = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda request: external.append(request.url)
            if not request.url.startswith(("http://127.0.0.1:", "file:", "data:")) else None)
    page.goto(url, wait_until="load")
    page.locator(".cp-board").wait_for()
    page.select_option("#language", "en")
    board = page.locator(".cp-board")
    assert page.locator(".course-logic-lab").count() == 3
    def activate(locator):
        locator.tap() if width < 500 else locator.click()

    activate(page.locator(".cp-palette-item").filter(has_text="AND").first)
    assert board.locator("[data-node]").count() == 1, board.locator("[data-node]").count()
    gate = board.locator("[data-node]").first.get_attribute("data-node")
    def port(identifier, direction, index=0):
        return board.locator(f'[data-id="{identifier}"][data-port="{direction}"][data-num="{index}"]')
    for source, destination, index in [("a", gate, 0), ("b", gate, 1), (gate, "Y", 0)]:
        activate(port(source, "out"))
        activate(port(destination, "in", index))
    assert board.locator("[data-wire]").count() == 3
    page.get_by_role("button", name="Input a", exact=True).click()
    page.get_by_role("button", name="Input b", exact=True).click()
    assert board.locator(".cp-wire-high").count() == 3
    activate(port(gate, "in", 0))
    page.get_by_role("button", name="Disconnect wire", exact=True).click()
    assert board.locator("[data-wire]").count() == 2
    page.get_by_role("button", name="Undo last edit", exact=True).click()
    assert board.locator("[data-wire]").count() == 3
    node = board.locator("[data-node-control]").first
    node.focus()
    node.press("Enter")
    page.get_by_role("button", name="Delete gate", exact=True).click()
    assert board.locator("[data-node]").count() == 0
    assert board.locator("[data-wire]").count() == 0
    page.get_by_role("button", name="Undo last edit", exact=True).click()
    assert board.locator("[data-node]").count() == 1, board.locator("[data-node]").count()
    assert board.locator("[data-wire]").count() == 3
    # Arrow-key movement changes physical gate position, then Undo restores it.
    node = board.locator("[data-node-control]").first
    previous_x = node.get_attribute("x")
    node.focus()
    node.press("ArrowRight")
    assert node.get_attribute("x") != previous_x
    page.get_by_role("button", name="Undo last edit", exact=True).click()
    assert node.get_attribute("x") == previous_x
    # Freehand sketch and its independent undo.
    if width >= 500:
        sketch = page.locator(".cp-scratch")
        sketch.scroll_into_view_if_needed()
        box = sketch.bounding_box()
        page.mouse.move(box["x"]+20, box["y"]+20)
        page.mouse.down()
        page.mouse.move(box["x"]+70, box["y"]+45, steps=5)
        page.mouse.up()
        assert sketch.locator("polyline").count() == 1
        page.get_by_role("button", name="Undo last stroke", exact=True).click()
        assert sketch.locator("polyline").count() == 0
    page.locator("#cp-scratch-notes").fill("Synthetic browser test")
    for lang in ("hy", "ru", "en"):
        page.select_option("#language", lang)
        assert page.locator("html").get_attribute("lang") == lang
        assert page.locator("#cp-scratch-notes").input_value() == "Synthetic browser test"
        assert board.locator("[data-node]").count() == 1, board.locator("[data-node]").count()
        assert board.locator("[data-wire]").count() == 3
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    page.locator("#theme").click()
    assert page.locator("html").get_attribute("data-theme") == "dark"
    page.locator("#theme").click()
    assert page.locator("html").get_attribute("data-theme") == "light"
    assert not errors, errors
    assert not external, external
    print(f"Passed {width}x{height}: real pointer editing, undo, language, notes, signals, themes, layout and errors.")


def main():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        worker = threading.Thread(target=server.serve_forever, daemon=True)
        worker.start()
        url = f"http://127.0.0.1:{server.server_port}/"
        try:
            with sync_playwright() as playwright:
                binary = os.environ.get("CHROMIUM_EXECUTABLE")
                launch = {"executable_path": binary} if binary else {}
                browser = playwright.chromium.launch(**launch)
                for width, height in [(1363, 936), (820, 1180), (393, 852)]:
                    context = browser.new_context(viewport={"width": width, "height": height},
                                                  is_mobile=width < 500, has_touch=width < 500)
                    page = context.new_page()
                    verify(page, url, width, height)
                    context.close()
                # Capture synthetic desktop/mobile screenshots when requested locally.
                screenshot_dir = os.environ.get("SCREENSHOT_DIR")
                if screenshot_dir:
                    Path(screenshot_dir).mkdir(parents=True, exist_ok=True)
                    for width, height in [(1363, 936), (393, 852)]:
                        page = browser.new_page(viewport={"width": width, "height": height})
                        page.goto(url)
                        page.locator(".cp-board").wait_for()
                        page.screenshot(path=str(Path(screenshot_dir) / f"home-{width}.png"))
                        page.locator(".cp-edit-tools").scroll_into_view_if_needed()
                        page.screenshot(path=str(Path(screenshot_dir) / f"workshop-{width}.png"))
                        page.close()
                browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
