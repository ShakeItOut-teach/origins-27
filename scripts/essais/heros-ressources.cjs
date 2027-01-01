const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");
const { FROZEN, byId, closeSheet, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const LANG = process.argv[4] ?? "fr";
const ONLY = process.argv[5] ?? null;
const PORT = 9560 + (LANG === "en" ? 1 : 0);

const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
];

const LOCAL = {
  ...NO_TUTORIAL,
  "o27.langue": LANG,
  "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
};

const ATTACKED = `
  state.shieldUntil = 0;
  state.nextRaidAt = state.now + 540_000;`;

const ALLIED = `
  state.alliance = {
    ...{ banner: "aby", freeUntil: 0, points: 0, credits: 0, day: 0, donations: 0, helped: 0 },
    ...{ gift: true, recommended: null, syncedAt: state.now },
    tech: {
      ...{ network: 0, reserves: 0, worksites: 0, pack: 0, looting: 0, currents: 0 },
      ...{ membrane: 0, reinforcements: 0, sharedUpkeep: 0, donations: 0, helping: 0 },
    },
  };`;

const purse = ({ amber, heroes, more = "", tier = 12 }) => ({
  tier,
  change: `
    ${FROZEN}
    state.worldSeed = 27;
    state.slot = 4;
    state.now = Date.now();
    state.seasonStart = state.now - 11 * 86_400_000;
    ${tier < 6 ? "state.alliance = null;" : ALLIED}
    state.counters.harvests = 40;
    Object.assign(state.resources, { sugar: 24_600e6, bricks: 18_900e6, proteins: 940e6 });
    state.zone = 0;
    state.energy = 14;
    state.sorties = [];
    for (const id of Object.keys(state.organelles)) state.organelles[id] = 7;
    Object.assign(state.organelles, { nursery: 6, symbiosome: 3, vacuole: 16 });
    state.heroes.chests = 0;
    state.heroes.arrival = 0;
    state.heroes.amber = ${String(amber)};
    state.heroes.owned = {};
    for (const id of Object.keys(state.heroes.cells)) state.heroes.cells[id] = 0;
    state.heroes.offense = null;
    state.heroes.defense = null;
    for (const [id, stars, cells, slot] of ${JSON.stringify(heroes)}) {
      state.heroes.owned[id] = { level: 9, stars, experience: 0 };
      state.heroes.cells[id] = cells;
      if (slot) state.heroes[slot] = id;
    }
    ${more}`,
});

const LIMULE = "heros-limule";
const AMMONITE = "heros-ammonite";
const PLESIO = "heros-plesiosaure";

const STATES = {
  rien: purse({ amber: 0, heroes: [] }),
  avant: purse({ amber: 500, heroes: [[LIMULE, 0, 100, "offense"]], tier: 3 }),
  proche: purse({
    amber: 64,
    heroes: [
      [LIMULE, 0, 7, "offense"],
      [AMMONITE, 1, 2, "defense"],
    ],
  }),
  ambre: purse({ amber: 1, heroes: [[LIMULE, 3, 100, "offense"]] }),
  prete: purse({
    amber: 1128,
    heroes: [
      [LIMULE, 1, 100, "offense"],
      [AMMONITE, 5, 0, "defense"],
      [PLESIO, 0, 3],
    ],
  }),
  collection: purse({
    amber: 4000,
    heroes: [
      [LIMULE, 5, 0, "offense"],
      [AMMONITE, 1, 100, null],
    ],
  }),
  beaucoup: purse({
    amber: 987654,
    heroes: [
      [LIMULE, 0, 999, "offense"],
      [AMMONITE, 0, 999, "defense"],
      [PLESIO, 0, 999],
    ],
  }),
  nom: purse({
    amber: 987654,
    heroes: [[LIMULE, 0, 999, "offense"]],
    more: "state.zone = 4; state.seed = 11;",
  }),
  attaque: purse({ amber: 64, heroes: [[LIMULE, 0, 7, "offense"]], more: ATTACKED }),
};

const TONGUE = `document.querySelector('${byId("hero-purse")}')`;

const PLACES = `(() => {
  const box = (e) => {
    const { x, y, width, height } = e.getBoundingClientRect();
    return [x, y, width, height].map((n) => Math.round(n * 100) / 100);
  };
  const found = {};
  const seen = (name, e) => { if (e) found[name] = box(e); };
  seen("barre", document.querySelector(".counters"));
  for (const e of document.querySelectorAll(".counters .counter")) seen(e.dataset.testid, e);
  seen("lame", document.querySelector(".slide-field"));
  seen("nom", document.querySelector(".slide-head"));
  seen("cellule", document.querySelector(".lens-cell"));
  for (const e of document.querySelectorAll('[data-testid^="slot-"]')) seen(e.dataset.testid, e);
  for (const e of document.querySelectorAll('[role=tab], .map-tools button')) {
    seen(e.dataset.testid ?? e.textContent, e);
  }
  return found;
})()`;

const HEALTH = `(() => {
  const inWater = (e) => /^(cut-target|map-dot)/.test(e.dataset.testid ?? "");
  const tongue = ${TONGUE};
  if (tongue === null) return ["pas de languette"];
  const found = [];
  const box = tongue.getBoundingClientRect();
  if (box.left < 0 || box.right > innerWidth) found.push("la languette sort de l'écran");
  if (tongue.lastElementChild.getBoundingClientRect().right > box.right - 4)
    found.push("la languette est coupée");
  const hit = (x, y) => document.elementFromPoint(x, y)?.closest("button") === tongue;
  const middle = box.right - 24;
  if (!hit(middle, box.top + box.height / 2)) found.push("la languette est couverte");
  const layer = (e) => Number(getComputedStyle(e).zIndex);
  const bar = layer(document.querySelector(".counters"));
  for (const e of document.querySelectorAll(".season-day, .info-rail, .lang, .account-open"))
    if (layer(e) <= bar) found.push("l'en-tête couvre " + e.className);
  let tall = 0;
  for (let y = box.top - 40; y < box.bottom + 40; y++) if (hit(middle, y)) tall++;
  if (tall < 43) found.push("zone de toucher de " + tall + " px");
  for (const button of document.querySelectorAll("button, a[href], input")) {
    if (button === tongue || button.closest(".is-away, [hidden]") || inWater(button)) continue;
    const other = button.getBoundingClientRect();
    if (other.width === 0 || getComputedStyle(button).visibility === "hidden") continue;
    if (hit(other.x + other.width / 2, other.y + other.height / 2))
      found.push("la languette vole le toucher de " + (button.dataset.testid ?? button.className));
  }
  if (document.documentElement.scrollWidth > innerWidth) found.push("la page dépasse en largeur");
  const tip = document.querySelector(".slide:not(.is-away) .slide-tip")?.getBoundingClientRect();
  for (const e of tip ? document.querySelectorAll('[data-testid^="slot-"]') : []) {
    const one = e.getBoundingClientRect();
    const apart =
      one.width === 0 ||
      one.top >= tip.bottom ||
      one.bottom <= tip.top ||
      one.left >= tip.right ||
      one.right <= tip.left;
    if (!apart) found.push("l'astuce couvre un organite : " + e.dataset.testid);
  }
  return found;
})()`;

const has = (selector) => `document.querySelector('${selector}') !== null`;
const text = (selector) => `document.querySelector('${selector}')?.textContent ?? null`;

const TABS = ["evolve", "map", "stories", "season", "alliance"];

async function walk(page, size, name) {
  const problems = [];
  for (const tab of TABS) {
    if (!(await touch(page, byId(`tab-${tab}`)))) problems.push(`pas d'onglet ${tab}`);
    await sleep(tab === "map" ? 2500 : 900);
    problems.push(...(await page.evaluate(HEALTH)).map((one) => `${tab} : ${one}`));
    await shoot(page, OUT, size, `${LANG}-${name}-${tab}`);
  }
  return problems;
}

async function path1(page, size) {
  const found = [];
  const expect = async (look, words) => {
    if (!(await page.evaluate(look))) found.push(words);
  };
  const stars = Number(await page.evaluate(text(byId("purse-stars"))));
  await page.tap(byId("hero-purse"));
  await sleep(1200);
  await shoot(page, OUT, size, `${LANG}-liste`);
  await expect(has(`${byId("hero-purse-sheet")} .wait-dot`), "aucun point d'or dans la liste");
  await page.tap(byId(`purse-hero-${LIMULE}`));
  await sleep(1200);
  await expect(`document.querySelectorAll("[role=dialog]").length === 1`, "deux fenêtres ouvertes");
  await expect(has(`${byId("hero-star-up")} .wait-dot`), "aucun point d'or sur le bouton");
  await shoot(page, OUT, size, `${LANG}-heros`);
  await page.evaluate(
    `document.querySelector('${byId("hero-star-up")}').scrollIntoView({ block: "center" })`,
  );
  await shoot(page, OUT, size, `${LANG}-bouton`);
  await touch(page, byId("hero-star-up"));
  await sleep(1200);
  await closeSheet(page);
  await sleep(500);
  const left = Number((await page.evaluate(text(byId("purse-stars")))) ?? 0);
  if (left >= stars) found.push(`une étoile ajoutée, la languette dit ${String(left)}`);
  await expect(`document.activeElement === ${TONGUE}`, "le focus ne revient pas à la languette");
  return found;
}

async function symbiosome(page, size, name, target) {
  await touch(page, byId("tab-cell"));
  const found = [];
  if (!(await page.evaluate(has(`${byId("slot-symbiosome")} .wait-dot`))))
    found.push("aucun point d'or sur le Symbiosome");
  await touch(page, byId("slot-symbiosome"));
  await sleep(1500);
  found.push(...(await page.evaluate(HEALTH)));
  if (!(await page.evaluate(has(`${target} .wait-dot`))))
    found.push(`aucun point d'or sur ${target}`);
  await shoot(page, OUT, size, `${LANG}-${name}-symbiosome`);
  return found;
}

async function longName(page) {
  return page.evaluate(`(() => {
    const name = document.querySelector(".slide-species").getBoundingClientRect();
    const tongue = ${TONGUE}.getBoundingClientRect();
    if (document.querySelector(".slide-tip") !== null) return ["l'astuce est encore là"];
    const apart = name.right <= tongue.left || name.top >= tongue.bottom;
    return apart ? [] : ["le nom de l'espèce passe sous la languette"];
  })()`);
}

async function tips(page, size) {
  const tip = text(".slide-tip");
  const first = await page.evaluate(tip);
  const found = first === null ? ["l'astuce ne se montre pas"] : [];
  const at = await page.evaluate(`(() => {
    const box = document.querySelector('${byId("slot-mitochondrion")}').getBoundingClientRect();
    return [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }];
  })()`);
  const finger = (type, touchPoints) =>
    page.call("Input.dispatchTouchEvent", { type, touchPoints });
  await page.call("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await finger("touchStart", at);
  await sleep(900);
  await finger("touchEnd", []);
  await sleep(500);
  const held = await page.evaluate(tip);
  if (held === null || held === first) found.push("aucune phrase pour l'organite pris");
  found.push(...(await page.evaluate(HEALTH)).map((one) => `organite pris : ${one}`));
  await shoot(page, OUT, size, `${LANG}-astuce-pris`);
  return found;
}

const SCENES = [
  { name: "rien", state: "rien", gone: true },
  { name: "avant", state: "avant", gone: true },
  { name: "proche", state: "proche", walk: true },
  { name: "ambre", state: "ambre" },
  { name: "prete", state: "prete", act: path1 },
  {
    name: "chemin",
    state: "prete",
    act: (page, size) => symbiosome(page, size, "chemin", byId("hero-collection-door")),
  },
  {
    name: "collection",
    state: "collection",
    act: (page, size) => symbiosome(page, size, "collection", byId("hero-collection-door")),
  },
  { name: "beaucoup", state: "beaucoup", walk: true },
  { name: "attaque", state: "attaque", walk: true, sign: ".attack-band" },
  {
    name: "nom",
    state: "nom",
    local: { "o27.lame-astuce.v1": '{"lift":true,"menu":true}' },
    act: longName,
  },
  { name: "astuce", state: "prete", act: tips },
  { name: "tuto", state: "proche", local: { "o27.tutos.v1": null } },
];

async function play(page, size, scene) {
  const { tier, change } = STATES[scene.state];
  await openTrial(page, { base: BASE, tier, change, local: { ...LOCAL, ...scene.local } });
  await sleep(500);
  const problems = await tierProblems(page, tier);
  const places = await page.evaluate(PLACES);
  await shoot(page, OUT, size, `${LANG}-${scene.name}-cellule`);
  const there = await page.evaluate(`${TONGUE} !== null`);
  if (scene.gone === true) {
    if (there) problems.push("la languette se montre");
    return { problems, places };
  }
  if (scene.sign !== undefined && !(await page.evaluate(has(scene.sign))))
    problems.push(`rien pour ${scene.sign}`);
  if (!there) return { problems: [...problems, "pas de languette"], places };
  problems.push(...(await page.evaluate(HEALTH)));
  if (scene.walk === true) problems.push(...(await walk(page, size, scene.name)));
  if (scene.act !== undefined) problems.push(...(await scene.act(page, size)));
  return { problems, places };
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  const measures = {};
  let bad = 0;
  for (const size of SIZES) {
    const browser = await open(PORT);
    for (const scene of SCENES) {
      if (ONLY !== null && !ONLY.split(",").includes(scene.name)) continue;
      const page = await browser.page({ ...size, mobile: size.width < 600 });
      const { problems, places } = await play(page, size, scene).catch((error) => ({
        problems: [String(error)],
        places: {},
      }));
      const where = `${LANG} ${String(size.width)}x${String(size.height)} ${scene.name}`;
      measures[where] = places;
      bad += problems.length;
      console.log(problems.length === 0 ? `bon   ${where}` : `PANNE ${where}`);
      for (const problem of problems) console.log(`      ${problem}`);
      await page.close?.();
    }
    await browser.close();
  }
  if (OUT !== null)
    fs.writeFileSync(path.join(OUT, `mesures-${LANG}.json`), JSON.stringify(measures, null, 1));
  process.exitCode = bad === 0 ? 0 : 1;
}

void main();
