const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const source = fs.readFileSync(path.join(root, "app.js"), "utf8");
const localResources = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map((x) => x[1]);
assert.ok(localResources.length >= 6);
for (const resource of localResources) {
  assert.ok(!/^[a-z]+:|^\/\//i.test(resource), resource);
  assert.ok(fs.existsSync(path.join(root, resource)), resource);
}
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((x) => x[1]);
assert.equal(ids.length, new Set(ids).size);
for (const id of [
  "language",
  "theme",
  "lesson",
  "topic-logical-operators",
  "topic-half-adder",
  "topic-full-adder",
  "circuit-practice",
  "circuit-practice-card",
])
  assert.ok(ids.includes(id));
const textKeys = [...new Set([...html.matchAll(/data-i18n="([^"]+)"/g)].map((x) => x[1]))];
const makeNode = (dataset = {}) => ({
  dataset,
  textContent: "",
  value: "",
  attributes: {},
  events: {},
  setAttribute(k, v) {
    this.attributes[k] = v;
  },
  addEventListener(k, f) {
    this.events[k] = f;
  },
});
const localized = textKeys.map((i18n) => makeNode({ i18n })),
  label = makeNode({ label: "nav" }),
  language = makeNode(),
  theme = makeNode();
const storage = new Map(),
  calls = { render: 0, workshop: 0, removed: 0 };
const doc = {
  documentElement: { lang: "", dataset: {} },
  getElementById(id) {
    return { language, theme }[id];
  },
  querySelectorAll(sel) {
    return sel === "[data-i18n]"
      ? localized
      : sel === "[data-label]"
        ? [label]
        : sel === ".course-logic-lab"
          ? [
              {
                remove() {
                  calls.removed++;
                },
              },
            ]
          : [];
  },
};
const window = {
  events: {},
  addEventListener(k, f) {
    this.events[k] = f;
  },
  dispatchEvent(e) {
    if (e.type === "course-render") calls.render++;
  },
  openCourseCircuit() {
    calls.workshop++;
  },
};
const sandbox = {
  document: doc,
  window,
  Event: class {
    constructor(type) {
      this.type = type;
    }
  },
  localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) },
};
vm.runInNewContext(source, sandbox, { filename: "app.js" });
assert.equal(doc.documentElement.lang, "hy");
const titles = new Set();
for (const lang of ["hy", "en", "ru"]) {
  language.value = lang;
  language.events.change();
  assert.equal(window.courseLocale, lang);
  assert.equal(doc.documentElement.lang, lang);
  assert.equal(storage.get("logiclab.locale"), lang);
  assert.ok(localized.every((n) => typeof n.textContent === "string" && n.textContent.length > 0));
  titles.add(localized.find((n) => n.dataset.i18n === "headline").textContent);
}
assert.equal(titles.size, 3);
theme.events.click();
assert.equal(doc.documentElement.dataset.theme, "dark");
assert.equal(theme.attributes["aria-pressed"], "true");
theme.events.click();
assert.equal(doc.documentElement.dataset.theme, "light");
assert.equal(calls.render, 3);
assert.equal(calls.removed, 3);
window.events.DOMContentLoaded();
assert.equal(calls.workshop, 4);
assert.ok(/connect-src 'none'/.test(html));
assert.ok(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket/.test(source));
for (const file of [
  "course/logic-gates.js",
  "course/circuit-practice.js",
  "course/course-logic-lab.js",
]) {
  const code = fs.readFileSync(path.join(root, file), "utf8");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket/.test(code), file);
  new vm.Script(code, { filename: file });
}
console.log(
  "Standalone source entry points, all three translations, theme, localization redraw, local preferences, policy and offline resource references verified (simulated DOM; not a browser)."
);

const sharedIndex = html.indexOf('src="course/logic-gates.js"');
assert.ok(sharedIndex >= 0);
for (const file of ["course/circuit-practice.js", "course/course-logic-lab.js"]) {
  assert.ok(
    sharedIndex < html.indexOf('src="' + file + '"'),
    file + " must load after shared engine"
  );
}
const shared = require("../course/logic-gates.js");
assert.deepEqual(shared.gateTypes, ["AND", "OR", "NOT", "XOR", "NAND", "NOR", "XNOR"]);
const expected = {
  AND: [0, 0, 0, 1],
  OR: [0, 1, 1, 1],
  NOT: [1, 1, 0, 0],
  XOR: [0, 1, 1, 0],
  NAND: [1, 1, 1, 0],
  NOR: [1, 0, 0, 0],
  XNOR: [1, 0, 0, 1],
};
for (const type of shared.gateTypes) {
  const bits = [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ];
  assert.deepEqual(
    bits.map(([a, b]) => shared.evaluateGate(type, a, b)),
    expected[type]
  );
}
assert.throws(() => shared.evaluateGate("toString", 0, 0), /gate/);
assert.throws(() => shared.evaluateGate("__proto__", 0, 0), /gate/);
const scriptContext = { window: {} };
vm.runInNewContext(
  fs.readFileSync(path.join(root, "course/logic-gates.js"), "utf8"),
  scriptContext
);
assert.equal(scriptContext.window.LogicLabGates.evaluateGate("XOR", 1, 0), 1);
console.log("Shared gate engine works in CommonJS and classic browser script contexts.");
