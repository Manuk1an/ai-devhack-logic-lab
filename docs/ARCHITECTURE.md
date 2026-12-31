# Architecture

This is a static, dependency-free browser application. It requires no backend.

- `index.html`: semantic page structure, navigation, content security policy.
- `app.js`: page-level localization and theme. Preferences only are persisted.
- `course/course-logic-lab.js`: gate truth tables and adder demonstrations.
- `course/circuit-practice.js`: pure Boolean-expression and circuit evaluation functions,
  followed by the browser-only editor and its rendering/event handlers.
- Separate CSS files keep common page styling and workshop-specific controls distinct.
- `checks/`: deterministic Node tests and optional Playwright browser integration checks.

## Circuit representation

A gate is `{id, type, x, y}`; a directed wire is `{from, to, port}`.
The fixed inputs are `a`, `b`, and `c`; `Y` is the output.
Each destination input accepts a single driver. A source may drive multiple destinations.
The reader walks backward from Y, caches results and detects cycles.
A correct circuit must match the generated expression across all eight input combinations.
The editor stores board snapshots before destructive changes (up to 80).
Selecting a connected input without choosing an output selects its wire for disconnection.
A new exercise intentionally starts a fresh board; notes remain independent.

## Privacy

State is held in the current page. Only theme and locale are saved in local storage.
User-provided text is inserted as text or assigned to form values, not HTML.
The content security policy blocks outbound data connections. The project has no credentials,
server operations, enrollment data, or dependencies at runtime.
