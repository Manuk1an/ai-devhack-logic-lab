# Logic Lab · AI DevHack

A free, lightweight, browser-based learning environment for digital logic. Designed for beginners and educators who want to work through Boolean circuits by experimenting rather than memorizing.

## What it does

- Explore seven standard logic gates: AND, OR, NOT, XOR, NAND, NOR and XNOR.
- Experiment with half and full adders, live diagrams and truth tables.
- Generate Boolean-expression exercises in three difficulty levels.
- Place, move and connect logic gates with a mouse, touch or keyboard.
- Select a gate or wire and delete only that gate or disconnect only that wire, with undo. Tapping a connected input also selects its wire.
- Validate complete circuits against all eight possible assignments to three input bits; explain incorrect, incomplete and cyclic circuits.
- Sketch freely, keep independent notes, undo circuit edits, and view hints or solution steps.
- Switch between Armenian, English and Russian, and light/dark themes.

The lab runs on the client. There is no account, analytics service, network API, server database, or telemetry. Language and theme may be stored locally; drawings and notes are kept in memory until the page reloads.

## Quick start

Use any modern browser. Open `index.html` directly or serve the explicitly allowlisted web assets using Python 3:

```sh
npm start
# or: python3 scripts/serve.py
```

Then open http://127.0.0.1:8080/. The server binds only to loopback and does not serve unrelated files. Restart it after editing source files.

No npm install, build step, or API key is required at runtime. To run the independent regression checks with Node.js 18 or later and Python 3:

```sh
npm test
```

### Optional browser integration tests

The Node and server regression tests need no third-party dependencies. To run the optional real-browser checks, install
Python Playwright and its Chromium browser in your own development environment:

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 checks/browser.py
python3 checks/browser-circuit.py
python3 checks/browser-demos.py
```

Alternatively supply an installed compatible Chromium executable with the
`CHROMIUM_EXECUTABLE` environment variable. The tests start an isolated loopback
server and use synthetic data only.

## Keyboard controls

Use Tab to focus palette buttons, gates, wires or connection points. Use Enter or Space to add, select or connect. Arrow keys move a selected gate; hold Shift for finer steps. Delete removes a gate or wire; Escape cancels the selected port.

## Structure

- `index.html`, `app.js`, `style.css`: standalone interface, localization, theme.
- `course/logic-gates.js`: shared, dependency-free one-bit Boolean operations.
- `course/course-logic-lab.*`: truth tables, gate and adder demonstrations.
- `course/circuit-practice.*`: expression generation, circuit engine and visual workspace.
- `scripts/serve.py`: isolated loopback static asset server.
- `checks/`: deterministic truth-table checks, seeded circuit and server regression tests, and optional browser checks.

The project is an independent educational workshop extracted from AI DevHack, not a mirror of the full private course or production service. Exercises are generated from Boolean operations; it contains no lecture recordings, private lesson transcripts, production credentials, student records or production quiz answer bank.

See [architecture](docs/ARCHITECTURE.md), [verification](docs/VERIFICATION.md),
[independent review follow-up](docs/CODE-REVIEW.md), and [security and privacy](SECURITY.md).

## Contributing

Reproducible bug reports, accessible interface improvements, independently written educational examples and translations are welcome. Before submitting, run the regression checks and test the affected interaction in a browser. Do not submit private classroom content, personal records, API keys or assets without permission. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Released under the [MIT License](LICENSE).
