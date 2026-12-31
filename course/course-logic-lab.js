(() => {
  "use strict";

  const { evaluateGate } =
    typeof module !== "undefined" && module.exports
      ? require("./logic-gates.js")
      : window.LogicLabGates;
  const forGate =
    (name) =>
    (...bits) =>
      evaluateGate(name, ...bits);

  const gates = {
    AND: { evaluate: forGate("AND"), formula: "A · B", logical: "A && B", bitwise: "A & B" },
    OR: { evaluate: forGate("OR"), formula: "A + B", logical: "A || B", bitwise: "A | B" },
    NOT: { evaluate: forGate("NOT"), formula: "¬A", logical: "!A", bitwise: "~A" },
    XOR: { evaluate: forGate("XOR"), formula: "A ⊕ B", logical: "(!A != !B)", bitwise: "A ^ B" },
    NAND: {
      evaluate: forGate("NAND"),
      formula: "¬(A · B)",
      logical: "!(A && B)",
      bitwise: "~(A & B)",
    },
    NOR: {
      evaluate: forGate("NOR"),
      formula: "¬(A + B)",
      logical: "!(A || B)",
      bitwise: "~(A | B)",
    },
    XNOR: {
      evaluate: forGate("XNOR"),
      formula: "¬(A ⊕ B)",
      logical: "(!A == !B)",
      bitwise: "~(A ^ B)",
    },
  };
  const half = (a, b) => ({ sum: evaluateGate("XOR", a, b), carry: evaluateGate("AND", a, b) });
  const full = (a, b, c) => {
    const first = half(a, b),
      second = half(first.sum, c);
    return {
      sum: second.sum,
      carry: evaluateGate("OR", first.carry, second.carry),
      intermediate: first.sum,
      carry1: first.carry,
      carry2: second.carry,
    };
  };
  const copy = {
    hy: {
      title: "Փորձիր տրամաբանական տարրերը",
      intro:
        "Ընտրիր տարրը, սեղմիր A-ն կամ B-ն։ Փոփոխվող լարերը և ընդգծված աղյուսակի տողը ցույց են տալիս արդյունքը։",
      type: "Տարրի տեսակ",
      input: "Մուտք",
      output: "Ելք",
      reset: "Զրոյացնել",
      table: "Ճշմարտության աղյուսակ",
      formula: "Բուլյան արտահայտություն",
      logical: "C · տրամաբանական",
      bitwise: "C · բիթային",
      note: "~ օպերատորը շրջում է ամբողջ թվի բոլոր բիթերը, ոչ միայն մեկ բիթը։ !-ը տալիս է 0 կամ 1։ XOR-ի համար C-ում առանձին տրամաբանական օպերատոր չկա։",
      half: "Փորձիր Half Adder-ի սխեման",
      full: "Փորձիր Full Adder-ի սխեման",
      adderIntro: "Փոխիր մուտքային բիթերը և հետևիր յուրաքանչյուր տարրի ելքին։",
      active: "1՝ ազդանշան կա",
      inactive: "0՝ ազդանշան չկա",
      sum: "Sum (գումարի բիթ)",
      carry: "Carry (փոխանցում)",
      descs: {
        AND: "Ելքը 1 է միայն երբ երկու մուտքն էլ 1 են։",
        OR: "Ելքը 1 է, երբ առնվազն մեկ մուտքը 1 է։",
        NOT: "Շրջում է մուտքի արժեքը։",
        XOR: "Ելքը 1 է, երբ մուտքերը տարբեր են։",
        NAND: "AND-ի շրջված ելքը։",
        NOR: "OR-ի շրջված ելքը։",
        XNOR: "Ելքը 1 է, երբ մուտքերը հավասար են։",
      },
    },
    en: {
      title: "Explore logic gates",
      intro:
        "Choose a gate and toggle A or B. The wires and highlighted truth-table row update instantly.",
      type: "Gate type",
      input: "Input",
      output: "Output",
      reset: "Reset",
      table: "Truth table",
      formula: "Boolean expression",
      logical: "C · logical",
      bitwise: "C · bitwise",
      note: "~ inverts every bit of an integer, not just one bit. ! returns 0 or 1. C has no dedicated logical XOR operator.",
      half: "Try the half-adder circuit",
      full: "Try the full-adder circuit",
      adderIntro: "Toggle the input bits and trace the output of each gate.",
      active: "1: active wire",
      inactive: "0: inactive wire",
      sum: "Sum (low bit)",
      carry: "Carry (high bit)",
      descs: {
        AND: "Output is 1 only when both inputs are 1.",
        OR: "Output is 1 when at least one input is 1.",
        NOT: "Inverts the input.",
        XOR: "Output is 1 when inputs differ.",
        NAND: "Inverted AND.",
        NOR: "Inverted OR.",
        XNOR: "Output is 1 when inputs match.",
      },
    },
    ru: {
      title: "Исследуйте логические элементы",
      intro:
        "Выберите элемент и переключайте A или B. Сигналы и выделенная строка таблицы меняются сразу.",
      type: "Тип элемента",
      input: "Вход",
      output: "Выход",
      reset: "Сбросить",
      table: "Таблица истинности",
      formula: "Булево выражение",
      logical: "C · логические",
      bitwise: "C · побитовые",
      note: "~ инвертирует все биты целого числа, а не один бит. ! возвращает 0 или 1. В C нет отдельного логического оператора XOR.",
      half: "Попробуйте схему полусумматора",
      full: "Попробуйте схему полного сумматора",
      adderIntro: "Переключайте входные биты и прослеживайте выход каждого элемента.",
      active: "1: активный сигнал",
      inactive: "0: неактивный сигнал",
      sum: "Sum (бит суммы)",
      carry: "Carry (перенос)",
      descs: {
        AND: "Выход равен 1 только при двух единицах.",
        OR: "Выход равен 1 при хотя бы одной единице.",
        NOT: "Инвертирует вход.",
        XOR: "Выход равен 1 при разных входах.",
        NAND: "Инверсия AND.",
        NOR: "Инверсия OR.",
        XNOR: "Выход равен 1 при одинаковых входах.",
      },
    },
  };
  function gateDescription(locale, name) {
    return (Object.hasOwn(copy, locale) ? copy[locale] : copy.hy).descs[name];
  }
  if (typeof document === "undefined") {
    if (typeof module !== "undefined") module.exports = { gates, half, full, gateDescription };
    return;
  }

  // The lesson cards are rebuilt in a new language, but the experiments are not reset.
  const gateState = { selected: "AND", inputs: [0, 0] };
  const halfInputs = [0, 0];
  const fullInputs = [0, 0, 0];
  const element = (tag, value, className) => {
    const node = document.createElement(tag);
    if (value !== undefined) node.textContent = value;
    if (className) node.className = className;
    return node;
  };
  const svgNS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs = {}, text) {
    const node = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function wire(svg, d, v) {
    svg.append(svgEl("path", { d, class: "logic-wire bit-" + v }));
  }
  function updateDiagrams(host, diagrams) {
    for (const current of diagrams) {
      for (const path of current.querySelectorAll(".logic-wire.bit-1")) {
        path.after(
          svgEl("path", {
            d: path.getAttribute("d"),
            pathLength: 100,
            class: "course-signal-loop",
            "aria-hidden": "true",
          })
        );
      }
    }
    host.replaceChildren(...diagrams);
    window.courseWatchSignal?.(host);
  }
  function label(svg, x, y, value, cls = "logic-label") {
    svg.append(svgEl("text", { x, y, class: cls }, value));
  }
  function junction(svg, x, y, v) {
    svg.append(svgEl("circle", { cx: x, cy: y, r: 3.3, class: "logic-junction bit-" + v }));
  }
  function symbol(svg, type, x, y) {
    const group = svgEl("g", {
      transform: "translate(" + x + " " + y + ")",
      class: "logic-symbol",
    });
    const inverted = ["NAND", "NOR", "XNOR", "NOT"].includes(type);
    const or = ["OR", "NOR", "XOR", "XNOR"].includes(type);
    const xor = ["XOR", "XNOR"].includes(type);
    let d = "M0 -24 H22 A24 24 0 0 1 22 24 H0 Z";
    if (or) d = "M0 -24 Q30 -24 48 0 Q30 24 0 24 Q12 0 0 -24 Z";
    if (type === "NOT") d = "M0 -24 L46 0 L0 24 Z";
    group.append(svgEl("path", { d }));
    if (xor) group.append(svgEl("path", { d: "M-7 -24 Q5 0 -7 24", class: "logic-xor" }));
    if (inverted) group.append(svgEl("circle", { cx: type === "NOT" ? 51 : 53, cy: 0, r: 5 }));
    svg.append(group);
  }
  function port(svg, x, y, name, v) {
    label(svg, x, y, name + " = " + v, "logic-port bit-" + v);
  }
  function diagram(w, h, description) {
    const s = svgEl("svg", {
      viewBox: "0 0 " + w + " " + h,
      role: "img",
      "aria-label": description,
    });
    s.append(svgEl("title", {}, description));
    return s;
  }
  function gateDiagram(type, a, b, y) {
    const single = type === "NOT",
      s = diagram(320, 145, type + " A=" + a + (single ? "" : " B=" + b) + " Y=" + y);
    const or = ["OR", "NOR", "XOR", "XNOR"].includes(type);
    const x = 128,
      yy = 72,
      end = ["NAND", "NOR", "XNOR"].includes(type) ? 186 : single ? 184 : or ? 176 : 174;
    const left = or ? x + 9 : x;
    if (single) {
      wire(s, "M58 72 H128", a);
      port(s, 10, 67, "A", a);
    } else {
      wire(s, "M58 60 H" + left, a);
      wire(s, "M58 84 H" + left, b);
      port(s, 10, 55, "A", a);
      port(s, 10, 106, "B", b);
    }
    symbol(s, type, x, yy);
    wire(s, "M" + end + " 72 H259", y);
    port(s, 262, 67, "Y", y);
    label(s, 128, 117, type);
    return s;
  }
  function adderDiagram(isFull, a, b, c, r) {
    const s = diagram(
      350,
      isFull ? 300 : 220,
      "A=" + a + " B=" + b + (isFull ? " Cin=" + c : "") + " Sum=" + r.sum + " Carry=" + r.carry
    );
    // A and B fan out to the XOR and AND gates. Crossing wires have no junction dot.
    const p = isFull ? r.intermediate : r.sum,
      q = isFull ? r.carry1 : r.carry;
    wire(s, "M42 35 H64 V63 H109", a);
    wire(s, "M42 76 H82 V87 H109", b);
    wire(s, "M64 63 V150 H100", a);
    wire(s, "M82 87 V174 H100", b);
    junction(s, 64, 63, a);
    junction(s, 82, 87, b);
    port(s, 3, 30, "A", a);
    port(s, 3, 71, "B", b);
    symbol(s, "XOR", 100, 75);
    symbol(s, "AND", 100, 162);
    label(s, 105, 110, "XOR");
    label(s, 105, 205, "AND");
    if (!isFull) {
      wire(s, "M148 75 H278", r.sum);
      wire(s, "M146 162 H278", r.carry);
      port(s, 245, 67, "S", r.sum);
      port(s, 245, 154, "C", r.carry);
      return s;
    }
    // Second half adder consumes P = A XOR B and Cin. OR combines both carries.
    wire(s, "M148 75 H177 V54 H217", p);
    wire(s, "M177 75 V126 H208", p);
    junction(s, 177, 75, p);
    // Split Cin at the AND branch so no animated segment doubles back over another.
    wire(s, "M42 235 H191 V150", c);
    wire(s, "M191 150 V78 H217", c);
    wire(s, "M191 150 H208", c);
    junction(s, 191, 150, c);
    port(s, 3, 230, "Cin", c);
    symbol(s, "XOR", 208, 66);
    symbol(s, "AND", 208, 138);
    label(s, 209, 102, "XOR");
    label(s, 209, 174, "AND");
    wire(s, "M256 66 H305", r.sum);
    port(s, 298, 57, "S", r.sum);
    wire(s, "M146 162 H160 V220 H247", q);
    wire(s, "M254 138 H334 V280 H220 V244 H247", r.carry2);
    symbol(s, "OR", 238, 232);
    label(s, 241, 267, "OR");
    wire(s, "M286 232 H312", r.carry);
    port(s, 291, 224, "Cout", r.carry);
    label(s, 150, 46, "P=" + p);
    return s;
  }
  function halfAdderBlocks(a, b, c, r) {
    const s = diagram(
      400,
      212,
      "HA1 + HA2 + OR: A=" + a + " B=" + b + " Cin=" + c + " Sum=" + r.sum + " Cout=" + r.carry
    );
    const box = (x, y, name) => {
      s.append(svgEl("rect", { x, y, width: 74, height: 70, rx: 5, class: "logic-block" }));
      label(s, x + 20, y + 38, name);
    };
    wire(s, "M43 60 H70", a);
    wire(s, "M43 96 H70", b);
    port(s, 4, 54, "A", a);
    port(s, 4, 90, "B", b);
    wire(s, "M144 60 H205", r.intermediate);
    label(s, 164, 53, "P=" + r.intermediate);
    wire(s, "M43 190 H180 V96 H205", c);
    port(s, 3, 186, "Cin", c);
    wire(s, "M107 114 V145 H309", r.carry1);
    wire(s, "M242 114 V169 H309", r.carry2);
    box(70, 44, "HA1");
    box(205, 44, "HA2");
    symbol(s, "OR", 300, 157);
    label(s, 315, 194, "OR");
    wire(s, "M279 60 H380", r.sum);
    port(s, 334, 52, "Sum", r.sum);
    wire(s, "M348 157 H389", r.carry);
    port(s, 348, 145, "Cout", r.carry);
    return s;
  }
  function section(title, intro) {
    const wrap = element("section", undefined, "course-logic-lab");
    wrap.setAttribute("aria-label", title);
    wrap.append(element("h3", title), element("p", intro));
    return wrap;
  }
  function bitControls(labels, t, values, onChange) {
    const group = element("div", undefined, "logic-controls");
    const buttons = labels.map((name, i) => {
      const b = element("button");
      b.type = "button";
      b.addEventListener("click", () => {
        values[i] = 1 - values[i];
        onChange();
      });
      group.append(b);
      return b;
    });
    const reset = element("button", t.reset);
    reset.type = "button";
    reset.addEventListener("click", () => {
      values.fill(0);
      onChange();
    });
    group.append(reset);
    return {
      group,
      buttons,
      paint() {
        buttons.forEach((b, i) => {
          b.textContent = labels[i] + " = " + values[i];
          b.setAttribute("aria-label", t.input + " " + labels[i] + ": " + values[i]);
          b.setAttribute("aria-pressed", String(Boolean(values[i])));
        });
      },
    };
  }
  function table(headers, rows, t) {
    const out = element("table", undefined, "logic-table");
    out.append(element("caption", t.table));
    const head = element("thead"),
      hr = element("tr");
    headers.forEach((v) => {
      const th = element("th", v);
      th.scope = "col";
      hr.append(th);
    });
    head.append(hr);
    out.append(head);
    const body = element("tbody");
    const bodyRows = rows.map((row) => {
      const tr = element("tr");
      row.forEach((v) => tr.append(element("td", String(v))));
      body.append(tr);
      return tr;
    });
    out.append(body);
    let activeRow = null;
    return {
      element: out,
      highlight(index) {
        const next = bodyRows[index];
        if (activeRow === next) return;
        if (activeRow) {
          activeRow.classList.remove("logic-current");
          activeRow.removeAttribute("aria-current");
        }
        if (next) {
          next.classList.add("logic-current");
          next.setAttribute("aria-current", "true");
        }
        activeRow = next;
      },
    };
  }
  function gateLab(t) {
    const wrap = section(t.title, t.intro),
      names = Object.keys(gates);
    const selector = element("label", t.type + " ", "logic-select");
    const select = element("select");
    names.forEach((name) => {
      const opt = element("option", name);
      opt.value = name;
      select.append(opt);
    });
    select.value = gateState.selected;
    selector.append(select);
    const gallery = element("div", undefined, "logic-gallery");
    const previews = names.map((name) => {
      const b = element("button", undefined, "logic-preview");
      b.type = "button";
      b.setAttribute("aria-label", name);
      const preview = diagram(118, 78, name);
      const isNot = name === "NOT",
        isOr = ["OR", "NOR", "XOR", "XNOR"].includes(name);
      const x = 32,
        y = 34,
        left = isOr ? x + 9 : x;
      if (isNot) wire(preview, "M7 34 H32", 0);
      else {
        wire(preview, "M7 22 H" + left, 0);
        wire(preview, "M7 46 H" + left, 0);
      }
      symbol(preview, name, x, y);
      const end = ["NAND", "NOR", "XNOR"].includes(name)
        ? x + 58
        : isNot
          ? x + 56
          : isOr
            ? x + 48
            : x + 46;
      wire(preview, "M" + end + " 34 H110", gates[name].evaluate(0, 0));
      b.append(preview, element("span", name));
      b.addEventListener("click", () => {
        select.value = name;
        paint();
      });
      gallery.append(b);
      return b;
    });
    const values = gateState.inputs,
      visual = element("div", undefined, "logic-diagram"),
      info = element("div", undefined, "logic-info");
    const result = element("output", undefined, "logic-result");
    result.setAttribute("aria-live", "polite");
    const truth = element("div", undefined, "logic-table-wrap");
    const controls = bitControls(["A", "B"], t, values, paint);
    let tableType = null;
    let gateTruthTable = null;
    function paint() {
      const type = select.value,
        g = gates[type],
        single = type === "NOT",
        [a, b] = values,
        y = g.evaluate(a, b);
      controls.paint();
      controls.buttons[1].hidden = single;
      previews.forEach((button, i) =>
        button.setAttribute("aria-pressed", String(names[i] === type))
      );
      updateDiagrams(visual, [gateDiagram(type, a, b, y)]);
      gateState.selected = type;
      result.textContent =
        t.output + ": Y = " + y + " · " + gateDescription(window.courseLocale, type);
      if (tableType !== type) {
        info.replaceChildren(
          ...[
            [t.formula, g.formula],
            [t.logical, g.logical],
            [t.bitwise, g.bitwise],
          ].map(([k, v]) => {
            const p = element("p", k + ": ");
            p.append(element("code", v));
            return p;
          })
        );
        const combos = single
          ? [[0], [1]]
          : [
              [0, 0],
              [0, 1],
              [1, 0],
              [1, 1],
            ];
        gateTruthTable = table(
          single ? ["A", "Y"] : ["A", "B", "Y"],
          combos.map((row) => [...row, g.evaluate(...row)]),
          t
        );
        truth.replaceChildren(gateTruthTable.element);
        tableType = type;
      }
      gateTruthTable.highlight(single ? a : a * 2 + b);
    }
    select.addEventListener("change", paint);
    wrap.append(
      gallery,
      selector,
      controls.group,
      visual,
      result,
      info,
      element("p", t.note, "logic-note"),
      truth
    );
    paint();
    return wrap;
  }
  function adderLab(t, isFull) {
    const wrap = section(isFull ? t.full : t.half, t.adderIntro);
    const values = isFull ? fullInputs : halfInputs,
      labels = isFull ? ["A", "B", "Cin"] : ["A", "B"];
    const visual = element("div", undefined, "logic-diagram"),
      truth = element("div", undefined, "logic-table-wrap");
    const result = element("output", undefined, "logic-result");
    result.setAttribute("aria-live", "polite");
    const controls = bitControls(labels, t, values, paint);
    const combinations = Array.from({ length: 2 ** values.length }, (_, i) =>
      labels.map((_, j) => (i >> (values.length - 1 - j)) & 1)
    );
    const adderTruthTable = table(
      [...labels, "Sum", "Carry"],
      combinations.map((row) => {
        const q = isFull ? full(...row) : half(...row);
        return [...row, q.sum, q.carry];
      }),
      t
    );
    truth.append(adderTruthTable.element);
    function paint() {
      controls.paint();
      const [a, b, c = 0] = values,
        r = isFull ? full(a, b, c) : half(a, b);
      const diagrams = [adderDiagram(isFull, a, b, c, r)];
      if (isFull) diagrams.push(halfAdderBlocks(a, b, c, r));
      updateDiagrams(visual, diagrams);
      result.textContent =
        t.sum +
        " = " +
        r.sum +
        " · " +
        t.carry +
        " = " +
        r.carry +
        " · " +
        a +
        " + " +
        b +
        (isFull ? " + " + c : "") +
        " = " +
        (r.carry * 2 + r.sum);
      adderTruthTable.highlight(values.reduce((n, v) => n * 2 + v, 0));
    }
    wrap.append(
      controls.group,
      visual,
      element("p", t.active + " · " + t.inactive, "logic-note"),
      result,
      truth
    );
    paint();
    return wrap;
  }
  function mount() {
    const lesson = document.getElementById("lesson");
    if (!lesson || lesson.querySelector(".course-logic-lab")) return;
    const t = copy[window.courseLocale] || copy.hy;
    const insert = (id, build) => {
      const heading = lesson.querySelector("#" + id)?.closest("h2");
      if (!heading) return;
      const paragraph = heading.nextElementSibling;
      (paragraph?.tagName === "P" ? paragraph : heading).after(build());
    };
    insert("topic-logical-operators", () => gateLab(t));
    insert("topic-half-adder", () => adderLab(t, false));
    insert("topic-full-adder", () => adderLab(t, true));
  }
  window.addEventListener("course-render", mount);
  mount();
})();
