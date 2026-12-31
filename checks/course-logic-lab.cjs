const assert = require("node:assert/strict");
const { gates, half, full } = require("../course/course-logic-lab.js");
const expected = {
  AND: [0, 0, 0, 1],
  OR: [0, 1, 1, 1],
  XOR: [0, 1, 1, 0],
  NAND: [1, 1, 1, 0],
  NOR: [1, 0, 0, 0],
  XNOR: [1, 0, 0, 1],
};
for (const [name, outputs] of Object.entries(expected)) {
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => gates[name].evaluate(i >> 1, i & 1)),
    outputs
  );
}
assert.deepEqual(
  [0, 1].map((i) => gates.NOT.evaluate(i)),
  [1, 0]
);
for (let a = 0; a < 2; a++)
  for (let b = 0; b < 2; b++) {
    const h = half(a, b);
    assert.equal(h.sum + 2 * h.carry, a + b);
    for (let c = 0; c < 2; c++) {
      const f = full(a, b, c);
      assert.equal(f.sum + 2 * f.carry, a + b + c);
    }
  }
console.log("All gate and adder truth tables passed.");
const { gateDescription } = require("../course/course-logic-lab.js");
const { evaluateGate } = require("../course/logic-gates.js");
for (const locale of ["hy", "en", "ru"]) {
  for (const name of Object.keys(gates)) {
    assert.equal(typeof gateDescription(locale, name), "string");
    assert.ok(gateDescription(locale, name).trim().length > 0);
  }
}
assert.equal(gateDescription("hy", "NAND"), "AND-ի շրջված ելքը։");
assert.equal(gateDescription("hy", "NOR"), "OR-ի շրջված ելքը։");
assert.equal(gateDescription("en", "XNOR"), "Output is 1 when inputs match.");
assert.equal(gateDescription("ru", "NOT"), "Инвертирует вход.");
// The educational demonstrations use the same bit operations as the builder.
for (const name of Object.keys(gates)) {
  for (let a = 0; a < 2; a++) {
    for (let b = 0; b < 2; b++) {
      assert.equal(gates[name].evaluate(a, b), evaluateGate(name, a, b));
    }
  }
}
console.log("All 21 named locale gate descriptions and shared evaluations passed.");
