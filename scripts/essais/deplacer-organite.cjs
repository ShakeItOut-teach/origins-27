const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");
const { closeWindows, load, openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const PORT = 9571;
const TIER = 9;

const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 375, height: 812 },
  { width: 667, height: 375 },
  { width: 1280, height: 800 },
];

const BUSY = `
  state.organelles = { ...state.organelles, mitochondrion: 3, ribosome: 2, reticulum: 2,
    vacuole: 5, cilia: 4, nursery: 3, receptor: 3, nucleus: 4, symbiosome: 2 };
  const paid = { sugar: 0, bricks: 0, proteins: 0 };
  state.construction = {
    organelle: "mitochondrion", toLevel: 4, endsAt: Date.now() + 3_600_000, helped: false,
  };
  state.buildQueue = [
    { organelle: "ribosome", toLevel: 3, paid },
    { organelle: "mitochondrion", toLevel: 5, paid },
  ];`;

const TABS = {
  "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
};

const byId = (id) => `[data-testid="${id}"]`;
const slot = (id) => byId(`slot-${id}`);

const centre = (selector) => `(() => {
  const box = document.querySelector('${selector}').getBoundingClientRect();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
})()`;

const LOOK = `(() => ({
  held: document.querySelector(".slide-organelle[aria-pressed=true]")?.dataset.testid ?? null,
  spots: document.querySelectorAll("[data-slide-spot]").length,
  dialog: document.querySelector("[role=dialog], [role=menu]") !== null,
  tab: document.querySelector("[role=tab][aria-selected=true]")?.dataset.testid ?? null,
  layout: JSON.parse(localStorage.getItem("o27.lame.v1") ?? "{}").layout ?? {},
}))()`;

const ESCAPE = { key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 };
const ENTER = { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" };

function finger(page) {
  const send = (type, at) =>
    Promise.race([
      sleep(200),
      page.call("Input.dispatchTouchEvent", {
        type,
        touchPoints: at === undefined ? [] : [{ ...at, radiusX: 9, radiusY: 9, force: 0.6 }],
      }),
    ]);
  return {
    down: (at) => send("touchStart", at),
    move: (at) => send("touchMove", at),
    up: () => send("touchEnd"),
    cut: () => send("touchCancel"),
    async tap(selector) {
      const at = await page.evaluate(centre(selector));
      await send("touchStart", at);
      await sleep(60);
      await send("touchEnd");
      await sleep(350);
    },
    async lift(selector) {
      const at = await page.evaluate(centre(selector));
      await send("touchStart", at);
      await sleep(620);
      return at;
    },
  };
}

async function oneSize(browser, size) {
  const { width, height } = size;
  const wide = width >= 768;
  const problems = [];
  const page = await browser.page({ width, height, scale: 2, mobile: !wide });
  await page.call("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const hand = finger(page);
  const look = () => page.evaluate(LOOK);
  const check = (ok, what) => {
    if (!ok) problems.push(what);
  };
  const shoot = async (name) => {
    if (OUT === null) return;
    const file = `${name}-${String(width)}x${String(height)}.jpg`;
    fs.writeFileSync(path.join(OUT, file), await page.shot(88));
  };
  const hold = async (id) => {
    await hand.lift(slot(id));
    await hand.up();
    await sleep(350);
  };
  const reset = async () => {
    await page.press(ESCAPE);
    await sleep(200);
  };

  await openTrial(page, { base: BASE, tier: TIER, change: BUSY, local: TABS });
  await page.evaluate(`document.querySelectorAll(".notes button").forEach((one) => one.click())`);
  await sleep(1200);
  await closeWindows(page);
  problems.push(...(await tierProblems(page, TIER)));

  const facts = await page.evaluate(`(() => {
    const root = document.scrollingElement;
    const box = document.querySelector('${slot("cilia")}').getBoundingClientRect();
    const at = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return {
      scrolls: root.scrollHeight - root.clientHeight,
      cell: Math.round(box.width),
      image: at.tagName === "IMG",
      grabs: getComputedStyle(document.querySelector('${slot("cilia")}')).touchAction,
    };
  })()`);
  check(facts.scrolls <= 0, `la page défile de ${String(facts.scrolls)} px`);
  check(!facts.image, "le doigt tombe sur l'image de la gravure");
  check(facts.grabs === "none", `le navigateur peut reprendre le geste : ${facts.grabs}`);
  await shoot("1-repos");

  if (facts.cell < 16) {
    await page.close();
    console.log(
      `${problems.length === 0 ? "✓" : "✗"} ${String(width)} × ${String(height)} : la page tient, mais la lame est trop petite pour essayer le geste`,
    );
    for (const problem of problems) console.log(`    ${problem}`);
    return problems.length;
  }

  await hold("cilia");
  let now = await look();
  check(
    now.held === "slot-cilia" && now.spots === 19,
    "lâché sur place, l'organite n'est pas pris",
  );
  await shoot("2-pris-les-cases");
  const small =
    await page.evaluate(`[...document.querySelectorAll("[data-slide-spot]")].filter((one) => {
    const { width, height } = one.getBoundingClientRect();
    const more = getComputedStyle(one, "::after");
    return Math.max(width, parseFloat(more.width) || 0) < 44 && Math.max(height, parseFloat(more.height) || 0) < 44;
  }).length`);
  check(small === 0, `${String(small)} cases sous 44 px dans les deux sens`);

  const free = await page.evaluate(
    `document.querySelector("[data-slide-spot].is-free").dataset.testid`,
  );
  await hand.tap(byId(free));
  now = await look();
  check(now.held === null && !now.dialog, "un toucher sur une case ne le pose pas");
  check(now.layout.cilia === Number(free.replace("slide-spot-", "")) - 1, "posé ailleurs");
  check(
    (await page.evaluate("document.activeElement?.dataset?.testid")) === "slot-cilia",
    "le focus ne revient pas à l'organite posé",
  );
  await shoot("3-pose");

  await hand.lift(slot("mitochondrion"));
  await page.evaluate(`document.querySelector('${slot("mitochondrion")}').dispatchEvent(
    new PointerEvent("contextmenu", { bubbles: true, cancelable: true }))`);
  await hand.cut();
  await sleep(300);
  now = await look();
  check(now.held === "slot-mitochondrion", "un geste repris par le navigateur perd l'organite");
  const from = now.layout.mitochondrion;
  await page.evaluate(`window.__other = document.querySelector(
    "[data-slide-spot]:not(.is-free)").dataset.testid`);
  const taken = await page.evaluate("window.__other");
  await hand.tap(byId(taken));
  now = await look();
  check(
    now.held === null && now.layout.mitochondrion === Number(taken.replace("slide-spot-", "")) - 1,
    "une case prise n'échange pas",
  );
  check(
    new Set(Object.values(now.layout)).size === Object.keys(now.layout).length,
    "deux organites sur une case",
  );
  check(from !== now.layout.mitochondrion, "rien n'a bougé");

  for (const [name, selector] of [
    ["lui-même", slot("cilia")],
    ["la cellule", byId("cell")],
    ["le noyau", slot("nucleus")],
  ]) {
    await hold("cilia");
    const before = await look();
    check(before.held === "slot-cilia", `pas repris avant de toucher ${name}`);
    await hand.tap(selector);
    now = await look();
    check(now.held === null, `toucher ${name} ne le repose pas`);
    check(!now.dialog && now.tab === before.tab, `toucher ${name} ouvre une page`);
    check(
      JSON.stringify(now.layout) === JSON.stringify(before.layout),
      `toucher ${name} le déplace`,
    );
  }

  await hold("cilia");
  await reset();
  check((await look()).held === null, "Échap ne le repose pas");

  await hold("cilia");
  await page.evaluate(`document.querySelector("[data-slide-spot].is-free").focus()`);
  await page.press(ENTER);
  await sleep(300);
  check((await look()).held === null, "au clavier, une case ne le pose pas");

  await hold("cilia");
  await hand.tap(byId("tab-map"));
  now = await look();
  check(now.tab === "tab-map" && now.spots === 0, "changer d'onglet ne le repose pas");
  await hand.tap(byId("tab-cell"));
  await sleep(500);
  check((await look()).held === null, "revenu sur la Cellule, il est encore pris");

  const at = await hand.lift(slot("ribosome"));
  const goal = await page.evaluate(centre(slot("cilia")));
  for (let step = 1; step <= 20; step++) {
    await hand.move({
      x: at.x + ((goal.x - at.x) * step) / 20,
      y: at.y + ((goal.y - at.y) * step) / 20,
    });
  }
  const swapped = (await look()).layout.cilia;
  await hand.up();
  await sleep(300);
  now = await look();
  check(now.held === null && now.layout.ribosome === swapped, "le glisser d'avant ne marche plus");

  await hold("cilia");
  const kept = (await look()).layout;
  await load(page, `${BASE}/`);
  await sleep(2500);
  await closeWindows(page);
  now = await look();
  check(
    now.held === null && JSON.stringify(now.layout) === JSON.stringify(kept),
    "perdu en rechargeant",
  );

  await hand.lift(slot("nucleus"));
  await hand.up();
  await sleep(300);
  check(
    await page.evaluate(`document.querySelector("[role=menu]") !== null`),
    "l'appui long du noyau n'ouvre plus son menu",
  );
  await page.press(ESCAPE);
  await sleep(300);
  await hand.tap(slot("mitochondrion"));
  await sleep(700);
  now = await look();
  check(now.dialog || now.tab !== "tab-cell", "un toucher simple n'ouvre plus la page");

  await page.close();
  console.log(
    `${problems.length === 0 ? "✓" : "✗"} ${String(width)} × ${String(height)}, case de ${String(facts.cell)} px`,
  );
  for (const problem of problems) console.log(`    ${problem}`);
  return problems.length;
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  const browser = await open(PORT);
  let failed = 0;
  try {
    for (const size of SIZES) failed += await oneSize(browser, size);
  } finally {
    await browser.close();
  }
  if (failed > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
