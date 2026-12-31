"use strict";
(() => {
  const copy = {
    hy: {
      skip: "Անցնել բովանդակությանը",
      nav: "Բաժիններ",
      learn: "Սովորել",
      practice: "Կառուցել",
      language: "Լեզու",
      dark: "Մուգ տեսք",
      light: "Բաց տեսք",
      kicker: "ԹՎԱՅԻՆ ՏՐԱՄԱԲԱՆՈՒԹՅՈՒՆ · 01",
      headline: "Սովորիր սխեմաներ՝ կառուցելով։",
      intro:
        "Միացրու տրամաբանական տարրերը, փոխիր մուտքային բիթերը և տես, թե ինչպես է առաջանում արդյունքը։",
      start: "Սկսել կառուցել",
      explore: "Փորձել տարրերը",
      diagram: "AND տարրի օրինակ",
      step1: "01 · ՓՈՐՁԻՐ",
      learnTitle: "Տրամաբանական տարրեր",
      learnHint: "Փոխիր մուտքերը՝ տեսնելու արդյունքը։",
      gateTitle: "7 տրամաբանական տարր",
      gateIntro: "Փորձիր AND, OR, NOT, XOR, NAND, NOR և XNOR տարրերը։",
      halfTitle: "Half Adder",
      halfIntro: "Գումարիր երկու առանձին բիթ։",
      fullTitle: "Full Adder",
      fullIntro: "Գումարիր երկու բիթ՝ հաշվի առնելով մուտքային փոխանցումը։",
      step2: "02 · ԿԱՌՈՒՑԻՐ",
      workTitle: "Ստուգիր գիտելիքներդ",
      workHint: "Կառուցիր կամ գծիր, ապա ստուգիր բոլոր հնարավոր մուտքերը։",
      privacy: "Առանց հաշվի կամ տվյալների հավաքագրման։",
      top: "Դեպի վեր",
    },
    en: {
      skip: "Skip to content",
      nav: "Sections",
      learn: "Learn",
      practice: "Build",
      language: "Language",
      dark: "Dark theme",
      light: "Light theme",
      kicker: "DIGITAL LOGIC · 01",
      headline: "Learn circuits by building them.",
      intro: "Connect logic gates, change input bits, and see how each signal becomes an output.",
      start: "Start building",
      explore: "Explore gates",
      diagram: "AND gate example",
      step1: "01 · EXPLORE",
      learnTitle: "Logic gates and adders",
      learnHint: "Change inputs to see the resulting output.",
      gateTitle: "Seven logic gates",
      gateIntro: "Try AND, OR, NOT, XOR, NAND, NOR, and XNOR.",
      halfTitle: "Half Adder",
      halfIntro: "Add two individual bits.",
      fullTitle: "Full Adder",
      fullIntro: "Add two bits while including an input carry.",
      step2: "02 · BUILD",
      workTitle: "Check your understanding",
      workHint: "Build or sketch a circuit, then test every possible input.",
      privacy: "No account or data collection.",
      top: "Back to top",
    },
    ru: {
      skip: "Перейти к содержанию",
      nav: "Разделы",
      learn: "Изучить",
      practice: "Собрать",
      language: "Язык",
      dark: "Тёмная тема",
      light: "Светлая тема",
      kicker: "ЦИФРОВАЯ ЛОГИКА · 01",
      headline: "Изучай схемы, создавая их.",
      intro:
        "Соединяй логические элементы, меняй входные биты и наблюдай, как получается выходной сигнал.",
      start: "Начать сборку",
      explore: "Изучить элементы",
      diagram: "Пример элемента AND",
      step1: "01 · ИЗУЧАЙ",
      learnTitle: "Логические элементы и сумматоры",
      learnHint: "Меняй входы, чтобы увидеть результат.",
      gateTitle: "Семь логических элементов",
      gateIntro: "Попробуй AND, OR, NOT, XOR, NAND, NOR и XNOR.",
      halfTitle: "Полусумматор",
      halfIntro: "Сложи два отдельных бита.",
      fullTitle: "Полный сумматор",
      fullIntro: "Сложи два бита с учётом входного переноса.",
      step2: "02 · СОБИРАЙ",
      workTitle: "Проверь свои знания",
      workHint: "Собери или нарисуй схему, затем проверь все возможные входы.",
      privacy: "Без аккаунта и сбора данных.",
      top: "Наверх",
    },
  };
  let lang = "hy",
    theme = "light";
  const $ = (id) => document.getElementById(id);
  const restore = () => {
    try {
      const stored = localStorage.getItem("logiclab.locale");
      if (Object.hasOwn(copy, stored)) lang = stored;
      if (localStorage.getItem("logiclab.theme") === "dark") theme = "dark";
    } catch {}
  };
  const save = () => {
    try {
      localStorage.setItem("logiclab.locale", lang);
      localStorage.setItem("logiclab.theme", theme);
    } catch {}
  };
  const paint = () => {
    window.courseLocale = lang;
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = theme;
    document
      .querySelectorAll("[data-i18n]")
      .forEach((e) => (e.textContent = copy[lang][e.dataset.i18n]));
    document
      .querySelectorAll("[data-label]")
      .forEach((e) => e.setAttribute("aria-label", copy[lang][e.dataset.label]));
    $("language").value = lang;
    $("theme").textContent = copy[lang][theme === "dark" ? "light" : "dark"];
    $("theme").setAttribute("aria-pressed", String(theme === "dark"));
  };
  restore();
  // Locale must be initialized before the deferred educational modules mount.
  window.courseLocale = lang;
  paint();
  $("language").addEventListener("change", () => {
    if (!Object.hasOwn(copy, $("language").value)) return;
    lang = $("language").value;
    paint();
    save();
    document.querySelectorAll(".course-logic-lab").forEach((el) => el.remove());
    window.dispatchEvent(new Event("course-render"));
    window.openCourseCircuit?.();
  });
  $("theme").addEventListener("click", () => {
    theme = theme === "light" ? "dark" : "light";
    paint();
    save();
  });
  window.addEventListener("DOMContentLoaded", () => window.openCourseCircuit?.());
})();
