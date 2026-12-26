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
const PORT = 9570 + (LANG === "en" ? 1 : 0);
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

const DUNK = "heros-dunkleosteus";
const LIMULE = "heros-limule";
const TIKTAALIK = "heros-tiktaalik";

const BAND = {
  [DUNK]: 13,
  "heros-helicoprion": 11,
  [TIKTAALIK]: 12,
  [LIMULE]: 8,
  "heros-plesiosaure": 4,
  "heros-ichtyosaure": 9,
  "heros-ammonite": 6,
  "heros-archelon": 5,
};

const LOCKED = (left) => `
  state.troopRank = 2;
  state.organelles.spliceosome = 3;
  for (const troop of Object.keys(state.troops)) state.troops[troop] = 0;
  Object.assign(state.troops, ${JSON.stringify(left)});
  state.splicing = {
    nextAt: state.now + 240_000,
    lots: [{ troop: "hunter", into: "toxic", count: 30, remaining: 30, at: state.now,
      price: { sugar: 81e6, bricks: 27e6, proteins: 36e5 } }],
  };`;

const stateOf = ({ owned = BAND, offense = LIMULE, defense = TIKTAALIK, more = "" }) => `
  ${FROZEN}
  state.now = Date.now();
  state.worldSeed = 27;
  state.slot = 4;
  state.alliance = null;
  state.zone = 0;
  state.energy = 10;
  state.sorties = [];
  state.seasonStart = state.now - 11 * 86_400_000;
  for (const troop of Object.keys(state.troops)) state.troops[troop] = 0;
  Object.assign(state.troops, { toxic: 40, scout: 22, guardian: 18, hunter: 60, armored: 38, swift: 24 });
  for (const id of Object.keys(state.organelles)) state.organelles[id] = 7;
  Object.assign(state.organelles, { nursery: 6, symbiosome: 5, vacuole: 16 });
  state.heroes.chests = 0;
  state.heroes.arrival = 0;
  state.heroes.amber = 128;
  state.heroes.owned = {};
  for (const [id, level] of Object.entries(${JSON.stringify(owned)}))
    state.heroes.owned[id] = { level, stars: 1, experience: 0 };
  state.heroes.offense = ${JSON.stringify(offense)};
  state.heroes.defense = ${JSON.stringify(defense)};
  ${more}`;

const photo = (page, size, name) =>
  size === null ? Promise.resolve() : shoot(page, OUT, size, name);

const has = (selector) => `document.querySelector('${selector}') !== null`;
const strip = (slot, hero) => byId(`strip-${slot}-${hero}`);
const pressed = (slot, hero) =>
  `document.querySelector('${strip(slot, hero)}')?.ariaPressed === "true"`;
const whole = (slot, hero) => `(() => {
  const one = document.querySelector('${strip(slot, hero)}').getBoundingClientRect();
  const row = document.querySelector('${byId(`strip-${slot}`)}').getBoundingClientRect();
  return one.left >= row.left - 1 && one.right <= row.right + 1;
})()`;
const HEROES_NOW = `(() => {
  const { heroes, sorties } = JSON.parse(localStorage.getItem("o27.partie-essai.v1"));
  return { offense: heroes.offense, defense: heroes.defense, led: sorties.map((s) => s.leader ?? null) };
})()`;

const LAYOUT = `(() => {
  const box = (e) => e.getBoundingClientRect();
  const small = [...document.querySelectorAll('.hero-strip-one')]
    .filter((e) => box(e).width < 44 || box(e).height < 44).length;
  const cut = [...document.querySelectorAll(".hero-strip-value")]
    .filter((e) => box(e).width > box(e.parentElement).width).length;
  const tall = [...document.querySelectorAll(".hero-strip-one")].map((e) => Math.round(box(e).height));
  const uneven = tall.length > 0 && Math.max(...tall) - Math.min(...tall) > 1;
  const stretched = [...document.querySelectorAll("body *")].filter((e) => {
    const style = getComputedStyle(e);
    if (!style.display.endsWith("flex") || style.flexWrap !== "wrap") return false;
    const last = e.lastElementChild;
    if (last === null || box(last).top < box(e.firstElementChild).bottom) return false;
    const before = box(last).top;
    const kept = e.style.alignContent;
    e.style.alignContent = "flex-start";
    const moved = Math.abs(box(last).top - before) > 1;
    e.style.alignContent = kept;
    return moved;
  }).map((e) => e.className);
  const hint = matchMedia("(pointer: fine)").matches ? [] : [...document.querySelectorAll(".hero-strip")]
    .filter((row) => row.scrollWidth > row.clientWidth + 1)
    .filter((row) => ![...row.children].some((one) => {
      const edge = row.scrollLeft > 0 ? box(row).left : box(row).right;
      return box(one).left < edge - 8 && box(one).right > edge + 8;
    }));
  const at = (id) => {
    const e = document.querySelector('[data-testid="' + id + '"]');
    return e === null ? null : Math.round(box(e).top);
  };
  return {
    small, cut, uneven, stretched, hint: hint.length,
    sideways: document.documentElement.scrollWidth > innerWidth,
    tops: { sheet: at("prey-sheet"), rows: at("party-rows"), dock: at("send-dock") },
  };
})()`;

const TROOPS = `[...document.querySelectorAll('[data-testid="slider-field"]')].map((e) => e.value).join()`;
const GUARD = `document.querySelector('${byId("send-dock")}')?.textContent ?? ""`;

const firstTrue = (order, seen) => order.every((hero, index) => seen[index] === hero);

async function seenOrder(page, slot) {
  return page.evaluate(`[...document.querySelectorAll('[data-testid^="strip-${slot}-"]')]
    .map((e) => e.dataset.testid.slice(${String(`strip-${slot}-`.length)}))`);
}

function layoutProblems({ small, cut, uneven, stretched, hint, sideways }) {
  return [
    ...(small > 0 ? [`${String(small)} médaillons sous 44 px`] : []),
    ...(cut > 0 ? [`${String(cut)} forces plus larges que leur médaillon`] : []),
    ...(uneven ? ["une rangée s'étire : ses lignes ne suivent plus l'autre"] : []),
    ...stretched.map((name) => `${name} : ses lignes s'écartent`),
    ...(hint > 0 ? ["rien ne montre que la rangée continue"] : []),
    ...(sideways ? ["la page dépasse en largeur"] : []),
  ];
}

async function openPrey(page) {
  await openMap(page);
  return touch(page, byId("cut-target-prey"));
}

async function choose(page, size) {
  if (!(await openPrey(page))) return ["la fiche de la proie ne s'ouvre pas"];
  const found = [];
  await touch(page, byId("party-third"));
  const before = await page.evaluate(LAYOUT);
  found.push(...layoutProblems(before));
  const order = await seenOrder(page, "offense");
  if (order[0] !== DUNK) found.push(`le plus fort n'est pas premier : ${order.join(" ")}`);
  await photo(page, size, `${LANG}-envoi`);
  const troops = await page.evaluate(TROOPS);
  await page.tap(strip("offense", DUNK));
  await sleep(700);
  if (!(await page.evaluate(pressed("offense", DUNK)))) found.push("un toucher ne le choisit pas");
  if ((await page.evaluate(TROOPS)) !== troops) found.push("les troupes choisies ont changé");
  if (!(await page.evaluate(whole("offense", DUNK)))) found.push("le héros choisi est coupé");
  const after = await page.evaluate(LAYOUT);
  if (JSON.stringify(after.tops) !== JSON.stringify(before.tops))
    found.push(`la fiche bouge : ${JSON.stringify([before.tops, after.tops])}`);
  if (!firstTrue(order, await seenOrder(page, "offense"))) found.push("l'ordre a changé");
  await photo(page, size, `${LANG}-envoi-choisi`);
  await touch(page, strip("offense", TIKTAALIK));
  const now = await page.evaluate(HEROES_NOW);
  if (now.offense !== TIKTAALIK || now.defense !== null)
    found.push(`prendre le défenseur : ${JSON.stringify(now)}`);
  await touch(page, strip("offense", DUNK));
  await touch(page, byId("forecast-legend"));
  await photo(page, size, `${LANG}-envoi-legende`);
  await touch(page, byId("forecast-legend"));
  await touch(page, byId("prey-send"));
  await sleep(700);
  return found;
}

async function away(page, size) {
  const found = await choose(page, null);
  await touch(page, byId("cut-target-prey"), 1);
  await sleep(500);
  const now = await page.evaluate(HEROES_NOW);
  if (now.offense !== DUNK) found.push(`le jeu a mis un autre héros : ${String(now.offense)}`);
  if (!(await page.evaluate(`document.querySelector('${strip("offense", DUNK)}').disabled`)))
    found.push("le héros parti se touche encore");
  if (!(await page.evaluate(has(byId("leader-away")))))
    found.push("le départ sans héros n'est pas dit");
  await page.evaluate(`document.querySelector('${byId("strip-offense")}').scrollLeft = 0`);
  await photo(page, size, `${LANG}-envoi-parti`);
  await touch(page, byId("prey-send"));
  await sleep(700);
  const { led } = await page.evaluate(HEROES_NOW);
  if (JSON.stringify(led) !== JSON.stringify([DUNK, null]))
    found.push(`les meneurs des deux départs : ${JSON.stringify(led)}`);
  return found;
}

async function partLocked(page, size) {
  if (!(await openPrey(page))) return ["la fiche de la proie ne s'ouvre pas"];
  const found = layoutProblems(await page.evaluate(LAYOUT));
  if (!(await page.evaluate(has(byId("party-locked"))))) found.push("rien ne dit les enfermées");
  await touch(page, strip("offense", DUNK));
  if (!(await page.evaluate(pressed("offense", DUNK)))) found.push("un toucher ne le choisit pas");
  await photo(page, size, `${LANG}-envoi-enfermees`);
  await touch(page, byId("prey-send"));
  await sleep(700);
  const { led } = await page.evaluate(HEROES_NOW);
  if (JSON.stringify(led) !== JSON.stringify([DUNK])) found.push("le groupe libre n'est pas parti");
  if (await page.evaluate(has(byId("prey-sheet")))) found.push("le départ ne ferme pas la fiche");
  return found;
}

async function allLocked(page, size) {
  if (!(await openPrey(page))) return ["la fiche de la proie ne s'ouvre pas"];
  const found = layoutProblems(await page.evaluate(LAYOUT));
  if (await page.evaluate(has(byId("strip-offense"))))
    found.push("une rangée sans personne à mener");
  if (!(await page.evaluate(`document.querySelector('${byId("prey-send")}').disabled`)))
    found.push("le bouton reste allumé");
  const why = await page.evaluate(`document.querySelector('${byId("prey-status")}')?.textContent`);
  if (!/Spl[ei]/i.test(why ?? "")) found.push(`le refus ne dit pas le bâtiment : ${String(why)}`);
  await photo(page, size, `${LANG}-envoi-tout-enferme`);
  return found;
}

async function rival(page, size) {
  await openMap(page);
  await openTool(page, "map-to-table");
  await touch(page, `${byId("cut-row-rival")}:not([data-side="ally"])`);
  await sleep(500);
  const found = layoutProblems(await page.evaluate(LAYOUT));
  if (!(await page.evaluate(has(byId("strip-offense"))))) found.push("pas de rangée");
  await photo(page, size, `${LANG}-attaque`);
  const dock = await page.evaluate(GUARD);
  await touch(page, strip("offense", DUNK));
  await sleep(700);
  if ((await page.evaluate(GUARD)) === dock) found.push("la prévision ne suit pas le héros");
  await closeSheet(page);
  return found;
}

const home = (name, check) => async (page, size) => {
  await openBuilding(page, "symbiosome");
  const found = layoutProblems(await page.evaluate(LAYOUT));
  await photo(page, size, `${LANG}-${name}`);
  await page.evaluate(`document.querySelector('.hero-team-line').scrollIntoView({ block: "end" })`);
  await page.evaluate("scrollBy(0, 80)");
  await photo(page, size, `${LANG}-${name}-bas`);
  found.push(...(await check(page, size)));
  return found;
};

async function under(page, size) {
  const found = [];
  await touch(page, strip("offense", DUNK));
  await page.evaluate(`document.querySelector('${strip("defense", "heros-archelon")}').focus()`);
  await page.press({ key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await sleep(700);
  const held = await page.evaluate("document.activeElement?.dataset.testid ?? null");
  if (held !== "strip-defense-heros-archelon") found.push(`le clavier perd sa place : ${held}`);
  const now = await page.evaluate(HEROES_NOW);
  if (now.offense !== DUNK || now.defense !== "heros-archelon")
    found.push(`les places : ${JSON.stringify(now)}`);
  await photo(page, size, `${LANG}-symbiosome-choisi`);
  return found;
}

async function legend(page, size, name) {
  const opened = await touch(page, byId("legend-open"));
  await page.evaluate(
    `document.querySelector('${byId("legend")}')?.scrollIntoView({ block: "center" })`,
  );
  await sleep(300);
  await photo(page, size, `${LANG}-${name}-legende`);
  return opened ? [] : ["le « ? » du Symbiosome manque"];
}

async function gone(page, size) {
  const found = [];
  await openPrey(page);
  await touch(page, byId("party-third"));
  await touch(page, strip("offense", DUNK));
  await touch(page, byId("prey-send"));
  await sleep(700);
  await openBuilding(page, "symbiosome");
  found.push(...layoutProblems(await page.evaluate(LAYOUT)));
  if (!(await page.evaluate(has(byId("hero-away-offense"))))) found.push("le départ n'est pas dit");
  if (!(await page.evaluate(`document.querySelector('${strip("offense", DUNK)}').disabled`)))
    found.push("le héros parti se touche encore");
  await photo(page, size, `${LANG}-meneur-parti`);
  await page.evaluate(`document.querySelector('.hero-team-line').scrollIntoView({ block: "end" })`);
  await page.evaluate("scrollBy(0, 80)");
  await photo(page, size, `${LANG}-meneur-parti-bas`);
  found.push(...(await legend(page, size, "meneur-parti")));
  if (await page.evaluate(`/Choisir|Choose/.test(document.body.innerText)`))
    found.push("« Choisir » se lit encore");
  return found;
}

const only = (offense, defense) => async (page) => {
  const seen = await page.evaluate(
    `[${has(byId("strip-offense"))}, ${has(byId("strip-defense"))}]`,
  );
  return seen[0] === offense && seen[1] === defense ? [] : [`les rangées : ${seen.join()}`];
};

const SCENES = [
  { name: "envoi", state: {}, act: choose },
  { name: "parti", state: {}, act: away },
  { name: "rival", state: {}, act: rival },
  { name: "enfermees", state: { more: LOCKED({ hunter: 30, swift: 12 }) }, act: partLocked },
  { name: "tout-enferme", state: { more: LOCKED({}) }, act: allLocked },
  { name: "symbiosome", state: {}, act: home("symbiosome", under) },
  { name: "meneur", state: {}, act: gone },
  { name: "souris", mouse: true, state: {}, act: home("souris", only(true, true)) },
  {
    name: "libre",
    state: { offense: null, defense: null },
    act: home("libre", only(true, true)),
  },
  {
    name: "seul",
    state: { owned: { [LIMULE]: 3 }, defense: null },
    act: home("seul", only(false, false)),
  },
];

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let bad = 0;
  for (const size of SIZES) {
    const browser = await open(PORT);
    for (const scene of SCENES) {
      if (ONLY !== null && !ONLY.split(",").includes(scene.name)) continue;
      const mobile = size.width < 600 && scene.mouse !== true;
      const page = await browser.page({ ...size, mobile });
      await page.call("Emulation.setTouchEmulationEnabled", { enabled: mobile, maxTouchPoints: 5 });
      const run = async () => {
        await openTrial(page, {
          base: BASE,
          tier: TIER,
          change: stateOf(scene.state),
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
