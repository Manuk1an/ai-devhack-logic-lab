# Independent review follow-up (unpublished)

Baseline: public release commit `3bcb1b2f4475c0b16b84f37cae58c5b06b84761c`.
This independently prepared preview addresses the 20 findings furnished by the owner.
It is not a published release, and does not alter the original AI DevHack site.

| # | Finding | Resolution and evidence |
|---|---|---|
| 1 | Mouse selection could leave stale keyboard focus and delete a different gate | Pointer selection now synchronizes focus; real browser reproduces focus-first, pointer-select-second, Delete. |
| 2 | Inserting after deletion reused an occupied position | Search for an available slot, not an index calculated from node count. Tests cover deletion and new insertion. |
| 3 | Default gate ports overlapped | Placement and movement check a conservative rectangle encompassing hit areas; 20 default non-overlapping slots tested. |
| 4 | New expression erased scratch strokes | Scratch strokes and text notes are independent of circuit task resets, with independent stroke undo. Real browser tests. |
| 5 | Secondary click could reconnect an existing port | Ignore non-primary button events, preserving wires. Right-click regression test. |
| 6 | Feedback loop disconnected from Y could pass grading | Detect cycles across the entire directed gate graph before validating eight truth rows. Node regression. |
| 7 | Unknown signal was indistinguishable from zero | Separate unresolved, low and high styles, textual legend and accessible signal labels. Regression tests. |
| 8 | Language change reset demonstrations | Persist gate choice and independent gate/adder input bits during the in-page locale change. Browser tests. |
| 9 | Selected difficulty reset on locale change | Pending difficulty selection remains while switching locale. Browser tests. |
| 10 | “Close workshop” only scrolled | Label now accurately says “Back to workshop overview”; navigation is not represented as closing/collapsing the editor. Browser test. |
| 11 | Selected-output feedback remained after deselecting | Clear feedback when gate, wire or background selection cancels a connection. Browser regression. |
| 12 | Full Adder Cin indication showed opposing animation | Separate trunk and two direction-correct branches, with no reverse overlap. SVG path and overlay browser checks. |
| 13 | General-purpose server exposed all project files | Loopback-only server reads fixed public assets into memory, rejects invalid Host, symlinked assets and unlisted/traversal paths. Security regression tests. |
| 14 | Browser test allowed any localhost port | Restrict exact test server origin (or reviewed offline files); observe and abort disallowed requests. Second-port test confirms zero requests reached the listener. |
| 15 | Moving a gate rebuilt the entire SVG | Update only moved-gate geometry and incident wires; tests verify original gate/wire node identity after moving. |
| 16 | Gate evaluation repeatedly filtered all wires | Index wires by destination and input port before evaluation; preserve exact-one-driver behavior. Node regression. |
| 17 | Input switch rebuilt truth table rows | Preserve the rows unless the selected gate type/locale changes; update old/new highlight only. Browser tests verify row identity. |
| 18 | Monolithic mount function | Separate task panel, scratchpad, palette, board renderer, circuit editor and orchestration. No public interface rewrite. |
| 19 | Duplicated gate arithmetic | One common pure gate module used by both labs and adders. Independent truth-table tests verify it in CommonJS and classic browser contexts. |
| 20 | Locale definitions depended on insertion order | Key gate descriptions by gate name in each language. Tests verify all 21 localized definitions. |

Baseline browser reproduction independently verified findings #1–5: deleting the focused
first item instead of the pointer-selected second item, identical coordinates after
delete/add, default output and input center distance of 5 SVG units, scratch stroke count
dropping from 1 to 0, and a right-click replacing an a-source wire with a b-source wire.

These checks target the reported cases and do not guarantee absence of new defects.
The desktop/tablet/phone viewports are browser emulation, not physical-device tests.
