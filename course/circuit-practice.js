(() => {
  "use strict";
  const types = ["AND", "OR", "NOT", "XOR", "NAND", "NOR", "XNOR"];
  const vars = ["a", "b", "c"];
  const op = (type, a, b) => ({ type, args: type === "NOT" ? [a] : [a, b] });
  const evaluate = (ast, v) =>
    typeof ast === "string"
      ? v[ast]
      : apply(
          ast.type,
          ast.args.map((x) => evaluate(x, v))
        );
  const { evaluateGate } =
    typeof module !== "undefined" && module.exports
      ? require("./logic-gates.js")
      : window.LogicLabGates;
  const apply = (type, args) => evaluateGate(type, ...args);
  function format(ast, parent = 0) {
    if (typeof ast === "string") return ast;
    // Exercise expressions use C-style logical AND, OR and NOT only.
    // Reject unsupported syntax rather than displaying a false expression.
    if (!["NOT", "AND", "OR"].includes(ast.type))
      throw new Error("Unsupported expression operator: " + ast.type);
    const p = ast.type === "NOT" ? 3 : ast.type === "AND" ? 2 : 1;
    const result =
      ast.type === "NOT"
        ? "!" + format(ast.args[0], p)
        : ast.args.map((x) => format(x, p)).join(ast.type === "AND" ? " && " : " || ");
    return p < parent ? "(" + result + ")" : result;
  }
  const combinations = Array.from({ length: 8 }, (_, i) => ({
    a: (i >> 2) & 1,
    b: (i >> 1) & 1,
    c: i & 1,
  }));
  function generate(level = 2, r = Math.random) {
    const random = (n) => Math.floor(r() * n),
      shuffle = (a) => {
        a = [...a];
        for (let i = a.length - 1; i > 0; i--) {
          const j = random(i + 1);
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      };
    const lit = (v, neg) => (neg ? op("NOT", v) : v);
    const [a, b, c] = shuffle(vars),
      neg = () => random(2) === 1;
    if (level === 1)
      return op(
        random(2) ? "AND" : "OR",
        lit(a, neg()),
        op(random(2) ? "AND" : "OR", lit(b, neg()), lit(c, neg()))
      );
    if (level === 2) {
      const first = random(8),
        second = (first + 1 + random(7)) % 8;
      const term = (n) =>
        vars.map((v, i) => lit(v, Boolean(n & (1 << (2 - i))))).reduce((x, y) => op("AND", x, y));
      return op("OR", term(first), term(second));
    }
    return op(
      "NOT",
      op(
        "OR",
        op("AND", lit(a, neg()), lit(b, neg())),
        op("AND", lit(c, neg()), op("OR", lit(a, neg()), lit(b, neg())))
      )
    );
  }
  // Each destination port must have exactly one driver. Build the index once
  // per evaluator rather than scanning the wire array at every recursive input.
  function wireIndex(wires) {
    const byDestination = new Map();
    for (const wire of wires) {
      if (!byDestination.has(wire.to)) byDestination.set(wire.to, new Map());
      const ports = byDestination.get(wire.to);
      if (!ports.has(wire.port)) ports.set(wire.port, []);
      ports.get(wire.port).push(wire);
    }
    return byDestination;
  }
  // Check the complete directed graph, including components not connected to Y.
  // Missing inputs do not hide feedback loops in other parts of the diagram.
  function hasCycle(nodes, wires) {
    const adjacency = new Map(nodes.map((node) => [node.id, []]));
    for (const { from, to } of wires) {
      if (adjacency.has(from) && adjacency.has(to)) adjacency.get(from).push(to);
    }
    const active = new Set(),
      done = new Set();
    function visit(id) {
      if (active.has(id)) return true;
      if (done.has(id)) return false;
      active.add(id);
      for (const to of adjacency.get(id)) if (visit(to)) return true;
      active.delete(id);
      done.add(id);
      return false;
    }
    return [...adjacency.keys()].some(visit);
  }
  function circuitReader(nodes, wires, inputs) {
    const seen = new Set(),
      cache = new Map(),
      map = new Map(nodes.map((n) => [n.id, n])),
      byDestination = wireIndex(wires);
    const source = (dest, port) => {
      const matches = byDestination.get(dest)?.get(port);
      if (matches?.length !== 1) throw Error("open");
      return run(matches[0].from);
    };
    function run(id) {
      if (vars.includes(id)) return inputs[id];
      if (cache.has(id)) return cache.get(id);
      if (seen.has(id)) throw Error("cycle");
      const n = map.get(id);
      if (!n || !types.includes(n.type)) throw Error("open");
      seen.add(id);
      try {
        const vals = Array.from({ length: n.type === "NOT" ? 1 : 2 }, (_, i) => source(id, i));
        const v = apply(n.type, vals);
        cache.set(id, v);
        return v;
      } finally {
        seen.delete(id);
      }
    }
    return { source, run };
  }
  function evaluateCircuit(nodes, wires, inputs) {
    return circuitReader(nodes, wires, inputs).source("Y", 0);
  }
  function signalLevels(nodes, wires, inputs) {
    const read = circuitReader(nodes, wires, inputs);
    return wires.map(({ from }) => {
      try {
        return read.run(from);
      } catch (e) {
        if (e.message === "open" || e.message === "cycle") return null;
        throw e;
      }
    });
  }
  function risingSignals(previous, next) {
    return next.map((value, i) => value === 1 && previous[i] === 0);
  }
  function check(ast, nodes, wires) {
    try {
      if (hasCycle(nodes, wires)) return { ok: false, kind: "cycle" };
      for (const v of combinations) {
        const expected = evaluate(ast, v),
          actual = evaluateCircuit(nodes, wires, v);
        if (actual !== expected) return { ok: false, kind: "wrong", v, expected, actual };
      }
      return { ok: true };
    } catch (e) {
      if (e.message === "open" || e.message === "cycle") return { ok: false, kind: e.message };
      throw e;
    }
  }
  const SKETCH_W = 620,
    SKETCH_H = 480;
  // Expand the SVG's logical drawing area to match its actual viewport, not
  // the other way round. A uniform scale keeps circles and handwriting true;
  // a later rotation/resize fits all existing points without mutating strokes.
  function sketchView(width, height, strokes) {
    let w = SKETCH_W,
      h = SKETCH_H;
    for (const stroke of strokes)
      for (const p of stroke) {
        w = Math.max(w, p.x);
        h = Math.max(h, p.y);
      }
    const aspect = width / height;
    if (!Number.isFinite(aspect) || aspect <= 0) return { w, h };
    if (w / h < aspect) w = h * aspect;
    else h = w / aspect;
    return { w, h };
  }
  // The SVG is rebuilt after every edit. Remember the semantic target, not
  // the detached DOM node, and restore focus without moving the page.
  function boardFocusKey(target) {
    if (!target?.closest) return null;
    const port = target.closest("[data-port]");
    if (port)
      return {
        kind: "port",
        id: port.dataset.id,
        direction: port.dataset.port,
        num: port.dataset.num,
      };
    const gate = target.closest("[data-node-control]");
    if (gate) return { kind: "node", id: gate.dataset.nodeControl };
    const wire = target.closest("[data-wire]");
    if (wire) return { kind: "wire", id: wire.dataset.wire };
    return null;
  }
  function restoreBoardFocus(board, key) {
    if (!key) return;
    // All attributes are generated here from known gate and port indices.
    const targets = board.querySelectorAll("[data-port],[data-node-control],[data-wire]");
    const match = Array.from(targets).find((node) => {
      const other = boardFocusKey(node);
      return (
        other?.kind === key.kind &&
        other.id === String(key.id) &&
        (key.kind !== "port" ||
          (other.direction === key.direction && other.num === String(key.num)))
      );
    });
    (match || board).focus({ preventScroll: true });
  }
  function keyboardPosition(node, key, fine = false) {
    const directions = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    if (!Object.hasOwn(directions, key)) return null;
    const direction = directions[key];
    const step = fine ? 2 : 12;
    return {
      x: Math.min(475, Math.max(80, node.x + direction[0] * step)),
      y: Math.min(425, Math.max(45, node.y + direction[1] * step)),
    };
  }
  // Resolve and remove a selected item without modifying the original board.
  function selectedItem(nodes, wires, selection) {
    if (selection?.kind === "node")
      return nodes.find((n) => n.id === selection.id) ? { kind: "node", id: selection.id } : null;
    if (
      selection?.kind === "wire" &&
      Number.isInteger(selection.id) &&
      selection.id >= 0 &&
      selection.id < wires.length
    )
      return { kind: "wire", id: selection.id };
    return null;
  }
  function removeCircuitSelection(nodes, wires, selection) {
    const item = selectedItem(nodes, wires, selection);
    if (!item) return { nodes, wires, removed: null };
    if (item.kind === "node")
      return {
        nodes: nodes.filter((n) => n.id !== item.id),
        wires: wires.filter((w) => w.from !== item.id && w.to !== item.id),
        removed: "node",
      };
    return { nodes, wires: wires.filter((_, i) => i !== item.id), removed: "wire" };
  }
  function connectedWireIndex(wires, id, port) {
    return wires.findIndex((w) => w.to === id && w.port === port);
  }
  // This conservative rectangle includes the visible gate, label, connector
  // and both 15-unit hit radii. Adjacent controls must have a real gap.
  const gateBounds = ({ x, y }) => ({ left: x - 27, right: x + 88, top: y - 46, bottom: y + 41 });
  function canPlaceGate(position, nodes, ignoredId = null) {
    const a = gateBounds(position);
    return nodes.every((node) => {
      if (node.id === ignoredId) return true;
      const b = gateBounds(node);
      return (
        a.right + 2 < b.left || b.right + 2 < a.left || a.bottom + 2 < b.top || b.bottom + 2 < a.top
      );
    });
  }
  function findGatePosition(nodes, preferred = null) {
    const first = preferred && {
      x: Math.min(475, Math.max(80, preferred.x)),
      y: Math.min(425, Math.max(46, preferred.y)),
    };
    if (first && canPlaceGate(first, nodes)) return first;
    // Twenty nonoverlapping slots fit with usable, distinct port hit targets.
    const grid = [46, 140, 235, 330, 425].flatMap((y) =>
      [90, 210, 330, 450].map((x) => ({ x, y }))
    );
    const ordered = (positions) =>
      first
        ? positions.sort(
            (a, b) =>
              Math.hypot(a.x - first.x, a.y - first.y) - Math.hypot(b.x - first.x, b.y - first.y)
          )
        : positions;
    const slot = ordered(grid).find((candidate) => canPlaceGate(candidate, nodes));
    if (slot) return slot;
    // A manually moved gate may block a grid slot. Search additional positions
    // before explaining that the student needs to make room.
    const alternatives = [];
    for (let y = 46; y <= 425; y += 5)
      for (let x = 80; x <= 475; x += 5) alternatives.push({ x, y });
    return ordered(alternatives).find((candidate) => canPlaceGate(candidate, nodes)) || null;
  }
  if (typeof document === "undefined") {
    if (typeof module !== "undefined")
      module.exports = {
        types,
        vars,
        apply,
        format,
        evaluate,
        generate,
        evaluateCircuit,
        check,
        combinations,
        signalLevels,
        risingSignals,
        sketchView,
        boardFocusKey,
        restoreBoardFocus,
        keyboardPosition,
        selectedItem,
        removeCircuitSelection,
        connectedWireIndex,
        wireIndex,
        hasCycle,
        canPlaceGate,
        findGatePosition,
      };
    return;
  }
  const words = {
    hy: {
      title: "Գծագրերի վարժարան",
      intro: "Վարժարանը կտա պատահական Boolean արտահայտություն։ Կառուցիր դրան համապատասխան սխեման։",
      open: "Բացել վարժարանը",
      close: "Վերադառնալ ընտրացանկին",
      next: "Նոր արտահայտություն",
      level: "Բարդություն",
      levels: ["Հեշտ", "Միջին", "Բարդ"],
      scratch: "Սևագիր",
      scratchHint: "Մատով կամ մկնիկով ազատ գծիր այստեղ՝ մինչև սխեման հավաքելը։",
      undo: "Հետ",
      clear: "Մաքրել",
      board: "Կառուցիր գծագիրը",
      boardHint:
        "Սեղմիր տարրին՝ ավելացնելու համար, կամ քաշիր այն դեպի դաշտը։ Տեղափոխիր տարրերը մատով։ Լար միացնելու համար սկզբում սեղմիր ելքի կետին, հետո՝ հաջորդ տարրի մուտքին։",
      delete: "Ջնջել ընտրվածը",
      reset: "Մաքրել սխեման",
      check: "Ստուգել սխեման",
      hint: "Հուշում",
      hintText:
        "Սկսիր ! գործողություններից, հետո &&, վերջում ||։ AND և OR տարրերը երկմուտք են՝ երեք մուտքի համար շղթայիր երկու տարր։",
      success: "Ճիշտ է․ սխեմայի ելքը համապատասխանում է բոլոր 8 մուտքային համադրություններին։",
      wrong: "Դեռ սխալ է։ Փորձիր այս համադրությունը",
      openWire: "Սխեման ավարտված չէ․ Y-ին և դրա բոլոր օգտագործվող տարրերի մուտքերին լար միացրու։",
      cycle: "Սխեմայում հետադարձ օղակ կա․ այս վարժության համար այն պետք է լինի առանց օղակների։",
      selected: "Ընտրված ելք",
      sourceFirst: "Ընտրիր նախ ելքի կետը։",
      connected: "Լարը միացված է։",
      limit: "Առավելագույնը 20 տարր։",
      noSpace: "Ազատ տեղ չկա։ Տեղափոխիր որևէ տարր։",
      input: "Մուտք",
      output: "Ելք",
      noSelection: "Ընտրիր տարր կամ լար՝ ջնջելու համար։",
      clearSketch: "Մաքրել սևագիրը",
      scratchUndo: "Հետարկել վերջին գիծը",
      boardUndo: "Հետարկել վերջին փոփոխությունը",
      refresh: "Նոր արտահայտությունը մաքրում է սխեման։ Սևագիրն ու նշումները պահպանվում են։",
      solution: "Ցույց տալ լուծման քայլերը",
      steps: "Լուծման քայլեր",
      note: "Մուտքերը a, b, c են, ելքը՝ Y։ Գծելիս կարող ես ճյուղավորել նույն ելքը մի քանի մուտքի։",
    },
    en: {
      title: "Logic circuit workshop",
      intro:
        "The workshop gives you a random Boolean expression. Build the circuit that matches it.",
      open: "Open workshop",
      close: "Back to workshop overview",
      next: "New expression",
      level: "Difficulty",
      levels: ["Easy", "Medium", "Hard"],
      scratch: "Scratchpad",
      scratchHint: "Sketch freely with your finger or mouse before building the circuit.",
      undo: "Undo",
      clear: "Clear",
      board: "Build the circuit",
      boardHint:
        "Tap a gate to add it, or drag it onto the workspace. Move gates with your finger. To connect a wire, tap an output port, then an input port.",
      delete: "Delete selection",
      reset: "Clear circuit",
      check: "Check circuit",
      hint: "Hint",
      hintText:
        "Start with !, then &&, then ||. AND and OR have two inputs; cascade two gates when combining three inputs.",
      success: "Correct: the circuit matches all eight input combinations.",
      wrong: "Not quite. Try this input combination",
      openWire: "The circuit is incomplete. Connect Y and every required gate input.",
      cycle: "There is a feedback loop. This exercise requires an acyclic circuit.",
      selected: "Selected output",
      sourceFirst: "Select an output port first.",
      connected: "Wire connected.",
      limit: "Maximum 20 gates.",
      noSpace: "There is no free space. Move an existing gate to make room.",
      input: "Input",
      output: "Output",
      noSelection: "Select a gate or wire to delete.",
      clearSketch: "Clear sketch",
      scratchUndo: "Undo last stroke",
      boardUndo: "Undo last edit",
      refresh:
        "A new expression replaces the task and clears the circuit. Your sketch and notes stay.",
      solution: "Show solution steps",
      steps: "Solution steps",
      note: "Inputs a, b, c; output Y. One output may fan out to several inputs.",
    },
    ru: {
      title: "Практикум логических схем",
      intro: "Тренажёр даст случайное булево выражение. Собери схему, которая ему соответствует.",
      open: "Открыть практикум",
      close: "К обзору практикума",
      next: "Новое выражение",
      level: "Сложность",
      levels: ["Лёгкая", "Средняя", "Сложная"],
      scratch: "Черновик",
      scratchHint: "Свободно рисуйте пальцем или мышью, прежде чем собирать схему.",
      undo: "Отменить",
      clear: "Очистить",
      board: "Соберите схему",
      boardHint:
        "Нажмите элемент, чтобы добавить его, или перетащите на поле. Перемещайте элементы пальцем. Для провода нажмите выход, затем вход.",
      delete: "Удалить выбранное",
      reset: "Очистить схему",
      check: "Проверить схему",
      hint: "Подсказка",
      hintText:
        "Начните с !, затем &&, затем ||. AND и OR имеют два входа: для трёх входов соедините два элемента каскадом.",
      success: "Верно: схема совпадает на всех восьми комбинациях.",
      wrong: "Пока неверно. Проверьте комбинацию",
      openWire: "Схема не завершена. Подключите Y и все используемые входы.",
      cycle: "Обнаружена петля обратной связи. Здесь нужна схема без циклов.",
      selected: "Выбранный выход",
      sourceFirst: "Сначала выберите выход.",
      connected: "Провод подключён.",
      limit: "Не более 20 элементов.",
      noSpace: "Нет свободного места. Передвиньте существующий элемент.",
      input: "Вход",
      output: "Выход",
      noSelection: "Выберите элемент или провод для удаления.",
      clearSketch: "Очистить черновик",
      scratchUndo: "Отменить штрих",
      boardUndo: "Отменить изменение",
      refresh: "Новое выражение очищает схему. Черновик и заметки сохраняются.",
      solution: "Показать шаги решения",
      steps: "Шаги решения",
      note: "Входы a, b, c; выход Y. Один выход можно разветвлять на несколько входов.",
    },
  };
  const signalTitle = { hy: "Փորձարկել մուտքերը", en: "Try the inputs", ru: "Проверить входы" };
  const signalCopy = {
    hy: { low: "0՝ ազդանշան չկա", high: "1՝ ազդանշան կա", unknown: "?՝ անորոշ ազդանշան" },
    en: { low: "0: low", high: "1: high", unknown: "?: unresolved signal" },
    ru: { low: "0: низкий сигнал", high: "1: высокий сигнал", unknown: "?: неизвестный сигнал" },
  };
  const keyboardCopy = {
    hy: {
      gate: "Տարր",
      wire: "Լար",
      hint: "Ստեղնաշարով Tab-ով ընտրիր տարրը, լարը կամ միացման կետը։ Enter կամ բացատ՝ ընտրել կամ միացնել։ Սլաքներով տեղափոխիր ընտրված տարրը (Shift՝ ավելի փոքր քայլ)։ Delete՝ ջնջել, Escape՝ չեղարկել ընտրությունը։",
    },
    en: {
      gate: "Gate",
      wire: "Wire",
      hint: "Use Tab to focus a gate, wire or port. Enter or Space selects or connects. Move a focused gate with arrow keys (Shift for a smaller step). Delete removes it; Escape cancels selection.",
    },
    ru: {
      gate: "Элемент",
      wire: "Провод",
      hint: "Клавишей Tab выберите элемент, провод или контакт. Enter или пробел — выбор или соединение. Стрелки перемещают элемент (Shift — меньший шаг). Delete удаляет, Escape отменяет выбор.",
    },
  };
  const editCopy = {
    hy: {
      title: "Խմբագրել սխեման",
      hint: "Սեղմիր տարրի կամ լարի վրա՝ ընտրելու համար։ Միացված մուտքի կետը սեղմելով նույնպես կընտրվի լարը։",
      gate: "Ջնջել տարրը",
      wire: "Անջատել լարը",
      none: "Տարր կամ լար ընտրված չէ",
      chosenGate: "Ընտրված տարր",
      chosenWire: "Ընտրված լար",
      removedGate: "Տարրը և դրա լարերը հեռացված են։",
      removedWire: "Լարն անջատված է։",
      restored: "Վերջին գործողությունը հետ է վերադարձվել։",
    },
    en: {
      title: "Edit the circuit",
      hint: "Click or tap a gate or wire to select it. You can also select a wire by tapping its connected input port.",
      gate: "Delete gate",
      wire: "Disconnect wire",
      none: "No gate or wire selected",
      chosenGate: "Selected gate",
      chosenWire: "Selected wire",
      removedGate: "Gate and its wires removed.",
      removedWire: "Wire disconnected.",
      restored: "Last action undone.",
    },
    ru: {
      title: "Редактировать схему",
      hint: "Нажмите на элемент или провод, чтобы выбрать его. Провод также можно выбрать нажатием на подключённый вход.",
      gate: "Удалить элемент",
      wire: "Отсоединить провод",
      none: "Элемент или провод не выбран",
      chosenGate: "Выбран элемент",
      chosenWire: "Выбран провод",
      removedGate: "Элемент и его провода удалены.",
      removedWire: "Провод отсоединён.",
      restored: "Последнее действие отменено.",
    },
  };
  const noteCopy = {
    hy: [
      "Տեքստային նշումներ",
      "Այստեղ գրիր մտքերդ, թվերը կամ փորձարկման արդյունքները։",
      "Նշումները մնում են այս ներդիրում մինչև էջի թարմացումը։ Սերվեր չեն ուղարկվում։",
      "Մաքրել նշումները",
    ],
    en: [
      "Text notes",
      "Write ideas, numbers, or test results here.",
      "Notes stay in this tab until you reload the page. They are not sent to a server.",
      "Clear notes",
    ],
    ru: [
      "Текстовые заметки",
      "Записывай мысли, числа или результаты проверки.",
      "Заметки остаются в этой вкладке до перезагрузки страницы и не отправляются на сервер.",
      "Очистить заметки",
    ],
  };
  const el = (tag, t, cls) => {
    const e = document.createElement(tag);
    if (t !== undefined) e.textContent = t;
    if (cls) e.className = cls;
    return e;
  };
  const ns = "http://www.w3.org/2000/svg";
  function sv(tag, attrs = {}, t) {
    const e = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (t !== undefined) e.textContent = t;
    return e;
  }
  const btn = (t, fn) => {
    const b = el("button", t);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  };
  const W = 620,
    H = 470;
  let sketchObserver = null,
    sketchResize = null;
  const inputPos = { a: { x: 40, y: 100 }, b: { x: 40, y: 235 }, c: { x: 40, y: 370 } };
  const outPos = { x: 580, y: 235 };
  let difficulty = 2,
    chosenDifficulty = difficulty,
    ast = generate(2),
    nodes = [],
    wires = [],
    strokes = [],
    history = [],
    nextId = 1,
    selection = null,
    source = null,
    feedback = "",
    showHint = false,
    showSolution = false;
  let inputs = { a: 0, b: 0, c: 0 },
    scratchNotes = "";
  const clone = (x) => JSON.parse(JSON.stringify(x));
  function snapshot() {
    history.push(clone({ nodes, wires, nextId }));
    if (history.length > 80) history.shift();
  }
  function point(surface, e) {
    const p = surface.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    return p.matrixTransform(surface.getScreenCTM().inverse());
  }
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  function shape(parent, type, x, y, scale = 1) {
    const g = sv("g", {
      transform: "translate(" + x + " " + y + ") scale(" + scale + ")",
      class: "cp-gate",
    });
    const or = ["OR", "NOR", "XOR", "XNOR"].includes(type);
    const d =
      type === "NOT"
        ? "M0 -25 L50 0 L0 25 Z"
        : or
          ? "M0 -25 Q37 -25 58 0 Q37 25 0 25 Q14 0 0 -25 Z"
          : "M0 -25 H31 A25 25 0 0 1 31 25 H0 Z";
    g.append(sv("path", { d }));
    if (type === "XOR" || type === "XNOR")
      g.append(sv("path", { d: "M-8 -25 Q6 0 -8 25", class: "cp-xor" }));
    if (["NOT", "NAND", "NOR", "XNOR"].includes(type))
      g.append(sv("circle", { cx: type === "NOT" ? 56 : 63, cy: 0, r: 5 }));
    parent.append(g);
  }
  function coords(id, port, out) {
    if (vars.includes(id)) return inputPos[id];
    if (id === "Y") return outPos;
    const n = nodes.find((n) => n.id === id);
    if (!n) return { x: 0, y: 0 };
    return out
      ? { x: n.x + 73, y: n.y }
      : { x: n.x - 12, y: n.y + (n.type === "NOT" ? 0 : port === 0 ? -15 : 15) };
  }
  function createScratchpad(t, locale) {
    const scratch = el("div", undefined, "cp-work cp-draft"),
      sketch = sv("svg", {
        viewBox: "0 0 " + SKETCH_W + " " + SKETCH_H,
        class: "cp-scratch",
        "aria-label": t.scratch,
      });
    let view = { w: SKETCH_W, h: SKETCH_H };
    function fitSketch() {
      const width = sketch.clientWidth,
        height = sketch.clientHeight;
      if (!width || !height) return;
      view = sketchView(width, height, strokes);
      sketch.setAttribute("viewBox", `0 0 ${view.w} ${view.h}`);
    }
    let stroke = null;
    let activeLine = null;
    let frame = 0;
    const points = (path) => path.map(({ x, y }) => x + "," + y).join(" ");
    function renderSketch() {
      sketch.replaceChildren(
        ...strokes.map((path) => sv("polyline", { points: points(path), class: "cp-stroke" }))
      );
    }
    function flushStroke() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      if (activeLine && stroke) activeLine.setAttribute("points", points(stroke));
    }
    sketch.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || stroke || strokes.length >= 250) return;
      e.preventDefault();
      const raw = point(sketch, e);
      const p = { x: clamp(raw.x, 0, view.w), y: clamp(raw.y, 0, view.h) };
      stroke = [p, { x: clamp(p.x + 0.01, 0, view.w), y: clamp(p.y + 0.01, 0, view.h) }];
      strokes.push(stroke);
      activeLine = sv("polyline", { points: points(stroke), class: "cp-stroke" });
      sketch.append(activeLine);
      sketch.setPointerCapture(e.pointerId);
    });
    sketch.addEventListener("pointermove", (e) => {
      if (!stroke || !sketch.hasPointerCapture(e.pointerId) || stroke.length >= 2000) return;
      const p = point(sketch, e);
      stroke.push({ x: clamp(p.x, 0, view.w), y: clamp(p.y, 0, view.h) });
      if (!frame) frame = requestAnimationFrame(flushStroke);
    });
    function finishStroke(e) {
      if (!sketch.hasPointerCapture(e.pointerId)) return;
      flushStroke();
      stroke = activeLine = null;
    }
    sketch.addEventListener("pointerup", finishStroke);
    sketch.addEventListener("pointercancel", finishStroke);
    sketch.addEventListener("lostpointercapture", () => {
      flushStroke();
      stroke = activeLine = null;
    });
    const sketchMenu = el("div", undefined, "cp-actions");
    sketchMenu.append(
      btn(t.scratchUndo, () => {
        strokes.pop();
        renderSketch();
      }),
      btn(t.clearSketch, () => {
        strokes = [];
        renderSketch();
        fitSketch();
      })
    );
    const [notesLabel, notesPlaceholder, notesPrivacy, notesClear] =
      noteCopy[locale] || noteCopy.hy;
    const notesArea = el("div", undefined, "cp-notes"),
      label = el("label", notesLabel),
      textarea = el("textarea");
    const privacy = el("p", notesPrivacy, "cp-muted"),
      noteActions = el("div", undefined, "cp-actions");
    textarea.id = "cp-scratch-notes";
    textarea.rows = 6;
    textarea.maxLength = 4000;
    textarea.dir = "auto";
    textarea.placeholder = notesPlaceholder;
    textarea.value = scratchNotes;
    textarea.autocomplete = "off";
    privacy.id = "cp-scratch-notes-privacy";
    textarea.setAttribute("aria-describedby", privacy.id);
    label.htmlFor = textarea.id;
    const clearNotes = btn(notesClear, () => {
      scratchNotes = "";
      textarea.value = "";
      clearNotes.disabled = true;
      textarea.focus();
    });
    clearNotes.disabled = !scratchNotes;
    textarea.addEventListener("input", () => {
      scratchNotes = textarea.value;
      clearNotes.disabled = !scratchNotes;
    });
    noteActions.append(clearNotes);
    notesArea.append(label, textarea, privacy, noteActions);
    scratch.append(el("h3", t.scratch), el("p", t.scratchHint), sketch, sketchMenu, notesArea);
    function connect() {
      renderSketch();
      fitSketch();
      if (typeof ResizeObserver !== "undefined") {
        sketchObserver = new ResizeObserver(fitSketch);
        sketchObserver.observe(sketch);
      } else {
        sketchResize = fitSketch;
        window.addEventListener("resize", sketchResize, { passive: true });
      }
    }
    return { element: scratch, connect };
  }
  function createTaskPanel(t, remount) {
    const task = el("div", undefined, "cp-task"),
      expression = el("code", format(ast), "cp-expression"),
      menu = el("div", undefined, "cp-actions"),
      diffLabel = el("label", t.level + " "),
      select = el("select");
    t.levels.forEach((l, i) => {
      const opt = el("option", l);
      opt.value = String(i + 1);
      select.append(opt);
    });
    select.value = String(chosenDifficulty);
    select.addEventListener("change", () => {
      chosenDifficulty = Number(select.value);
    });
    function newTask() {
      difficulty = chosenDifficulty = Number(select.value);
      let next = generate(difficulty);
      for (let i = 0; i < 8 && format(next) === format(ast); i++) next = generate(difficulty);
      ast = next;
      nodes = [];
      wires = [];
      history = [];
      inputs = { a: 0, b: 0, c: 0 };
      source = selection = null;
      feedback = "";
      showHint = showSolution = false;
      remount();
    }
    diffLabel.append(select);
    menu.append(diffLabel, btn(t.next, newTask));
    task.append(menu, expression, el("p", t.refresh, "cp-muted"));
    return task;
  }
  function populatePalette(palette, board, addGate) {
    for (const type of types) {
      const item = el("button", undefined, "cp-palette-item");
      item.type = "button";
      item.setAttribute("aria-label", type);
      const icon = sv("svg", { viewBox: "0 0 94 70", "aria-hidden": "true" });
      shape(icon, type, 15, 35, 0.95);
      item.append(icon, el("span", type));
      palette.append(item);
      let down = null;
      let lastPointerRelease = -Infinity;
      item.addEventListener("pointerdown", (e) => {
        if (down || e.button !== 0) return;
        e.preventDefault();
        down = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
        item.setPointerCapture(e.pointerId);
        item.classList.add("cp-dragging");
      });
      item.addEventListener("pointerup", (e) => {
        if (!down || down.pointerId !== e.pointerId) return;
        lastPointerRelease = e.timeStamp;
        const rect = board.getBoundingClientRect();
        const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8;
        const inside =
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom;
        down = null;
        item.classList.remove("cp-dragging");
        if (!moved || inside) addGate(type, inside ? point(board, e) : null);
      });
      item.addEventListener("pointercancel", (e) => {
        if (down?.pointerId !== e.pointerId) return;
        down = null;
        lastPointerRelease = e.timeStamp;
        item.classList.remove("cp-dragging");
      });
      item.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") lastPointerRelease = -Infinity;
      });
      item.addEventListener("click", (e) => {
        // Some touch browsers synthesize a click with detail === 0.
        // The pointerup handler already added the gate in that case.
        if (e.detail === 0 && !e.pointerType && e.timeStamp - lastPointerRelease > 500) {
          addGate(type, null);
        }
      });
    }
  }
  function createBoardRenderer(board, t, k, signalLabels, updateEditActions) {
    function port(parent, x, y, id, num, direction) {
      const active = direction === "out" && source === id;
      const group = sv("g", {
        class: "cp-port" + (active ? " cp-active" : ""),
        "data-port": direction,
        "data-id": id,
        "data-num": num,
        tabindex: 0,
        role: "button",
        "aria-label": id + " " + (direction === "out" ? t.output : t.input) + " " + (num + 1),
      });
      if (direction === "out") group.setAttribute("aria-pressed", String(active));
      group.append(
        sv("circle", { cx: x, cy: y, r: 15, class: "cp-port-hit" }),
        sv("circle", { cx: x, cy: y, r: 5.5, class: "cp-port-dot" })
      );
      parent.append(group);
    }
    function wirePath(wire) {
      const a = coords(wire.from, 0, true),
        b = coords(wire.to, wire.port, false);
      const mid = (a.x + b.x) / 2;
      return "M" + a.x + " " + a.y + " H" + mid + " V" + b.y + " H" + b.x;
    }
    function paintSignals() {
      const levels = signalLevels(nodes, wires, inputs);
      board.querySelectorAll("[data-wire]").forEach((group, i) => {
        const state = levels[i] === 1 ? "high" : levels[i] === 0 ? "low" : "unknown";
        group.classList.toggle("cp-wire-high", state === "high");
        group.classList.toggle("cp-wire-unknown", state === "unknown");
        group.dataset.signal = state;
        group.setAttribute("aria-label", group.dataset.wireLabel + " · " + signalLabels[state]);
        const existing = group.querySelector(".cp-wire-wave");
        if (state !== "high") {
          existing?.remove();
          return;
        }
        if (!existing) {
          const wave = sv("path", {
            d: group.querySelector(".cp-wire-line").getAttribute("d"),
            pathLength: 100,
            class: "cp-wire-wave course-signal-loop",
            "aria-hidden": "true",
          });
          group.append(wave);
        }
      });
      window.courseWatchSignal?.(board);
    }
    function gateOutputEndpoint(type) {
      if (["NAND", "NOR", "XNOR"].includes(type)) return 68;
      if (type === "NOT") return 61;
      return ["OR", "XOR"].includes(type) ? 58 : 56;
    }
    // Retain every existing board element during selection/movement. Only
    // structural edits (add/delete/connect/undo/reset) rebuild the SVG.
    function paintSelection(focus = null) {
      board.querySelectorAll("[data-node]").forEach((group) => {
        const chosen = selection?.kind === "node" && selection.id === group.dataset.node;
        group.classList.toggle("cp-selected", chosen);
        group.querySelector("[data-node-control]").setAttribute("aria-pressed", String(chosen));
      });
      board.querySelectorAll("[data-wire]").forEach((group) => {
        const chosen = selection?.kind === "wire" && selection.id === Number(group.dataset.wire);
        group.classList.toggle("cp-selected", chosen);
        group.setAttribute("aria-pressed", String(chosen));
      });
      board.querySelectorAll('[data-port="out"]').forEach((group) => {
        const chosen = source === group.dataset.id;
        group.classList.toggle("cp-active", chosen);
        group.setAttribute("aria-pressed", String(chosen));
      });
      updateEditActions();
      if (focus) restoreBoardFocus(board, focus);
    }
    function updateGateGeometry(n) {
      const group = board.querySelector('[data-node="' + n.id + '"]');
      if (!group) return;
      const hit = group.querySelector("[data-node-control]");
      hit.setAttribute("x", n.x - 13);
      hit.setAttribute("y", n.y - 46);
      const label = group.querySelector(".cp-board-label");
      label.setAttribute("x", n.x + 23);
      label.setAttribute("y", n.y - 31);
      group
        .querySelector(".cp-gate")
        .setAttribute("transform", "translate(" + n.x + " " + n.y + ") scale(1)");
      for (const portGroup of group.querySelectorAll("[data-port]")) {
        const direction = portGroup.dataset.port;
        const index = Number(portGroup.dataset.num);
        const p = coords(n.id, index, direction === "out");
        for (const circle of portGroup.querySelectorAll("circle")) {
          circle.setAttribute("cx", p.x);
          circle.setAttribute("cy", p.y);
        }
        const pin = group.querySelector(
          '[data-pin="' + (direction === "out" ? "out" : "in" + index) + '"]'
        );
        pin.setAttribute(
          "d",
          direction === "out"
            ? "M" + (n.x + gateOutputEndpoint(n.type)) + " " + n.y + " H" + p.x
            : "M" + p.x + " " + p.y + " H" + (n.x + 3)
        );
      }
      wires.forEach((wire, i) => {
        if (wire.from !== n.id && wire.to !== n.id) return;
        const d = wirePath(wire);
        board
          .querySelectorAll('[data-wire="' + i + '"] path')
          .forEach((path) => path.setAttribute("d", d));
      });
    }
    function paintBoard(
      focus = board.contains(document.activeElement) ? boardFocusKey(document.activeElement) : null
    ) {
      board.replaceChildren();
      const defs = sv("defs"),
        pattern = sv("pattern", {
          id: "cp-grid",
          width: 20,
          height: 20,
          patternUnits: "userSpaceOnUse",
        });
      pattern.append(sv("circle", { cx: 1, cy: 1, r: 1, class: "cp-grid-dot" }));
      defs.append(pattern);
      board.append(defs, sv("rect", { x: 0, y: 0, width: W, height: H, fill: "url(#cp-grid)" }));
      wires.forEach((w, i) => {
        const d = wirePath(w);
        const label = k.wire + " " + w.from + " — " + w.to + " " + (w.port + 1);
        const chosen = selection?.kind === "wire" && selection.id === i;
        const group = sv("g", {
          "data-wire": i,
          class: "cp-wire" + (chosen ? " cp-selected" : ""),
          tabindex: 0,
          role: "button",
          "aria-pressed": String(chosen),
          "aria-label": label,
          "data-wire-label": label,
        });
        group.append(
          sv("path", { d, class: "cp-wire-hit" }),
          sv("path", { d, class: "cp-wire-line" })
        );
        board.append(group);
      });
      for (const name of vars) {
        const { x, y } = inputPos[name];
        board.append(
          sv("rect", { x: 6, y: y - 22, width: 34, height: 44, rx: 6, class: "cp-terminal" }),
          sv("text", { x: 14, y: y + 5, class: "cp-board-label" }, name)
        );
        port(board, x, y, name, 0, "out");
      }
      board.append(
        sv("rect", {
          x: 580,
          y: outPos.y - 22,
          width: 34,
          height: 44,
          rx: 6,
          class: "cp-terminal",
        }),
        sv("text", { x: 588, y: outPos.y + 5, class: "cp-board-label" }, "Y")
      );
      port(board, outPos.x, outPos.y, "Y", 0, "in");
      for (const n of nodes) {
        const group = sv("g", {
          "data-node": n.id,
          class:
            "cp-node" + (selection?.kind === "node" && selection.id === n.id ? " cp-selected" : ""),
        });
        group.append(
          sv("rect", {
            x: n.x - 13,
            y: n.y - 46,
            width: 90,
            height: 87,
            rx: 6,
            class: "cp-node-hit",
            "data-node-control": n.id,
            tabindex: 0,
            role: "button",
            "aria-pressed": String(selection?.kind === "node" && selection.id === n.id),
            "aria-label": k.gate + " " + n.id + " " + n.type,
          }),
          sv(
            "text",
            { x: n.x + 23, y: n.y - 31, "text-anchor": "middle", class: "cp-board-label" },
            n.type
          )
        );
        shape(group, n.type, n.x, n.y);
        const ins = n.type === "NOT" ? [0] : [0, 1];
        ins.forEach((i) => {
          const p = coords(n.id, i, false);
          group.append(
            sv("path", {
              d: "M" + p.x + " " + p.y + " H" + (n.x + 3),
              class: "cp-pin",
              "data-pin": "in" + i,
            })
          );
          port(group, p.x, p.y, n.id, i, "in");
        });
        const q = coords(n.id, 0, true);
        const endpoint = gateOutputEndpoint(n.type);
        group.append(
          sv("path", {
            d: "M" + (n.x + endpoint) + " " + n.y + " H" + q.x,
            class: "cp-pin",
            "data-pin": "out",
          })
        );
        port(group, q.x, q.y, n.id, 0, "out");
        board.append(group);
      }
      paintSignals();
      updateEditActions();
      restoreBoardFocus(board, focus);
    }
    return { paintBoard, paintSelection, paintSignals, updateGateGeometry };
  }
  function createCircuitEditor(t, k, edit) {
    const work = el("div", undefined, "cp-work"),
      palette = el("div", undefined, "cp-palette"),
      board = sv("svg", {
        viewBox: "0 0 " + W + " " + H,
        class: "cp-board",
        "aria-label": t.board,
        tabindex: "-1",
        "aria-describedby": "cp-keyboard-help",
      }),
      status = el("output", feedback, "cp-status");
    status.setAttribute("aria-live", "polite");
    const signalControls = el("fieldset", undefined, "cp-signals"),
      inputButtons = new Map();
    signalControls.append(el("legend", signalTitle[window.courseLocale] || signalTitle.hy));
    const switchRow = el("div", undefined, "cp-signal-buttons");
    signalControls.append(switchRow);
    const signalLabels = signalCopy[window.courseLocale] || signalCopy.hy;
    const { paintBoard, paintSelection, paintSignals, updateGateGeometry } = createBoardRenderer(
      board,
      t,
      k,
      signalLabels,
      updateEditActions
    );
    const signalLegend = el("div", undefined, "cp-signal-legend");
    ["low", "high", "unknown"].forEach((state) => {
      const marker = el("span", undefined, "cp-signal-key cp-signal-key-" + state);
      marker.append(el("i"), el("span", signalLabels[state]));
      signalLegend.append(marker);
    });
    signalControls.append(signalLegend);
    for (const name of vars) {
      const button = btn(name, () => {
        inputs[name] ^= 1;
        paintInputButtons();
        paintSignals();
      });
      button.setAttribute("aria-label", t.input + " " + name);
      inputButtons.set(name, button);
      switchRow.append(button);
    }
    function paintInputButtons() {
      for (const [name, button] of inputButtons) {
        button.textContent = name + " = " + inputs[name];
        button.setAttribute("aria-pressed", String(inputs[name] === 1));
      }
    }
    paintInputButtons();
    const setFeedback = (message, kind = null) => {
      feedback = message;
      status.textContent = message;
      status.classList.toggle("cp-good", kind === "good");
      status.classList.toggle("cp-bad", kind === "bad");
    };
    function addGate(type, pos) {
      if (nodes.length >= 20) {
        setFeedback(t.limit);
        return;
      }
      const position = findGatePosition(nodes, pos ? { x: pos.x - 29, y: pos.y } : null);
      if (!position) {
        setFeedback(t.noSpace);
        return;
      }
      snapshot();
      const n = { id: "g" + nextId++, type, ...position };
      nodes.push(n);
      selection = { kind: "node", id: n.id };
      source = null;
      setFeedback("");
      paintBoard({ kind: "node", id: n.id });
    }
    populatePalette(palette, board, addGate);
    function actPort(target) {
      const { id, port: direction, num } = target.dataset;
      const p = Number(num),
        focus = boardFocusKey(target);
      if (direction === "out") {
        source = source === id ? null : id;
        selection = null;
        setFeedback(source ? t.selected + ": " + source : "");
        paintSelection(focus);
      } else if (source === null) {
        const wire = connectedWireIndex(wires, id, p);
        if (wire >= 0) {
          selection = { kind: "wire", id: wire };
          setFeedback("");
          paintSelection(selection);
        } else {
          selection = null;
          setFeedback(t.sourceFirst);
          paintSelection(focus);
        }
      } else if (id !== source) {
        snapshot();
        wires = wires.filter((w) => w.to !== id || w.port !== p);
        wires.push({ from: source, to: id, port: p });
        source = null;
        selection = null;
        setFeedback(t.connected);
        paintBoard(focus);
      }
    }
    let drag = null,
      boardFrame = 0;
    function flushGateMove(id) {
      if (boardFrame) cancelAnimationFrame(boardFrame);
      boardFrame = 0;
      const node = nodes.find((n) => n.id === id);
      if (board.isConnected && node) updateGateGeometry(node);
    }
    function queueBoardMove(id) {
      if (!boardFrame) boardFrame = requestAnimationFrame(() => flushGateMove(id));
    }
    board.addEventListener("pointerdown", (e) => {
      // Context-menu/secondary pointers must never edit or reconnect circuits.
      if (e.button !== 0 || drag) return;
      const target = e.target.closest("[data-port]");
      if (target) {
        e.preventDefault();
        actPort(target);
        return;
      }
      const gate = e.target.closest("[data-node]"),
        wire = e.target.closest("[data-wire]");
      if (gate) {
        e.preventDefault();
        const n = nodes.find((n) => n.id === gate.dataset.node),
          p = point(board, e);
        selection = { kind: "node", id: n.id };
        source = null;
        setFeedback("");
        drag = {
          id: n.id,
          pointerId: e.pointerId,
          offsetX: p.x - n.x,
          offsetY: p.y - n.y,
          started: false,
        };
        board.setPointerCapture(e.pointerId);
        paintSelection(selection);
      } else if (wire) {
        e.preventDefault();
        selection = { kind: "wire", id: Number(wire.dataset.wire) };
        source = null;
        setFeedback("");
        paintSelection(selection);
      } else {
        selection = null;
        source = null;
        setFeedback("");
        paintSelection();
        board.focus({ preventScroll: true });
      }
    });
    board.addEventListener("pointermove", (e) => {
      if (!drag || drag.pointerId !== e.pointerId || !board.isConnected) return;
      const n = nodes.find((n) => n.id === drag.id);
      if (!n) return;
      const p = point(board, e);
      const position = {
        x: clamp(p.x - drag.offsetX, 80, 475),
        y: clamp(p.y - drag.offsetY, 46, 425),
      };
      if (!canPlaceGate(position, nodes, n.id)) return;
      if (!drag.started && Math.hypot(n.x - position.x, n.y - position.y) > 3) {
        snapshot();
        drag.started = true;
      }
      if (drag.started && (position.x !== n.x || position.y !== n.y)) {
        Object.assign(n, position);
        queueBoardMove(n.id);
      }
    });
    function endDrag(e) {
      if (drag?.pointerId !== e.pointerId) return;
      if (drag.started) flushGateMove(drag.id);
      drag = null;
      updateEditActions();
    }
    for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
      board.addEventListener(event, endDrag);
    function deleteSelected() {
      const result = removeCircuitSelection(nodes, wires, selection);
      if (!result.removed) {
        setFeedback(t.noSelection);
        return;
      }
      snapshot();
      ({ nodes, wires } = result);
      selection = source = null;
      setFeedback(result.removed === "node" ? edit.removedGate : edit.removedWire);
      paintBoard(null);
    }
    board.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || drag) return;
      const focus = boardFocusKey(e.target);
      if (e.key === "Escape") {
        e.preventDefault();
        selection = source = null;
        setFeedback("");
        paintSelection(focus);
        return;
      }
      if (!focus) {
        if ((e.key === "Delete" || e.key === "Backspace") && selection) {
          e.preventDefault();
          deleteSelected();
        }
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (focus.kind === "port") {
          actPort(e.target.closest("[data-port]"));
          return;
        }
        selection = { kind: focus.kind, id: focus.kind === "wire" ? Number(focus.id) : focus.id };
        source = null;
        setFeedback("");
        paintSelection(focus);
        return;
      }
      if (focus.kind === "port") return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        selection = { kind: focus.kind, id: focus.kind === "wire" ? Number(focus.id) : focus.id };
        deleteSelected();
        board.focus({ preventScroll: true });
        return;
      }
      if (focus.kind === "node") {
        const n = nodes.find((n) => n.id === focus.id),
          pos = n && keyboardPosition(n, e.key, e.shiftKey);
        if (pos) {
          e.preventDefault();
          selection = { kind: "node", id: n.id };
          source = null;
          pos.y = Math.max(46, pos.y);
          if ((pos.x !== n.x || pos.y !== n.y) && canPlaceGate(pos, nodes, n.id)) {
            snapshot();
            Object.assign(n, pos);
            updateGateGeometry(n);
          }
          setFeedback("");
          paintSelection(focus);
        }
      }
    });
    const editTools = el("div", undefined, "cp-edit-tools"),
      actions = el("div", undefined, "cp-actions");
    const selectedLabel = el("output", edit.none, "cp-edit-selection");
    selectedLabel.setAttribute("aria-live", "polite");
    const deleteGate = btn(edit.gate, () => {
      if (selectedItem(nodes, wires, selection)?.kind === "node") deleteSelected();
    });
    const disconnectWire = btn(edit.wire, () => {
      if (selectedItem(nodes, wires, selection)?.kind === "wire") deleteSelected();
    });
    deleteGate.className = disconnectWire.className = "cp-edit-danger";
    const undo = btn(t.boardUndo, () => {
      const prev = history.pop();
      if (prev) {
        ({ nodes, wires, nextId } = prev);
        selection = source = null;
        setFeedback(edit.restored);
        paintBoard();
      }
    });
    const reset = btn(t.reset, () => {
      if (!nodes.length && !wires.length) return;
      snapshot();
      nodes = [];
      wires = [];
      selection = source = null;
      setFeedback("");
      paintBoard();
    });
    function updateEditActions() {
      const item = selectedItem(nodes, wires, selection);
      deleteGate.disabled = item?.kind !== "node";
      disconnectWire.disabled = item?.kind !== "wire";
      undo.disabled = !history.length;
      reset.disabled = !nodes.length && !wires.length;
      if (item?.kind === "node") {
        const n = nodes.find((n) => n.id === item.id);
        selectedLabel.textContent = edit.chosenGate + ": " + n.type + " (" + n.id + ")";
      } else if (item?.kind === "wire") {
        const w = wires[item.id];
        selectedLabel.textContent =
          edit.chosenWire + ": " + w.from + " → " + w.to + " [" + (w.port + 1) + "]";
      } else selectedLabel.textContent = edit.none;
    }
    actions.append(deleteGate, disconnectWire, undo, reset);
    editTools.append(
      el("strong", edit.title),
      el("p", edit.hint, "cp-muted"),
      selectedLabel,
      actions
    );
    const checkButton = btn(t.check, () => {
      const r = check(ast, nodes, wires);
      setFeedback(
        r.ok
          ? t.success
          : r.kind === "wrong"
            ? t.wrong +
              ": a=" +
              r.v.a +
              ", b=" +
              r.v.b +
              ", c=" +
              r.v.c +
              " · Y=" +
              r.actual +
              " → " +
              r.expected
            : r.kind === "cycle"
              ? t.cycle
              : t.openWire,
        r.ok ? "good" : "bad"
      );
    });
    checkButton.className = "cp-check";
    const hintBox = el("p", t.hintText, "cp-feedback");
    hintBox.hidden = !showHint;
    const solution = el("div", undefined, "cp-feedback");
    solution.hidden = !showSolution;
    const solveSteps = [];
    function walk(a) {
      if (typeof a === "string") return a;
      const args = a.args.map(walk);
      const name = "T" + (solveSteps.length + 1);
      solveSteps.push(name + " = " + a.type + "(" + args.join(", ") + ")");
      return name;
    }
    const final = walk(ast);
    solution.append(el("strong", t.steps));
    for (const step of solveSteps) solution.append(el("p", step));
    solution.append(el("p", "Y = " + final));
    const feedbackMenu = el("div", undefined, "cp-actions");
    feedbackMenu.append(
      checkButton,
      btn(t.hint, () => {
        showHint = !showHint;
        hintBox.hidden = !showHint;
      }),
      btn(t.solution, () => {
        showSolution = !showSolution;
        solution.hidden = !showSolution;
      })
    );
    const keyboardHelp = el("p", k.hint, "cp-muted");
    keyboardHelp.id = "cp-keyboard-help";
    work.append(
      el("h3", t.board),
      el("p", t.boardHint),
      keyboardHelp,
      palette,
      signalControls,
      editTools,
      board,
      el("p", t.note, "cp-muted"),
      feedbackMenu,
      status,
      hintBox,
      solution
    );
    return { element: work, connect: paintBoard };
  }
  function mount() {
    const host = document.getElementById("circuit-practice");
    if (!host) return;
    const t = words[window.courseLocale] || words.hy,
      k = keyboardCopy[window.courseLocale] || keyboardCopy.hy,
      edit = editCopy[window.courseLocale] || editCopy.hy;
    sketchObserver?.disconnect();
    sketchObserver = null;
    if (sketchResize) window.removeEventListener("resize", sketchResize);
    sketchResize = null;
    host.replaceChildren();
    const header = el("div", undefined, "cp-header"),
      heading = el("h1", t.title);
    heading.id = "circuit-practice-title";
    heading.tabIndex = -1;
    const back = el("a", t.close);
    back.href = "#circuit-practice-card";
    back.className = "cta cp-toggle";
    header.append(heading, back);
    host.append(header, el("p", t.intro));
    host.append(createTaskPanel(t, mount));
    const workspaces = el("div", undefined, "cp-workspaces");
    host.append(workspaces);
    const scratchpad = createScratchpad(t, window.courseLocale);
    const editor = createCircuitEditor(t, k, edit);
    workspaces.append(editor.element, scratchpad.element);
    editor.connect();
    scratchpad.connect();
  }
  let mountedLocale = null;
  window.openCourseCircuit = ({ focus = false } = {}) => {
    if (mountedLocale !== window.courseLocale) {
      // Feedback text belongs to the previous locale; retain the circuit,
      // notes, input bits and undo history while refreshing the UI.
      feedback = source ? (words[window.courseLocale] || words.hy).selected + ": " + source : "";
      mountedLocale = window.courseLocale;
      mount();
    }
    if (focus) document.getElementById("circuit-practice-title")?.focus();
  };
})();
