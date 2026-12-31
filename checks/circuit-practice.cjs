const assert = require("node:assert/strict");
const {
  generate,
  format,
  evaluate,
  check,
  evaluateCircuit,
  combinations,
} = require("../course/circuit-practice.js");
// Repeatable pseudo-random sequence makes failures reproducible.
let seed = 0x51a2b3c4;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 0x100000000;
}
for (let difficulty = 1; difficulty <= 3; difficulty++)
  for (let i = 0; i < 100; i++) {
    const ast = generate(difficulty, random),
      nodes = [],
      wires = [];
    const build = (a) => {
      if (typeof a === "string") return a;
      const id = "g" + nodes.length;
      nodes.push({ id, type: a.type });
      a.args.forEach((arg, port) => wires.push({ from: build(arg), to: id, port }));
      return id;
    };
    wires.push({ from: build(ast), to: "Y", port: 0 });
    assert.ok(check(ast, nodes, wires).ok, format(ast));
    for (const v of combinations) assert.equal(evaluateCircuit(nodes, wires, v), evaluate(ast, v));
  }
assert.equal(check("a", [], []).kind, "open");
assert.equal(
  check(
    "a",
    [{ id: "g0", type: "NOT" }],
    [
      { from: "g0", to: "g0", port: 0 },
      { from: "g0", to: "Y", port: 0 },
    ]
  ).kind,
  "cycle"
);
assert.equal(check("a", [], [{ from: "b", to: "Y", port: 0 }]).kind, "wrong");
console.log(
  "300 generated expression circuits and all 2,400 truth rows validated, including incorrect, incomplete, cyclic circuits."
);
const { sketchView } = require("../course/circuit-practice.js");
const wide = sketchView(1050, 500, []);
assert.ok(Math.abs(wide.w / wide.h - 1050 / 500) < 1e-9);
assert.ok(
  wide.w > 620 && wide.h === 480,
  "wide scratch must expose more logical drawing area rather than stretch it"
);
const strokes = [
  [
    { x: wide.w - 2, y: wide.h - 2 },
    { x: 600, y: 50 },
  ],
];
const original = JSON.stringify(strokes);
const narrow = sketchView(270, 280, strokes);
assert.ok(Math.abs(narrow.w / narrow.h - 270 / 280) < 1e-9);
assert.ok(
  narrow.w >= strokes[0][0].x && narrow.h >= strokes[0][0].y,
  "all existing strokes fit after orientation/zoom change"
);
assert.equal(JSON.stringify(strokes), original, "resize never mutates stored strokes");
assert.deepEqual(sketchView(0, 0, []), { w: 620, h: 480 });
console.log(
  "Full-width sketch viewBox fits responsive aspect ratios and preserves earlier stroke coordinates."
);
const {
  boardFocusKey,
  restoreBoardFocus,
  keyboardPosition,
} = require("../course/circuit-practice.js");
function control(selector, dataset) {
  return {
    dataset,
    closest(s) {
      return s === selector ? this : null;
    },
    focus(options) {
      this.focused = options;
    },
  };
}
const oldPort = control("[data-port]", { id: "g1", port: "in", num: "0" });
const newPort = control("[data-port]", { id: "g1", port: "in", num: "0" });
const otherPort = control("[data-port]", { id: "g1", port: "in", num: "1" });
const outputPort = control("[data-port]", { id: "g1", port: "out", num: "0" });
const gateControl = control("[data-node-control]", { nodeControl: "g1" });
const wireControl = control("[data-wire]", { wire: "0" });
const board = {
  querySelectorAll: () => [otherPort, outputPort, newPort, gateControl, wireControl],
  focus(opts) {
    this.focused = opts;
  },
};
restoreBoardFocus(board, boardFocusKey(oldPort));
assert.deepEqual(
  newPort.focused,
  { preventScroll: true },
  "same semantic port receives focus after DOM replacement"
);
assert.equal(oldPort.focused, undefined, "must not focus detached node");
assert.equal(otherPort.focused, undefined, "must not focus wrong input");
assert.equal(outputPort.focused, undefined, "must not focus same-number output");
restoreBoardFocus(board, { kind: "node", id: "g1" });
assert.deepEqual(gateControl.focused, { preventScroll: true });
restoreBoardFocus(board, { kind: "wire", id: 0 });
assert.deepEqual(wireControl.focused, { preventScroll: true }, "numeric wire IDs matched");
restoreBoardFocus(board, { kind: "node", id: "deleted" });
assert.deepEqual(board.focused, { preventScroll: true }, "deleted targets fall back to the SVG");
const starting = { x: 100, y: 150 };
assert.deepEqual(keyboardPosition(starting, "ArrowRight"), { x: 112, y: 150 });
assert.deepEqual(keyboardPosition(starting, "ArrowUp", true), { x: 100, y: 148 });
assert.deepEqual(keyboardPosition({ x: 80, y: 45 }, "ArrowLeft"), { x: 80, y: 45 });
assert.deepEqual(keyboardPosition({ x: 475, y: 425 }, "ArrowDown"), { x: 475, y: 425 });
assert.equal(keyboardPosition(starting, "Tab"), null, "Tab is never captured for movement");
assert.deepEqual(
  starting,
  { x: 100, y: 150 },
  "keyboard calculation does not mutate until history captured"
);
console.log(
  "SVG keyboard semantic focus, deleted target fallback, arrow steps, board bounds and Tab exit verified."
);
const {
  selectedItem,
  removeCircuitSelection,
  connectedWireIndex,
} = require("../course/circuit-practice.js");
const editNodes = [
  { id: "g1", type: "AND" },
  { id: "g2", type: "NOT" },
];
const editWires = [
  { from: "a", to: "g1", port: 0 },
  { from: "b", to: "g1", port: 1 },
  { from: "g1", to: "g2", port: 0 },
  { from: "g2", to: "Y", port: 0 },
];
const snapshotBefore = JSON.stringify({ nodes: editNodes, wires: editWires });
assert.equal(connectedWireIndex(editWires, "g1", 1), 1);
assert.equal(connectedWireIndex(editWires, "g2", 1), -1);
assert.equal(connectedWireIndex(editWires, "Y", 0), 3);
assert.deepEqual(selectedItem(editNodes, editWires, { kind: "wire", id: 3 }), {
  kind: "wire",
  id: 3,
});
assert.equal(selectedItem(editNodes, editWires, { kind: "wire", id: 4 }), null);
assert.equal(selectedItem(editNodes, editWires, { kind: "node", id: "Y" }), null);
const unwired = removeCircuitSelection(editNodes, editWires, { kind: "wire", id: 1 });
assert.equal(unwired.removed, "wire");
assert.equal(unwired.nodes.length, 2);
assert.deepEqual(unwired.wires, [editWires[0], editWires[2], editWires[3]]);
const ungated = removeCircuitSelection(editNodes, editWires, { kind: "node", id: "g1" });
assert.equal(ungated.removed, "node");
assert.deepEqual(ungated.nodes, [editNodes[1]]);
assert.deepEqual(ungated.wires, [editWires[3]]);
assert.equal(removeCircuitSelection(editNodes, editWires, null).removed, null);
assert.equal(
  JSON.stringify({ nodes: editNodes, wires: editWires }),
  snapshotBefore,
  "input state remains available to undo"
);
console.log(
  "Explicit wire selection, disconnect, gate deletion with incident wires, invalid selection, and immutable undo input verified."
);

// The builder and the teaching demos must agree on every one-bit gate operation.
const { apply } = require("../course/circuit-practice.js");
const { gates } = require("../course/course-logic-lab.js");
for (const [name, gate] of Object.entries(gates)) {
  for (const a of [0, 1])
    for (const b of [0, 1]) {
      assert.equal(apply(name, [a, b]), gate.evaluate(a, b), name + " " + a + " " + b);
    }
}
assert.throws(() => format({ type: "XOR", args: ["a", "b"] }), /Unsupported expression operator/);
assert.throws(() => check({ type: "UNKNOWN", args: ["a"] }, [], []), /gate/);
console.log("Gate engines agree; expression formatting and unexpected errors are guarded.");

// A feedback loop anywhere in the drawing makes the diagram invalid.
const {
  hasCycle,
  wireIndex,
  signalLevels,
  canPlaceGate,
  findGatePosition,
} = require("../course/circuit-practice.js");
const disconnected = [
  { id: "g1", type: "NOT" },
  { id: "g2", type: "AND" },
];
const loopWires = [
  { from: "a", to: "Y", port: 0 },
  { from: "g1", to: "g2", port: 0 },
  { from: "g2", to: "g1", port: 0 },
];
assert.equal(hasCycle(disconnected, loopWires), true);
assert.equal(check("a", disconnected, loopWires).kind, "cycle");
assert.equal(
  check("a", disconnected, [loopWires[0]]).ok,
  true,
  "an unused acyclic gate is allowed"
);
assert.equal(hasCycle(disconnected, [loopWires[0], loopWires[1]]), false);
assert.equal(
  check(
    "a",
    [],
    [
      { from: "a", to: "Y", port: 0 },
      { from: "b", to: "Y", port: 0 },
    ]
  ).kind,
  "open"
);
assert.equal(wireIndex(loopWires).get("g2").get(0)[0], loopWires[1]);
assert.deepEqual(signalLevels(disconnected, loopWires, { a: 0, b: 0, c: 0 }), [0, null, null]);
assert.deepEqual(
  signalLevels(disconnected, [{ from: "g2", to: "Y", port: 0 }], { a: 0, b: 0, c: 0 }),
  [null]
);
// Twenty automatic placements must fit without crossing the connector hit areas.
// A removed slot is reusable without overlapping its former neighbors.
const placed = [];
for (let i = 0; i < 20; i++) {
  const free = findGatePosition(placed);
  assert.ok(free, "all twenty gates should fit");
  assert.ok(canPlaceGate(free, placed));
  placed.push({ id: "g" + i, type: i % 2 ? "NOT" : "AND", ...free });
}
assert.equal(findGatePosition(placed), null);
const vacant = placed.shift();
assert.deepEqual(findGatePosition(placed), { x: vacant.x, y: vacant.y });
assert.equal(canPlaceGate(placed[0], placed), false);
assert.equal(canPlaceGate(placed[0], placed, placed[0].id), true);
console.log(
  "Disconnected cycles, indexed inputs, unresolved signals and 20 nonoverlapping placements verified."
);
