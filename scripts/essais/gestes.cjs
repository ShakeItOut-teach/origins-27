const fs = require("node:fs");
const path = require("node:path");
const { sleep } = require("../video/navigateur.cjs");
const { openTrial } = require("./partie.cjs");

const TIER = 12;

const SLOW = `const real = Date.now.bind(Date);
  const start = real();
  Date.now = () => start + Math.floor((real() - start) / 60);`;

const ARMY = `${SLOW}
  state.worldSeed = 27;
  state.slot = 4;
  state.alliance = null;
  state.zone = 0;
  state.energy = 10;
  state.troops = { ...state.troops, hunter: 60, armored: 60, swift: 60 };
  state.organelles = { ...state.organelles, nursery: 6, symbiosome: 1 };
  state.heroes.arrival = Math.max(0, state.heroes.arrival - 1);
  state.heroes.owned = { "heros-limule": { level: 3, stars: 1, absorbed: 0 } };
  state.heroes.offense = "heros-limule";`;

const LOCAL = {
  "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
  "o27.carte.v1": JSON.stringify({ zone: 0, world: true }),
};

const byId = (id) => `[data-testid="${id}"]`;
const textOf = (id) => `document.querySelector('${byId(id)}')?.textContent ?? null`;
const count = (selector) => `document.querySelectorAll('${selector}').length`;

const shooter = (page, out, width) => async (name) => {
  if (out === null) return;
  fs.writeFileSync(path.join(out, `${name}-${String(width)}.jpg`), await page.shot(88));
};

async function touch(page, selector, index = 0) {
  const found = await page.evaluate(`(() => {
    const element = document.querySelectorAll('${selector}')[${String(index)}];
    element?.scrollIntoView({ block: "center", inline: "center" });
    element?.click();
    return element !== undefined;
  })()`);
  await sleep(700);
  return found;
}

async function reveal(page, id) {
  await page.evaluate(`document.querySelector('${byId(id)}')
    ?.scrollIntoView({ block: "center" })`);
  await sleep(300);
}

const closeSheet = (page) => touch(page, byId("glyph-close"));

const layout = `(() => {
  const box = (element) => element.getBoundingClientRect();
  const small = [...document.querySelectorAll(".sheet button, .map-tools button, .map-dock button, .map-zoom button")]
    .filter((button) => box(button).height < 43.5 || box(button).width < 43.5)
    .map((button) => button.dataset.testid ?? button.className);
  return {
    small,
    sideways: document.documentElement.scrollWidth > innerWidth,
    trips: document.querySelectorAll('[data-testid="cut-trip"]').length,
  };
})()`;

const openArmy = (page, base, more = "") =>
  openTrial(page, { base, tier: TIER, change: `${ARMY}${more}`, local: LOCAL });

async function openMap(page) {
  await touch(page, byId("tab-map"));
  await sleep(1800);
  await touch(page, byId("cut-you"));
  await sleep(900);
}

async function writeCoords(page, text) {
  await page.evaluate(`(() => {
    const input = document.querySelector('${byId("coords-go-input")}');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "${text}");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
  await sleep(200);
}

async function openTool(page, id) {
  if (!(await page.evaluate(`document.querySelector('${byId(id)}') !== null`))) {
    await touch(page, byId("cut-legend-open"));
  }
  return touch(page, byId(id));
}

module.exports = {
  SLOW,
  TIER,
  openArmy,
  openMap,
  openTool,
  byId,
  closeSheet,
  count,
  layout,
  reveal,
  shooter,
  textOf,
  touch,
  writeCoords,
};
