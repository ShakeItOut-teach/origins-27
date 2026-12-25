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
  { width: 412, height: 900 },
  { width: 1280, height: 800 },
];

const BUSY = `
  state.counters = { ...state.counters, harvests: 10 };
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

const CORE = `${BUSY}
  state.construction = {
    organelle: "nucleus", toLevel: 5, endsAt: Date.now() + 3_600_000, helped: false,
  };
  state.buildQueue = [
    { organelle: "ribosome", toLevel: 3, paid },
    { organelle: "nucleus", toLevel: 6, paid },
  ];`;

const TUTORIALS = fs
  .readFileSync(path.join(__dirname, "../../packages/data/src/ids.ts"), "utf8")
  .match(/TUTORIAL_IDS = \[([^\]]*)\]/)[1]
  .match(/\w+/g);

const LOCAL = {
  "o27.tutos.v1": JSON.stringify({ done: TUTORIALS, skipped: [] }),
  "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
};

const byId = (id) => `[data-testid="${id}"]`;
const slot = (id) => byId(`slot-${id}`);

const centre = (selector) => `(() => {
  const box = document.querySelector('${selector}').getBoundingClientRect();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
})()`;

const arrived = (selector, dx, dy) => `new Promise((done, fail) => {
  const organelle = document.querySelector('${selector}');
  const late = performance.now() + 2000;
  const look = () => {
    const at = (name) => Number.parseFloat(organelle.style.getPropertyValue(name));
    if (Math.abs(at("--dx") - ${String(dx)}) <= 1 && Math.abs(at("--dy") - ${String(dy)}) <= 1) done(true);
    else if (performance.now() > late)
      fail(new Error("l'organite n'a pas suivi le doigt en 2 s"));
    else requestAnimationFrame(look);
  };
  look();
})`;

const LOOK = `(() => {
  const plate = document.querySelector(".slide-organelles").getBoundingClientRect();
  const unit = Math.min(Math.min(plate.width, plate.height) / 6, 96);
  const organelles = Object.fromEntries(
    [...document.querySelectorAll(".slide-organelle")].map((one) => [
      one.dataset.testid.replace("slot-", ""),
      {
        x: (parseFloat(getComputedStyle(one).left) + unit / 2) / unit,
        y: (parseFloat(getComputedStyle(one).top) + unit / 2) / unit,
      },
    ]),
  );
  const marks = [...document.querySelectorAll(".slide-timer")].map((one) => {
    const box = one.getBoundingClientRect();
    return {
      of: one.closest(".slide-organelle")?.dataset.testid.replace("slot-", "") ?? "nucleus",
      what: one.dataset.testid,
      left: box.left - plate.left,
      top: box.top - plate.top,
      right: box.right - plate.left,
      bottom: box.bottom - plate.top,
    };
  });
  return {
    held: document.querySelector(".slide-organelle[aria-pressed=true]")?.dataset.testid ?? null,
    sea: document.querySelectorAll('[data-testid="slide-sea"]').length,
    landing: document.querySelectorAll('[data-testid="slide-landing"]').length,
    dialog: document.querySelector("[role=dialog], [role=menu]") !== null,
    tab: document.querySelector("[role=tab][aria-selected=true]")?.dataset.testid ?? null,
    said: document.querySelector('[data-testid="slide-said"]')?.textContent ?? "",
    layout: JSON.parse(localStorage.getItem("o27.lame.v2") ?? "{}").layout ?? {},
    cols: plate.width / unit,
    rows: plate.height / unit,
    unit,
    plate: { left: plate.left, top: plate.top },
    organelles,
    marks,
  };
})()`;

const ESCAPE = { key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 };
const ARROW = (way, code) => ({ key: way, code: way, windowsVirtualKeyCode: code });

const OLD_SPOTS = { cilia: 0, wall: 7, reticulum: 12, plasmid: 3 };
const OLD_PLACES = { cilia: [0, 0], wall: [1, 0.4], reticulum: [0.6, 1], plasmid: [0.6, 0] };

const FREE = {
  mitochondrion: { x: 0.1, y: 0.06 },
  plasmid: { x: 0.37, y: 0.13 },
  wall: { x: 0.62, y: 0 },
  symbiosome: { x: 0.87, y: 0.1 },
  vacuole: { x: 1, y: 0.37 },
  golgi: { x: 0.93, y: 0.6 },
  ribosome: { x: 0.99, y: 0.86 },
  reticulum: { x: 0.72, y: 0.93 },
  nursery: { x: 0.47, y: 1 },
  receptor: { x: 0.2, y: 0.9 },
  junctions: { x: 0, y: 0.74 },
  lysosome: { x: 0.05, y: 0.5 },
  cilia: { x: 0, y: 0.28 },
};

const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function crowded({ organelles, cols, rows }) {
  const all = Object.entries(organelles);
  const wrong = [];
  all.forEach(([id, at], rank) => {
    if (at.x < 0.49 || at.y < 0.49 || at.x > cols - 0.49 || at.y > rows - 0.49)
      wrong.push(`${id} sort de la plaque`);
    if (far(at, { x: cols / 2, y: rows / 2 }) < 1.6) wrong.push(`${id} est sur la cellule`);
    for (const [other, there] of all.slice(rank + 1))
      if (far(at, there) < 0.98) wrong.push(`${id} est sur ${other}`);
  });
  return wrong;
}

function covered({ organelles, marks, unit, cols, rows }) {
  const wrong = [];
  marks.forEach((one, rank) => {
    const me = `${one.what} de ${one.of}`;
    if (
      one.left < -8.5 ||
      one.top < -8.5 ||
      one.right > cols * unit + 8.5 ||
      one.bottom > rows * unit + 8.5
    )
      wrong.push(`${me} sort de la plaque`);
    for (const [id, at] of Object.entries(organelles)) {
      if (id === one.of) continue;
      const round = Math.min(one.right - one.left, one.bottom - one.top) / 2;
      const dx = Math.max(one.left + round - at.x * unit, 0, at.x * unit - one.right + round);
      const dy = Math.max(one.top + round - at.y * unit, 0, at.y * unit - one.bottom + round);
      if (Math.hypot(dx, dy) < round + unit / 2 - 1) wrong.push(`${me} couvre ${id}`);
    }
    for (const next of marks.slice(rank + 1))
      if (
        one.left < next.right &&
        next.left < one.right &&
        one.top < next.bottom &&
        next.top < one.bottom
      )
        wrong.push(`${me} touche ${next.what} de ${next.of}`);
  });
  return wrong;
}

function clear({ organelles, cols, rows }, id) {
  let best = { spot: organelles[id], room: 0 };
  for (let x = 0.5; x <= cols - 0.5; x += 0.1)
    for (let y = 0.5; y <= rows - 0.5; y += 0.1) {
      const spot = { x, y };
      const others = Object.entries(organelles).map(([, at]) => far(at, spot));
      const room = Math.min(...others, far(spot, { x: cols / 2, y: rows / 2 }) - 1.1);
      if (room > best.room) best = { spot, room };
    }
  return best;
}

function dice(seed) {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

async function settleIn(page, change) {
  await openTrial(page, { base: BASE, tier: TIER, change, local: LOCAL });
  await page.evaluate(`document.querySelectorAll(".notes button").forEach((one) => one.click())`);
  await sleep(1200);
  await closeWindows(page);
}

async function coreAtWork(browser, { width, height }) {
  const page = await browser.page({ width, height, scale: 2, mobile: width < 768 });
  await settleIn(page, CORE);
  const now = await page.evaluate(LOOK);
  const rounds = await page.evaluate(
    `document.querySelectorAll('[data-testid="queue-round"]').length`,
  );
  const wrong = [...crowded(now), ...covered(now)].map((one) => `Noyau en chantier, ${one}`);
  if (!now.marks.some((one) => one.what === "slot-timer" && one.of === "nucleus"))
    wrong.push("Noyau en chantier, son minuteur manque");
  if (rounds !== 2)
    wrong.push(`Noyau en chantier, ${String(rounds)} chantiers en file au lieu de 2`);
  if (OUT !== null)
    fs.writeFileSync(
      path.join(OUT, `5-noyau-en-chantier-${String(width)}x${String(height)}.jpg`),
      await page.shot(88),
    );
  await page.close();
  return wrong;
}

async function oneSize(browser, size) {
  const { width, height } = size;
  const wide = width >= 768;
  const problems = [];
  const notes = [];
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
  const onScreen = (now, at) => ({
    x: now.plate.left + at.x * now.unit,
    y: now.plate.top + at.y * now.unit,
  });
  const drag = async (id, at) => {
    const before = await look();
    const from = await hand.lift(slot(id));
    const goal = onScreen(before, at);
    for (let step = 1; step <= 12; step++)
      await hand.move({
        x: from.x + ((goal.x - from.x) * step) / 12,
        y: from.y + ((goal.y - from.y) * step) / 12,
      });
    await page.evaluate(arrived(slot(id), goal.x - from.x, goal.y - from.y));
    const during = await look();
    return { before, during };
  };
  const drop = async () => {
    await hand.up();
    await sleep(420);
    return look();
  };
  const sound = (now, what) => {
    for (const one of crowded(now)) problems.push(`${what} : ${one}`);
  };
  const hold = async (id) => {
    await hand.lift(slot(id));
    await hand.up();
    await sleep(350);
  };
  const touch = async (at) => {
    const now = await look();
    const goal = onScreen(now, at);
    await hand.down(goal);
    await sleep(60);
    await hand.up();
    await sleep(450);
    return look();
  };
  const regrip = async (id, at) => {
    const now = await look();
    const from = onScreen(now, now.organelles[id]);
    const goal = onScreen(now, at);
    await hand.down(from);
    for (let step = 1; step <= 8; step++)
      await hand.move({
        x: from.x + ((goal.x - from.x) * step) / 8,
        y: from.y + ((goal.y - from.y) * step) / 8,
      });
    return drop();
  };
  const byMouse = async (id, at) => {
    const mouse = (type, { x, y }) =>
      page.call("Input.dispatchMouseEvent", {
        type,
        x,
        y,
        button: "left",
        buttons: type === "mouseReleased" ? 0 : 1,
        clickCount: 1,
      });
    await page.call("Emulation.setTouchEmulationEnabled", { enabled: false });
    const now = await look();
    const from = onScreen(now, now.organelles[id]);
    const goal = onScreen(now, at);
    await mouse("mousePressed", from);
    await sleep(620);
    await mouse("mouseReleased", from);
    await sleep(350);
    check((await look()).held === `slot-${id}`, "à la souris, lâché sur place, il n'est pas pris");
    await mouse("mousePressed", from);
    await mouse("mouseMoved", { x: (from.x + goal.x) / 2, y: (from.y + goal.y) / 2 });
    await mouse("mouseMoved", goal);
    await mouse("mouseReleased", goal);
    await sleep(420);
    await page.call("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    return look();
  };
  const reopen = async (layout, key = "o27.lame.v2") => {
    const kept = JSON.stringify({ layout, wash: {}, stain: "plain" });
    await page.evaluate(
      `localStorage.removeItem("o27.lame.v2"); localStorage.setItem("${key}", ${JSON.stringify(kept)})`,
    );
    await load(page, `${BASE}/`);
    await sleep(2500);
    await closeWindows(page);
    return look();
  };

  await settleIn(page, BUSY);
  problems.push(...(await tierProblems(page, TIER)));

  const scrolls = await page.evaluate(
    "document.scrollingElement.scrollHeight - document.scrollingElement.clientHeight",
  );
  check(scrolls <= 0, `la page défile de ${String(scrolls)} px`);
  let now = await look();
  sound(now, "au départ");
  check(
    now.marks.some((one) => one.what === "slot-timer" && one.of === "mitochondrion"),
    "aucun minuteur lu : l'essai ne prouve rien",
  );
  for (const one of covered(now)) problems.push(`au départ, ${one}`);
  await shoot("1-depart");

  const near = (id, at) => far(now.organelles[id], at) < 0.03;
  await drag("cilia", { x: now.cols / 2 + 0.2, y: now.rows / 2 - 0.3 });
  check((await look()).landing === 1, "sur la cellule, on ne voit pas où il se posera");
  await shoot("2-glisser");
  now = await drop();
  sound(now, "lâché sur la cellule");
  check(now.held === null && !now.dialog, "lâché sur la cellule, il reste pris ou ouvre une page");

  const beside = now.organelles.vacuole;
  await drag("wall", { x: beside.x + 0.1, y: beside.y - 0.1 });
  now = await drop();
  sound(now, "lâché sur un voisin");
  check(near("vacuole", beside), "le voisin a bougé");
  check(far(now.organelles.wall, beside) < 1.6, "il ne se pose pas à côté du voisin");

  await drag("cilia", { x: -0.4, y: now.rows * 0.62 });
  now = await drop();
  sound(now, "lâché au bord");
  check(now.organelles.cilia.x < 1.6, "lâché dehors, il ne revient pas au bord");
  await drag("cilia", { x: now.cols + 0.2, y: now.rows + 0.2 });
  now = await drop();
  sound(now, "lâché dans un coin");

  const roll = dice(width * 7 + height);
  const ids = Object.keys(now.organelles);
  let missed = 0;
  let over = 0;
  const rounds = 14;
  for (let round = 0; round < rounds; round++) {
    const id = ids[Math.floor(roll() * ids.length)];
    const at = { x: 0.5 + roll() * (now.cols - 1), y: 0.5 + roll() * (now.rows - 1) };
    const { during } = await drag(id, at);
    now = await drop();
    if (now.held !== null) {
      await page.press(ESCAPE);
      await sleep(200);
      continue;
    }
    sound(now, `au hasard, ${id}`);
    if (during.landing === 0 && far(now.organelles[id], at) > 0.3) missed += 1;
    if (covered(now).length > 0) over += 1;
  }
  check(missed === 0, `${String(missed)} fois, posé ailleurs que sous le doigt sans le montrer`);
  notes.push(`pastille gênée après ${String(over)} poses au hasard sur ${String(rounds)}`);

  const kept = now.organelles;
  await load(page, `${BASE}/`);
  await sleep(2500);
  await closeWindows(page);
  now = await look();
  check(
    ids.every((id) => far(now.organelles[id], kept[id]) < 0.02),
    "une place perdue en rechargeant",
  );

  now = await reopen(OLD_SPOTS, "o27.lame.v1");
  sound(now, "cases d'avant");
  check(
    Object.entries(OLD_PLACES).every(([id, [x, y]]) =>
      near(id, { x: 0.5 + x * (now.cols - 1), y: 0.5 + y * (now.rows - 1) }),
    ),
    "une case d'avant n'est plus au même endroit",
  );
  now = await reopen({
    cilia: { x: 4, y: 0 },
    wall: "abc",
    reticulum: null,
    plasmid: { x: 0.6, y: 0 },
  });
  sound(now, "valeurs abîmées");

  now = await reopen(FREE);
  sound(now, "rangée librement");
  for (const one of covered(now)) problems.push(`rangée librement, ${one}`);
  await shoot("3-rangee-librement");

  for (const [cols, rows] of [
    [3, 4],
    [4, 3],
  ]) {
    await page.evaluate(`(() => {
      const field = document.querySelector(".slide-field");
      field.style.cssText = "";
      const side = Math.min(field.clientWidth / ${String(cols)}, field.clientHeight / ${String(rows)});
      field.style.cssText = "flex: none; width: " + side * ${String(cols)} + "px; height: " + side * ${String(rows)} + "px";
    })()`);
    await sleep(500);
    const shaped = await look();
    check(
      Math.abs(shaped.cols / shaped.rows - cols / rows) < 0.02,
      "la plaque ne prend pas la forme donnée",
    );
    sound(shaped, `plaque de ${String(cols)} / ${String(rows)}`);
    for (const one of covered(shaped))
      problems.push(`plaque de ${String(cols)} / ${String(rows)}, ${one}`);
  }
  await page.evaluate('document.querySelector(".slide-field").style.cssText = ""');
  await sleep(400);

  const free = { x: 0.5 + 0.35 * (now.cols - 1), y: 0.5 };
  await hold("wall");
  now = await look();
  check(now.held === "slot-wall" && now.sea === 1, "lâché sur place, l'organite n'est pas pris");
  await shoot("4-pris");
  const old = now.organelles.wall;
  now = await touch({ x: old.x, y: old.y });
  check(now.held === null && near("wall", old), "touché lui-même, il n'est pas reposé");
  await hold("wall");
  now = await touch(free);
  sound(now, "posé d'un toucher");
  check(now.held === null && !now.dialog, "un toucher sur la plaque ne le pose pas");
  check(far(now.organelles.wall, free) < 1.6 && !near("wall", old), "posé loin du toucher");
  check(now.said.includes("%"), "sa nouvelle place n'est pas dite");
  check(
    (await page.evaluate("document.activeElement?.dataset?.testid")) === "slot-wall",
    "le focus ne revient pas à l'organite posé",
  );
  await hold("wall");
  now = await touch({ x: now.cols / 2, y: now.rows / 2 });
  sound(now, "touché sur la cellule");
  check(now.held === null && !now.dialog, "un toucher sur la cellule ouvre une page");

  await hold("wall");
  const { spot: open } = clear(now, "wall");
  now = await regrip("wall", open);
  sound(now, "repris au doigt");
  check(now.held === null && !now.dialog, "repris au doigt, il reste pris ou ouvre une page");
  check(near("wall", open), "repris au doigt, il ne suit pas jusqu'où on le lâche");

  const cut = now.organelles.junctions;
  await hand.lift(slot("junctions"));
  await hand.move(onScreen(now, { x: cut.x + 1, y: cut.y }));
  await hand.cut();
  await sleep(300);
  now = await look();
  check(
    now.held === "slot-junctions" && near("junctions", cut),
    "un geste repris par le navigateur perd l'organite",
  );
  const { spot: next } = clear(now, "junctions");
  now = await regrip("junctions", next);
  check(
    now.held === null && near("junctions", next),
    "un organite coupé par le navigateur ne se reprend pas au doigt",
  );
  await hold("junctions");
  await page.press(ESCAPE);
  await sleep(200);
  check((await look()).held === null, "Échap ne le repose pas");

  if (wide) {
    const { spot: last } = clear(now, "junctions");
    now = await byMouse("junctions", last);
    check(now.held === null && !now.dialog, "repris à la souris, il reste pris ou ouvre une page");
    check(near("junctions", last), "repris à la souris, il ne suit pas jusqu'où on le lâche");
  }

  await hold("cilia");
  await hand.tap(byId("tab-map"));
  now = await look();
  check(now.tab === "tab-map" && now.sea === 0, "changer d'onglet ne le repose pas");
  await hand.tap(byId("tab-cell"));
  await sleep(500);
  check((await look()).held === null, "revenu sur la Cellule, il est encore pris");

  now = await reopen(FREE);
  await page.evaluate(`document.querySelector('${slot("nursery")}').focus()`);
  const start = now.organelles.nursery;
  await page.press(ARROW("ArrowUp", 38));
  await sleep(150);
  now = await look();
  check(near("nursery", { x: start.x, y: start.y - 0.25 }), "la flèche du haut ne monte pas");
  await page.press(ARROW("ArrowDown", 40));
  await page.press(ARROW("ArrowDown", 40));
  await sleep(150);
  now = await look();
  check(near("nursery", start), "la flèche du bas ne s'arrête pas au bord");
  check(
    (await page.evaluate("document.activeElement?.dataset?.testid")) === "slot-nursery",
    "la flèche fait perdre le focus",
  );
  sound(now, "au clavier");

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
  problems.push(...(await coreAtWork(browser, size)));
  console.log(
    `${problems.length === 0 ? "✓" : "✗"} ${String(width)} × ${String(height)}, organite de ${String(Math.round(now.unit))} px`,
  );
  for (const problem of problems) console.log(`    ${problem}`);
  for (const note of notes) console.log(`    à savoir : ${note}`);
  return problems.length;
}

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
