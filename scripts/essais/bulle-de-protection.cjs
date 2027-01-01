const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");
const { FROZEN, SIZES, byId, openMap, openTool, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, openTrial } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const BEFORE = process.argv[4] === "avant";
const PORT = 9491;
const TIER = 12;
const HOUR = 3_600_000;
const CROWD = 200;
const ALONE = process.argv[5] ?? null;
const SIZES_SEEN =
  OUT === null
    ? SIZES
    : [
        [412, 850],
        [1280, 800],
      ];
const CORE = `/@fs/${path.resolve(__dirname, "../../packages/core/src/index.ts").replace(/\\/g, "/")}`;

const stateOf = (own) => `
  ${FROZEN}
  state.now = Date.now();
  state.seasonStart = state.now - 9 * 86_400_000;
  state.worldSeed = 27;
  state.slot = 4;
  state.zone = 2;
  state.energy = 20;
  state.energyAt = state.now;
  state.firstHour = null;
  state.sorties = [];
  state.move = null;
  state.nextRaidAt = state.now + 9e7;
  state.shieldUntil = ${own ? `state.now + 5 * ${String(HOUR)}` : "0"};
  for (const troop of Object.keys(state.troops)) state.troops[troop] = 0;
  state.troops.hunter = 120;
  state.organelles.symbiosome = 1;`;

const peopled = (every) => `(async () => {
  const core = await import("${CORE}");
  const main = document.querySelector("main.page");
  let fiber = main[Object.keys(main).find((name) => name.startsWith("__reactFiber"))];
  while (fiber !== null && fiber.memoizedProps?.store === undefined) fiber = fiber.return;
  const store = fiber.memoizedProps.store;
  const read = store.getState;
  const now = read().now;
  const near = core.oceanRivals(read()).slice().sort((a, b) => a.steps - b.steps);
  const score = core.totalPower(read());
  const home = core.playerCell(read());
  const cells = [];
  for (let ring = 2; ring < 12 && cells.length < 36; ring += 2)
    for (let turn = 0; turn < 3 + ring; turn += 1) {
      const angle = ring + (turn * 2 * Math.PI) / (3 + ring);
      const cell = {
        x: home.x + Math.round(ring * 0.8 * Math.cos(angle)),
        y: home.y + Math.round(ring * 1.2 * Math.sin(angle)),
      };
      const taken = cells.some((one) => one.x === cell.x && one.y === cell.y);
      if (!taken && core.cellFree(read(), cell, now)) cells.push(cell);
    }
  const cards = near.slice(0, ${String(CROWD)}).map((rival, index) => ({
    ...{ slot: Number(rival.id.slice(2)), name: "Cyclotella " + String(index), zone: read().zone },
    ...{ hue: (index * 47) % 360, tier: index % 6 === 1 ? 5 : 9, ...(cells[index] ?? { x: rival.x, y: rival.y }) },
    scores: { power: score, cell: 1, troops: 1, loot: 0, defense: 1, duel: 0 },
    ...{ week: 0, contest: 0, seenAt: now, family: null, given: 0 },
    banner: index % 5 === 3 ? read().alliance?.banner ?? null : null,
    shield: index % ${String(every)} === 0 ? now + ${String(HOUR)} : 0,
    portrait: { figure: "cell", water: "night", outline: "membrane" },
  }));
  window.essaiFin = (after) => {
    for (const card of cards) if (card.shield > 0) card.shield = now + after;
    from = null;
  };
  let from = null;
  let shown = null;
  store.getState = () => {
    if (read() !== from) {
      from = read();
      shown = { ...from, crowd: { cards: [...cards] } };
    }
    return shown;
  };
  return cards.length;
})()`;

const COUNT = (selector) => `document.querySelectorAll('${selector}').length`;

const FRAMES = `new Promise((done) => {
  const times = [];
  const sea = document.querySelector(".map-sea");
  const box = sea.getBoundingClientRect();
  const fire = (type, x) => sea.dispatchEvent(new PointerEvent(type, {
    bubbles: true, pointerId: 1, isPrimary: true, button: 0, buttons: 1,
    clientX: x, clientY: box.y + box.height / 2,
  }));
  const from = box.x + box.width / 2;
  fire("pointerdown", from);
  let last = performance.now();
  const step = (at) => {
    times.push(at - last);
    last = at;
    fire("pointermove", from + 90 * Math.sin(times.length / 9));
    if (times.length < 180) requestAnimationFrame(step);
    else {
      fire("pointerup", from);
      times.sort((a, b) => a - b);
      done({
        middle: times[90],
        slow: times[171],
        worst: times[179],
      });
    }
  };
  requestAnimationFrame(step);
})`;

async function shoot(page, name, size) {
  if (OUT === null) return;
  const file = `${BEFORE ? "avant" : "apres"}-${name}-${size.join("x")}.jpg`;
  fs.writeFileSync(path.join(OUT, file), await page.shot(92));
}

async function opened(browser, size, { own = false, every = 2 } = {}) {
  const [width, height] = size;
  const page = await browser.page({
    ...{ width, height, scale: width < 800 ? 2 : 1, mobile: width < 800 },
  });
  await openTrial(page, {
    base: BASE,
    tier: TIER,
    change: stateOf(own),
    local: {
      ...NO_TUTORIAL,
      "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
      "o27.carte.v1": JSON.stringify({ zone: 2, world: true }),
    },
  });
  const people = await page.evaluate(peopled(every));
  await touch(page, byId("tab-stories"));
  await openMap(page);
  await sleep(1200);
  return { page, people };
}

async function scenes(browser, size, say) {
  const { page, people } = await opened(browser, size, { own: true });
  await shoot(page, "1-pres", size);
  const bubbles = await page.evaluate(COUNT(`.map-spot ${byId("shelter")}`));
  const bare = await page.evaluate(COUNT(`.map-spot.is-pvp:not(:has(${byId("shelter")}))`));
  const mine = await page.evaluate(COUNT(`.map-home ${byId("shelter")}`));
  if (!BEFORE && (bubbles === 0 || bare === 0 || mine !== 1))
    say(`${String(bubbles)} bulles, ${String(bare)} sans, la sienne ${String(mine)}`);
  await touch(page, byId("cut-legend-open"));
  await shoot(page, "2-aide", size);
  await touch(page, byId("cut-legend-open"));
  await touch(page, byId("zoom-in"));
  await touch(page, byId("zoom-in"));
  await sleep(600);
  await shoot(page, "3-tres-pres", size);
  for (let step = 0; step < 4; step += 1)
    await touch(page, byId("zoom-out")).then(() => sleep(350));
  await sleep(900);
  await shoot(page, "4-loin", size);
  for (let step = 0; step < 6; step += 1)
    await touch(page, byId("zoom-out")).then(() => sleep(350));
  await sleep(900);
  await shoot(page, "5-tout-l-ocean", size);
  await touch(page, byId("cut-you"));
  await sleep(900);
  await page.evaluate(`[...document.querySelectorAll('${byId("cut-target-rival")}[data-side="pvp"]')]
    .find((spot) => /^Cyclotella \\d*[02468],/.test(spot.ariaLabel))?.click()`);
  await sleep(600);
  await shoot(page, "6-fiche", size);
  await touch(page, byId("glyph-close"));
  await openTool(page, "map-to-table");
  await sleep(500);
  await page.evaluate(
    `document.querySelector('${byId("cut-row-rival")}')?.scrollIntoView({ block: "start" })`,
  );
  await shoot(page, "7-tableau", size);
  await touch(page, byId("cut-table-back"));
  await sleep(900);
  if (!BEFORE) {
    await page.evaluate("window.essaiFin(-1)");
    await sleep(1500);
    const left = await page.evaluate(
      `[...document.querySelectorAll('.map-spot:has(${byId("shelter")})')].length`,
    );
    const said = await page.evaluate(COUNT('.map-spot[aria-label*="Protégée"]'));
    if (left !== said) say(`${String(left)} bulles, ${String(said)} dites protégées`);
    if (left >= bubbles) say("le bouclier fini, la bulle reste");
  }
  await page.close();
  return people;
}

async function speed(browser, size, say) {
  const { page, people } = await opened(browser, size, { every: 1 });
  await page.call("Emulation.setCPUThrottlingRate", { rate: 4 });
  for (const [name, steps] of [
    ["près", 0],
    ["loin", 4],
    ["tout", 6],
  ]) {
    for (let step = 0; step < steps; step += 1)
      await touch(page, byId("zoom-out")).then(() => sleep(350));
    await sleep(900);
    const { middle, slow, worst } = await page.evaluate(FRAMES);
    console.log(
      `  ${String(people)} cellules, ${name}, processeur ÷ 4 : image ${middle.toFixed(1)} ms, 95 % sous ${slow.toFixed(1)}, pire ${worst.toFixed(1)}`,
    );
    if (middle > 34) say(`${name} : le glissement saccade (${middle.toFixed(1)} ms)`);
  }
  await page.close();
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  const browser = await open(PORT);
  const problems = [];
  try {
    for (const size of SIZES_SEEN.filter((one) => ALONE === null || one.join("x") === ALONE)) {
      const say = (text) => problems.push(`${size.join("x")} : ${text}`);
      await scenes(browser, size, say);
      if (size[0] < 800) await speed(browser, size, say);
    }
  } finally {
    await browser.close();
  }
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    process.exitCode = 1;
  } else console.log("La bulle de protection : tout va.");
}

main();
