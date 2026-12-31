/*
 * Single source of truth for one-bit logic operations used by the demonstrations
 * and the circuit workshop. No DOM, storage, or network dependencies.
 */
((root, factory) => {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.LogicLabGates = api;
  }
})(typeof window !== "undefined" ? window : globalThis, () => {
  "use strict";
  const operations = Object.freeze({
    AND: (a, b) => a & b,
    OR: (a, b) => a | b,
    NOT: (a) => 1 - a,
    XOR: (a, b) => a ^ b,
    NAND: (a, b) => 1 - (a & b),
    NOR: (a, b) => 1 - (a | b),
    XNOR: (a, b) => 1 - (a ^ b),
  });
  const gateTypes = Object.freeze(Object.keys(operations));
  function evaluateGate(type, a, b) {
    if (!Object.hasOwn(operations, type)) throw new Error("gate");
    return operations[type](a, b);
  }
  return Object.freeze({ gateTypes, evaluateGate });
});
