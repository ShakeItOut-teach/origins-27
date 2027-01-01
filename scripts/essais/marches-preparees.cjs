const fs = require("node:fs");
const { open, sleep } = require("../video/navigateur.cjs");
const {
  FROZEN,
  byId,
  closeSheet,
  openBuilding,
  openMap,
  openTool,
  shoot,
  touch,
} = require("./gestes.cjs");
const { NO_TUTORIAL, openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const LANG = process.argv[4] ?? "fr";
const ONLY = process.argv[5] ?? null;
const PORT = 9590 + (LANG === "en" ? 1 : 0);
const TIER = 12;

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

const BAND = {
  "heros-dunkleosteus": 13,
  "heros-tiktaalik": 12,
  "heros-limule": 8,
  "heros-plesiosaure": 4,
  "heros-archelon": 5,
};

const CUSTOM = `
  state.marches = {
    custom: true,
    plans: [
      { hero: null, party: { ...none, toxic: 40, hunter: 20, swift: 10 } },
      { hero: "heros-plesiosaure", party: { ...none, hunter: 60, swift: 14 } },
      { hero: null, party: {} },
    ],
  };`;

const stateOf = (more = "") => `
  ${FROZEN}
  state.now = Date.now();
  state.worldSeed = 27;
  state.slot = 4;
  state.alliance = null;
  state.zone = 0;
  state.energy = 20;
  state.sorties = [];
  state.seasonStart = state.now - 11 * 86_400_000;
  const none = {};
  for (const troop of Object.keys(state.troops)) none[troop] = 0;
  state.troops = { ...none, toxic: 40, scout: 22, guardian: 18, hunter: 60, armored: 38, swift: 24 };
  state.guards = { ...none };
  for (const id of Object.keys(state.organelles)) state.organelles[id] = 7;
  Object.assign(state.organelles, { nursery: 6, symbiosome: 5, vacuole: 16 });
  state.heroes.chests = 0;
  state.heroes.arrival = 0;
  state.heroes.amber = 128;
  state.heroes.owned = {};
  for (const [id, level] of Object.entries(${JSON.stringify(BAND)}))
    state.heroes.owned[id] = { level, stars: 1, experience: 0 };
  state.heroes.offense = "heros-limule";
  state.heroes.defense = "heros-archelon";
  ${more}`;

const GAME = `JSON.parse(localStorage.getItem("o27.partie-essai.v1"))`;
const has = (id) => `document.querySelector('${byId(id)}') !== null`;
const status = (march) =>
  `document.querySelector('${byId(`march-${String(march)}`)}')?.dataset.status`;
const LAYOUT = `(() => {
  const box = (e) => e.getBoundingClientRect();
  const touchable = ".march-row, .march-pick, .march-head select, .hero-strip-one, .guard-part button";
  return {
    small: [...document.querySelectorAll(touchable)]
      .filter((e) => box(e).width < 44 || box(e).height < 44).map((e) => e.className || e.tagName),
    cut: [...document.querySelectorAll(".march-row *, .march-pick *")]
      .filter((e) => e.children.length === 0 && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 1)
      .map((e) => e.textContent),
    sideways: document.documentElement.scrollWidth > innerWidth,
  };
})()`;

async function layoutProblems(page) {
  const { small, cut, sideways } = await page.evaluate(LAYOUT);
  return [
    ...small.map((name) => `${name} : moins de 44 px`),
    ...cut.map((text) => `« ${text} » est coupé`),
    ...(sideways ? ["la page dépasse en largeur"] : []),
  ];
}

const photo = (page, size, name) => shoot(page, OUT, size, `${LANG}-${name}`);

async function see(page, size, name, found) {
  found.push(...(await layoutProblems(page)).map((text) => `${name} : ${text}`));
  await photo(page, size, name);
}

const choose = (mode) => `(() => {
  const list = document.querySelector('${byId("march-mode")}');
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(list, "${mode}");
  list.dispatchEvent(new Event("change", { bubbles: true }));
})()`;

async function lead(page, size, slot, hero) {
  await touch(page, byId(`strip-${slot}-${hero}`));
  await sleep(300);
  if (!(await page.evaluate(has("hero-swap")))) return;
  await photo(page, size, `heros-pris-${slot}`);
  await touch(page, byId("hero-swap-go"));
}

async function symbiosome(page, size) {
  const found = [];
  await openBuilding(page, "symbiosome");
  await see(page, size, "symbiosome-equilibree", found);
  for (const march of [1, 2, 3])
    if ((await page.evaluate(status(march))) !== "ready") found.push(`marche ${march} pas prête`);
  await touch(page, byId("march-2"));
  await sleep(400);
  await see(page, size, "reglage-marche", found);
  await lead(page, size, "offense", "heros-plesiosaure");
  await touch(page, byId("party-third"));
  await touch(page, byId("march-save"));
  await sleep(500);
  const { marches } = await page.evaluate(GAME);
  if (!marches.custom || marches.plans[1]?.hero !== "heros-plesiosaure")
    found.push(`le réglage ne reste pas : ${JSON.stringify(marches)}`);
  await see(page, size, "symbiosome-apres-reglage", found);
  await page.evaluate(choose("balanced"));
  await sleep(500);
  if ((await page.evaluate(GAME)).marches.custom) found.push("« Équilibrée » ne se reprend pas");
  return found;
}

async function short(page, size) {
  const found = [];
  await openBuilding(page, "symbiosome");
  if ((await page.evaluate(status(2))) !== "short") found.push("la marche 2 devrait manquer");
  if ((await page.evaluate(status(3))) !== "empty") found.push("la marche 3 devrait être vide");
  await see(page, size, "symbiosome-personnalisee", found);
  await openMap(page);
  await touch(page, byId("cut-target-prey"));
  await touch(page, byId("march-pick-2"));
  await see(page, size, "envoi-marche-incomplete", found);
  await touch(page, byId("prey-send"));
  await sleep(700);
  const { sorties } = await page.evaluate(GAME);
  if (sorties[0]?.march !== 1 || sorties[0]?.leader !== "heros-plesiosaure")
    found.push(`départ : ${JSON.stringify(sorties[0])}`);
  await openBuilding(page, "symbiosome");
  if ((await page.evaluate(status(2))) !== "out") found.push("la marche 2 n'est pas dite en route");
  await see(page, size, "symbiosome-en-route", found);
  return found;
}

async function send(page, size) {
  const found = [];
  await openMap(page);
  await touch(page, byId("cut-target-prey"));
  await touch(page, byId("march-pick-1"));
  await see(page, size, "envoi-trois-marches", found);
  await touch(page, byId("prey-send"));
  await sleep(700);
  await touch(page, byId("cut-target-prey"), 1);
  await touch(page, byId("march-pick-2"));
  await see(page, size, "envoi-deuxieme-marche", found);
  await touch(page, byId("prey-send"));
  await sleep(700);
  const { sorties } = await page.evaluate(GAME);
  if (JSON.stringify(sorties.map(({ march }) => march)) !== "[0,1]")
    found.push(`départs : ${JSON.stringify(sorties)}`);
  return found;
}

async function wall(page, size) {
  const found = [];
  await openBuilding(page, "wall");
  await sleep(900);
  await see(page, size, "paroi-vide", found);
  await lead(page, size, "defense", "heros-tiktaalik");
  await touch(page, byId("guard-change"));
  await sleep(400);
  await touch(page, byId("guard-best"));
  await see(page, size, "paroi-placer", found);
  await touch(page, byId("guard-save"));
  await sleep(600);
  await see(page, size, "paroi", found);
  const { heroes, guards } = await page.evaluate(GAME);
  if (heroes.defense !== "heros-tiktaalik") found.push(`défenseur : ${heroes.defense}`);
  if (Object.values(guards).every((count) => count === 0)) found.push("aucune cellule placée");
  await openMap(page);
  await touch(page, byId("cut-target-prey"));
  await touch(page, byId("party-all"));
  await photo(page, size, "envoi-sans-les-gardes");
  await touch(page, byId("prey-send"));
  await sleep(700);
  const { troops } = await page.evaluate(GAME);
  for (const [troop, count] of Object.entries(guards))
    if (troops[troop] < count) found.push(`${troop} : une cellule placée est partie`);
  return found;
}

async function raid(page, size) {
  const found = [];
  await openMap(page);
  await openTool(page, "map-to-table");
  await sleep(500);
  await touch(page, `${byId("cut-row-rival")}:not([data-side="ally"])`);
  await sleep(500);
  if (!(await page.evaluate(has("march-picks")))) return ["pas de marches contre un rival"];
  await touch(page, byId("march-pick-1"));
  await see(page, size, "attaque-trois-marches", found);
  await closeSheet(page);
  return found;
}

async function toChests(page, size) {
  const found = [];
  await openBuilding(page, "wall");
  await sleep(900);
  await see(page, size, "paroi-sans-heros", found);
  await touch(page, `${byId("guard-hero")} button`);
  await sleep(900);
  if (!(await page.evaluate(has("hero-team")))) found.push("le chemin des coffres ne mène à rien");
  return found;
}

async function swap(page, size) {
  const found = [];
  await openBuilding(page, "wall");
  await sleep(900);
  await touch(page, byId("strip-defense-heros-tiktaalik"));
  await sleep(300);
  if (!(await page.evaluate(has("hero-swap"))))
    return ["le défenseur pris à une marche ne le dit pas"];
  await see(page, size, "paroi-heros-pris", found);
  await touch(page, byId("hero-swap-go"));
  await sleep(500);
  const { heroes, marches } = await page.evaluate(GAME);
  if (heroes.defense !== "heros-tiktaalik" || marches.plans[1]?.hero !== null)
    found.push(`héros déplacé : ${JSON.stringify([heroes.defense, marches.plans[1]])}`);
  return found;
}

const hunters = (marches) => marches.plans.map(({ party }) => party.hunter);

async function shared(page, size) {
  const found = [];
  const rows = `[...document.querySelectorAll(".march-row")].map((row) => row.textContent)`;
  await openBuilding(page, "symbiosome");
  await see(page, size, "dix-tueuses-equilibree", found);
  await page.evaluate(choose("custom"));
  await sleep(500);
  const { marches } = await page.evaluate(GAME);
  if (JSON.stringify(hunters(marches)) !== "[4,3,3]")
    found.push(`partage : ${JSON.stringify(hunters(marches))}`);
  await touch(page, byId("march-3"));
  await sleep(400);
  const most = await page.evaluate(
    `document.querySelector('[role=dialog] input[type="range"]')?.max`,
  );
  if (most !== "3") found.push(`maximum de la marche 3 : ${String(most)}`);
  await see(page, size, "marche-3-le-reste", found);
  await touch(page, byId("strip-offense-heros-limule"));
  await sleep(300);
  if (!(await page.evaluate(has("march-takes"))))
    found.push("le héros pris ailleurs ne le dit pas");
  await see(page, size, "heros-pris-ailleurs", found);
  await touch(page, byId("march-save"));
  await sleep(500);
  await see(page, size, "heros-deplace", found);
  await page.evaluate(choose("balanced"));
  await sleep(500);
  const again = await page.evaluate(rows);
  const counts = again.map((text) => /^\D*\d\D+?(\d)/.exec(text)?.[1]).join();
  if (counts !== "4,3,3" || again.some((text) => text.includes("Sans héros")))
    found.push(`« Équilibrée » ne refait pas le partage : ${again.join(" | ")}`);
  return found;
}

const TEN = `
  state.troops = { ...none, hunter: 10 };`;
const ONE_HERO = `
  state.heroes.owned = { "heros-limule": { level: 3, stars: 0, experience: 0 } };
  state.heroes.defense = null;`;

const SCENES = [
  { name: "symbiosome", act: symbiosome },
  { name: "incomplete", more: CUSTOM, act: short },
  { name: "heros-pris", more: CUSTOM.replace("plesiosaure", "tiktaalik"), act: swap },
  { name: "partage", more: TEN, act: shared },
  { name: "envoi", act: send },
  { name: "attaque", act: raid },
  { name: "paroi", act: wall },
  { name: "sans-heros", more: ONE_HERO, act: toChests },
];

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let bad = 0;
  for (const size of SIZES) {
    const browser = await open(PORT);
    for (const scene of SCENES) {
      if (ONLY !== null && !ONLY.split(",").includes(scene.name)) continue;
      const mobile = size.width < 600;
      const page = await browser.page({ ...size, mobile });
      await page.call("Emulation.setTouchEmulationEnabled", { enabled: mobile, maxTouchPoints: 5 });
      const run = async () => {
        await openTrial(page, {
          base: BASE,
          tier: TIER,
          change: stateOf(scene.more),
          local: LOCAL,
        });
        return [...(await tierProblems(page, TIER)), ...(await scene.act(page, size))];
      };
      const problems = await run().catch((error) => [String(error)]);
      bad += problems.length;
      const where = `${LANG} ${String(size.width)}x${String(size.height)} ${scene.name}`;
      console.log(`${problems.length === 0 ? "bon  " : "PANNE"} ${where}`);
      for (const problem of problems) console.log(`      ${problem}`);
      await page.close?.();
    }
    await browser.close();
  }
  process.exitCode = bad === 0 ? 0 : 1;
}

void main();
