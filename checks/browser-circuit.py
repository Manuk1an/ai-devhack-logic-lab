"""Real-browser regressions for circuit placement, selection and state.

Run python3 checks/browser-circuit.py with Playwright + Chromium installed.
Set CHROMIUM_EXECUTABLE to a trusted executable if needed.
"""
import os
from pathlib import Path
import threading
import sys

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from scripts.serve import make_server
from browser import guard_requests


def verify(page, url, width, height, mobile):
    errors = []
    external = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    guard_requests(page.context, url, external)
    page.goto(url, wait_until="load")
    page.locator(".cp-board").wait_for()
    page.select_option("#language", "en")
    board = page.locator(".cp-board")

    def activate(locator):
        locator.tap() if mobile else locator.click()

    def add(name):
        activate(page.locator(".cp-palette-item").filter(has_text=name).first)
        return board.locator("[data-node]").last.get_attribute("data-node")

    def gate(identifier):
        return board.locator(f'[data-node="{identifier}"]')

    def port(identifier, direction, index=0):
        return board.locator(f'[data-id="{identifier}"][data-port="{direction}"][data-num="{index}"]')

    def connect(source, destination, index=0):
        activate(port(source, "out"))
        activate(port(destination, "in", index))

    def box(identifier):
        hit = gate(identifier).locator(".cp-node-hit")
        return tuple(float(hit.get_attribute(x)) for x in ("x", "y", "width", "height"))

    def no_overlap(a, b):
        x, y, w, h = box(a)
        X, Y, W, H = box(b)
        return x + w < X or X + W < x or y + h < Y or Y + H < y

    first, second = add("AND"), add("NOT")
    assert first != second and no_overlap(first, second)
    # Default neighboring gate port hit areas don't overlap: the two exact
    # port centers are clicked in succession, and the expected wire is made.
    connect(first, second)
    assert board.locator(".cp-wire").count() == 1
    assert f"{first} — {second}" in board.locator(".cp-wire").first.get_attribute("aria-label")
    assert board.locator(".cp-wire-unknown").count() == 1
    assert "unresolved" in board.locator(".cp-wire").first.get_attribute("aria-label")
    assert board.locator(".cp-wire").first.get_attribute("data-signal") == "unknown"

    if not mobile:
        # Old keyboard focus must not cause Delete to remove the wrong gate.
        gate(first).locator("[data-node-control]").focus()
        page.keyboard.press("Enter")
        gate(second).locator(".cp-gate path").first.click()
        assert page.evaluate("document.activeElement.dataset.nodeControl") == second
        page.keyboard.press("Delete")
        assert gate(first).count() == 1 and gate(second).count() == 0
        page.get_by_role("button", name="Undo last edit", exact=True).click()
        assert gate(second).count() == 1
    # Remove the first gate, then add a third. The occupied second slot
    # must not be reused just because the node count decreased.
    activate(gate(first).locator(".cp-gate path").first)
    activate(page.get_by_role("button", name="Delete gate", exact=True))
    third = add("AND")
    assert no_overlap(second, third)
    assert board.locator("[data-node]").count() == 2

    connect("a", second)
    connect(second, "Y")
    assert board.locator(".cp-wire-high").count() == 1
    activate(page.get_by_role("button", name="Input a", exact=True))
    outgoing = board.locator(".cp-wire").last
    assert outgoing.get_attribute("data-signal") == "low"
    assert board.locator(".cp-wire-unknown").count() == 0
    if not mobile:
        activate(port("b", "out"))
        port(second, "in").click(button="right")
        assert board.locator('[data-wire-label]').count() == 2
        assert board.locator('[data-wire-label]').first.get_attribute("data-wire-label").startswith("Wire a")
        assert "Selected output" in page.locator(".cp-status").inner_text()
        gate(third).locator(".cp-gate path").first.click()
        assert not page.locator(".cp-status").inner_text()
        assert page.evaluate("document.activeElement.dataset.nodeControl") == third

        # Movement updates the same SVG objects and connected wire paths.
        shape = gate(second).locator(".cp-gate path").first
        shape.scroll_into_view_if_needed()
        before = box(second)
        page.evaluate("""(id) => { window.reviewGate = document.querySelector('[data-node="' + id + '"]'); window.reviewWire = document.querySelector('[data-wire="0"]'); }""", second)
        rect = shape.bounding_box()
        scale = board.bounding_box()["width"] / 620
        x, y = rect["x"] + rect["width"]/2, rect["y"] + rect["height"]/2
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x, y+50*scale, steps=6)
        page.mouse.up()
        assert box(second)[1] > before[1], (before, box(second))
        assert page.evaluate("""(id) => window.reviewGate === document.querySelector('[data-node="' + id + '"]') && window.reviewWire === document.querySelector('[data-wire="0"]')""", second)

        sketch = page.locator(".cp-scratch")
        sketch.scroll_into_view_if_needed()
        bounds = sketch.bounding_box()
        page.mouse.move(bounds["x"]+20, bounds["y"]+20)
        page.mouse.down()
        page.mouse.move(bounds["x"]+70, bounds["y"]+45, steps=5)
        page.mouse.up()
        assert sketch.locator("polyline").count() == 1
    notes = page.locator("#cp-scratch-notes")
    notes.fill("Synthetic regression notes")
    difficulty = page.locator(".cp-task select")
    difficulty.select_option("3")
    page.select_option("#language", "ru")
    assert difficulty.input_value() == "3"
    page.select_option("#language", "hy")
    assert difficulty.input_value() == "3"
    page.select_option("#language", "en")
    assert difficulty.input_value() == "3"
    assert notes.input_value() == "Synthetic regression notes"
    if not mobile:
        assert page.locator(".cp-scratch polyline").count() == 1
    link = page.get_by_role("link", name="Back to workshop overview", exact=True)
    assert link.get_attribute("href") == "#circuit-practice-card"
    activate(page.get_by_role("button", name="New expression", exact=True))
    assert board.locator("[data-node]").count() == 0
    assert notes.input_value() == "Synthetic regression notes"
    if not mobile:
        assert page.locator(".cp-scratch polyline").count() == 1
        activate(page.get_by_role("button", name="Undo last stroke", exact=True))
        assert page.locator(".cp-scratch polyline").count() == 0
    assert not errors, errors
    assert not external, external
    print(f"Passed circuit review regressions on {width}x{height}: placement, wiring, unknown signals, independent scratch/difficulty and "
          f"{'touch' if mobile else 'pointer/keyboard movement/deletion/right-click'}.")


def main():
    with make_server(port=0) as server:
        worker = threading.Thread(target=server.serve_forever, daemon=True)
        worker.start()
        url = f"http://127.0.0.1:{server.server_port}/"
        try:
            with sync_playwright() as playwright:
                binary = os.environ.get("CHROMIUM_EXECUTABLE")
                browser = playwright.chromium.launch(**({"executable_path": binary} if binary else {}))
                for width, height in [(1363, 936), (820, 1180), (393, 852)]:
                    mobile = width < 500
                    context = browser.new_context(
                        viewport={"width": width, "height": height}, is_mobile=mobile, has_touch=mobile)
                    verify(context.new_page(), url, width, height, mobile)
                    context.close()
                browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
