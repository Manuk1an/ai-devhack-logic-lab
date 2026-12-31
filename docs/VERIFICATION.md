# Release review

This standalone source release is derived from the AI DevHack logic teaching modules. The original source repository and its deployed site have not been modified.

## Included
- Standalone HTML, CSS and JavaScript interface.
- The circuit workshop and logic lab source (no external assets).
- Three independent test programs, contributor guide, README and MIT license.

## Excluded
- All private lesson text, recordings, source indexes, real exam banks and answer keys.
- All account/authentication, learner progress, server grading, analytics, production hosting and database files.
- All third-party media, vendor binaries, 3D models, existing deployment/test metadata and historical Git objects.
- No credentials, contact identifiers, private URLs or real learner records are intended to be included.

## Tests
- All seven gate truth tables, all half/full adder cases.
- 300 generated circuits and 2,400 truth rows; incomplete, wrong and cyclic circuits.
- Scratchpad viewBox arithmetic, keyboard semantic focus helper checks, movement bounds and signal checks.
- Select a wire by its input port; remove only a selected wire; remove a gate with its incident wires; invalid selection and immutable undo inputs. Explicit editing controls are directly above the circuit board.
- Standalone entry points, three-language copy, theme switching, redraw and storage interfaces in a simulated DOM; syntax checks for standalone modules; offline resource checks.
- Source formatted consistently; seeded exercise generation makes test failures reproducible.
- A real Chromium 131 headless browser passed desktop (1363 × 936), tablet (820 × 1180)
  and touch-emulated mobile (393 × 852) checks: adding, wiring, selecting a connected input,
  disconnecting, deleting gates and incident wires, undo, arrow-key movement, language changes,
  preservation of circuit and notes, input signal updates, themes, no horizontal overflow,
  and no uncaught browser errors or outbound requests. Desktop/tablet sketch and undo passed.
- Touch tests discovered a duplicated gate on a touch tap; corrected the synthesized-click
  handling and reran all three viewport tests successfully.
- The single-file offline review also passed the desktop interaction test.
- Reviewed desktop homepage and mobile workshop screenshots. This is browser emulation,
  not physical-device or comprehensive accessibility testing.
- The owner approved MIT licensing and public release of this separate project.

## Independent code-review follow-up (unpublished)

The owner's 20-item review was audited against the public commit named in
[CODE-REVIEW.md](CODE-REVIEW.md). All 20 were addressed in the preview, including the
navigation label correction (#10), which deliberately does not close or clear the editor.
The five highest-priority defects were independently reproduced in baseline Chromium.

Final integration results:

- `npm test` passed the independently expected gate/adder truth tables, 21 named
  locale entries, 300 seeded generated expressions with 2,400 truth rows, circuit
  editing/keyboard/placement/cycle/unknown-signal tests, shared evaluator, and eight
  local server/request-policy tests.
- `checks/browser.py` passed 1363 × 936, 820 × 1180, and touch-emulated 393 × 852.
  Another loopback port was blocked and received zero requests.
- `checks/browser-circuit.py` passed the same three viewports, covering gate/wire
  selection, right click, placement, editor undo, independent scratch/notes/difficulty,
  unknown signals, retained DOM identity and mobile touch.
- `checks/browser-demos.py` passed desktop and touch-mobile tests, preserving
  state/all three locales, truth-table DOM rows and correctly directed Cin overlays.
- Prettier check passed for all HTML, JS, CSS, and JSON source.
- Reviewed desktop and mobile screenshots. Physical devices were not tested.
- Public GitHub main and the original AI DevHack site remain unchanged; this follow-up
  is an unpublished source snapshot awaiting the owner's decision.
