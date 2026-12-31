"""Optional real-browser regressions for logic gate and adder demonstrations.

Run `python3 checks/browser-demos.py` with Playwright and Chromium installed.
Set CHROMIUM_EXECUTABLE to an already installed trusted Chromium executable.
All interactions use the application's own loopback-only static server.
"""

import os
from pathlib import Path
import sys
import threading
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from scripts.serve import make_server


def verify(page, url, width, height):
    errors = []
    external = []
    origin = urlsplit(url)
    page.on("pageerror", lambda error: errors.append(str(error)))

    def check_request(request):
        target = urlsplit(request.url)
        if target.scheme == "data":
            return
        if (target.scheme, target.netloc) != (origin.scheme, origin.netloc):
            external.append(request.url)

    page.on("request", check_request)
    page.goto(url, wait_until="load")
    labs = page.locator("#lesson .course-logic-lab")
    assert labs.count() == 3
    page.select_option("#language", "en")
    gate, half, full = (labs.nth(i) for i in range(3))

    def activate(locator):
        locator.tap() if width < 500 else locator.click()

    def assert_bits(lab, bits):
        buttons = lab.locator(".logic-controls button[aria-pressed]")
        assert buttons.count() == len(bits)
        assert [
            buttons.nth(i).get_attribute("aria-pressed") for i in range(len(bits))
        ] == [str(bool(bit)).lower() for bit in bits]

    def set_bits(lab, bits):
        buttons = lab.locator(".logic-controls button[aria-pressed]")
        for i, bit in enumerate(bits):
            button = buttons.nth(i)
            if button.get_attribute("aria-pressed") != str(bool(bit)).lower():
                activate(button)
        assert_bits(lab, bits)

    def highlighted(lab):
        row = lab.locator("tbody tr.logic-current")
        assert row.count() == 1
        assert row.get_attribute("aria-current") == "true"
        assert lab.locator("tbody tr[aria-current=true]").count() == 1
        return [int(v) for v in row.locator("td").all_text_contents()]

    def capture_table(lab):
        return lab.locator("table").element_handle(), lab.locator("tbody tr").element_handles()

    def assert_table_retained(capture):
        table, rows = capture
        assert table.evaluate("(table) => table.isConnected")
        assert all(row.evaluate("(row) => row.isConnected") for row in rows)

    # Gate selection and a touch/keyboard-accessible table update. The table
    # changes for a different logic operation, but not when a bit flips.
    activate(gate.locator(".logic-preview[aria-label=XNOR]"))
    assert gate.locator("select").input_value() == "XNOR"
    assert "Output is 1 when inputs match." in gate.locator("output").inner_text()
    gate_capture = capture_table(gate)
    for a, b in [(0, 0), (0, 1), (1, 1), (1, 0)]:
        set_bits(gate, [a, b])
        assert highlighted(gate) == [a, b, int(a == b)]
        assert_table_retained(gate_capture)

    # Check each half/full adder combination, including row identity; the
    # former full-adder code replaced all 40 body cells on each bit change.
    for lab, size in ((half, 2), (full, 3)):
        capture = capture_table(lab)
        for index in range(2 ** size):
            bits = [(index >> (size - 1 - j)) & 1 for j in range(size)]
            set_bits(lab, bits)
            total = sum(bits)
            assert highlighted(lab) == [*bits, total % 2, total // 2]
            assert_table_retained(capture)

    # Cin branches from (191, 150); no overlay covers the same vertical
    # segment in both directions. One animated path is emitted per branch.
    paths = full.locator(".logic-diagram svg").first.locator(".course-signal-loop")
    cin_paths = ["M42 235 H191 V150", "M191 150 V78 H217", "M191 150 H208"]
    for path in cin_paths:
        assert paths.and_(full.locator(f'path[d="{path}"]')).count() == 1
    assert full.locator(".logic-diagram svg").first.locator('path[d="M42 235 H191 V78 H217"]').count() == 0

    # Locale switches rebuild translated labels, but keep the gate type,
    # inputs, adder state, output and table selection intact, independently.
    set_bits(gate, [1, 0])
    set_bits(half, [0, 1])
    set_bits(full, [1, 0, 1])
    desc = {
        "hy": "Ելքը 1 է, երբ մուտքերը հավասար են։",
        "ru": "Выход равен 1 при одинаковых входах.",
        "en": "Output is 1 when inputs match.",
    }
    for lang in ("hy", "ru", "en"):
        page.select_option("#language", lang)
        assert page.locator("html").get_attribute("lang") == lang
        assert labs.count() == 3
        assert gate.locator("select").input_value() == "XNOR"
        assert gate.locator(".logic-preview[aria-label=XNOR]").get_attribute("aria-pressed") == "true"
        assert desc[lang] in gate.locator("output").inner_text()
        assert_bits(gate, [1, 0])
        assert highlighted(gate) == [1, 0, 0]
        assert_bits(half, [0, 1])
        assert highlighted(half) == [0, 1, 1, 0]
        assert_bits(full, [1, 0, 1])
        assert highlighted(full) == [1, 0, 1, 0, 1]
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")

    # Unary NOT hides the second input and has exactly two rows. B is still
    # retained internally so returning to another gate does not lose it.
    set_bits(gate, [1, 1])
    activate(gate.locator(".logic-preview[aria-label=NOT]"))
    assert gate.locator(".logic-controls button[aria-pressed]").nth(1).is_hidden()
    assert gate.locator("tbody tr").count() == 2
    assert highlighted(gate) == [1, 0]
    page.select_option("#language", "ru")
    assert gate.locator("select").input_value() == "NOT"
    assert "Инвертирует вход." in gate.locator("output").inner_text()
    assert highlighted(gate) == [1, 0]
    activate(gate.locator(".logic-preview[aria-label=AND]"))
    assert_bits(gate, [1, 1])
    assert highlighted(gate) == [1, 1, 1]

    # A reset is local to its experiment, and remains available in a new language.
    page.select_option("#language", "en")
    activate(half.get_by_role("button", name="Reset", exact=True))
    assert_bits(half, [0, 0])
    assert_bits(gate, [1, 1])
    assert_bits(full, [1, 0, 1])
    assert not errors, errors
    assert not external, external
    print(f"Passed {width}x{height}: gate/adder state in three locales, retained truth-table nodes, "
          "Cin direction, keyed descriptions, isolated reset, layout and browser errors.")


def main():
    with make_server(port=0) as server:
        worker = threading.Thread(target=server.serve_forever, daemon=True)
        worker.start()
        url = f"http://127.0.0.1:{server.server_port}/"
        try:
            with sync_playwright() as playwright:
                binary = os.environ.get("CHROMIUM_EXECUTABLE")
                launch = {"executable_path": binary} if binary else {}
                browser = playwright.chromium.launch(**launch)
                for width, height in [(1363, 936), (393, 852)]:
                    context = browser.new_context(
                        viewport={"width": width, "height": height},
                        is_mobile=width < 500,
                        has_touch=width < 500,
                    )
                    verify(context.new_page(), url, width, height)
                    context.close()
                browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
