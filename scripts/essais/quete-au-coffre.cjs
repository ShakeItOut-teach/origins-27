const fs = require("node:fs");
const { open, sleep } = require("../video/navigateur.cjs");
const { byId, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, load, openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const LANG = process.argv[4] ?? "fr";
const ONLY = process.argv[5] ?? null;
const PORT = 9590 + (LANG === "en" ? 1 : 0);
const TIER = 12;
const KEY = "o27.quete-coffre.v1";
const SAVE = "o27.partie-essai.v1";

const SIZES = [
  { width: 375, height: 667 },
  { width: 412, height: 900 },
  { width: 1280, height: 800 },
];

const LOCAL = {
  ...NO_TUTORIAL,
  "o27.langue": LANG,
  "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
  "o27.plus-loin.vu": "1",
  [KEY]: JSON.stringify({ on: false }),
};

const QUIET = `
  localStorage.removeItem("o27.essai.horloge");
  state.now = Date.now();
  state.worldSeed = 27;
  state.slot = 4;
  state.alliance = {
    ...{ banner: "nox", freeUntil: state.now - 1000, points: 0, credits: 0, day: 12 },
    ...{ donations: 0, donationCredits: 0, helped: 0, gift: false, recommended: "network", syncedAt: state.now },
    tech: { network: 0, reserves: 0, worksites: 0, pack: 0, looting: 0, currents: 0, membrane: 0, reinforcements: 0, sharedUpkeep: 0, donations: 0, helping: 0 },
  };
  state.sorties = [];
  state.construction = null;
  state.counters.harvests = 40;
  state.mutations = ["swiftCilia", "thickWall"];
  state.seasonStart = state.now - 11 * 86_400_000 - 36_000_000;
  for (const id of Object.keys(state.organelles)) state.organelles[id] = 7;
  Object.assign(state.organelles, { nursery: 6, symbiosome: 5, vacuole: 16 });
  state.heroes.chests = 0;
  state.heroes.arrival = 0;
  state.heroes.owned = { "heros-limule": { level: 3, stars: 1, experience: 0 } };
  state.quests = { day: 12, items: [
    { id: "winHunts", target: 3, progress: 1, challenge: false, claimed: false },
    { id: "trainCells", target: 20, progress: 4, challenge: false, claimed: false },
    { id: "expeditions", target: 3, progress: 0, challenge: false, claimed: false },
    { id: "build", target: 1, progress: 0, challenge: false, claimed: false },
    { id: "spyRival", target: 2, progress: 0, challenge: false, claimed: false },
    { id: "challengeHunts", target: 6, progress: 1, challenge: true, claimed: false },
  ] };`;

const has = (id) => `document.querySelector('${byId(id)}') !== null`;
const HERE = `(() => ({
  chests: document.querySelector('${byId("quests")}') !== null,
  focus: document.activeElement?.dataset.testid ?? null,
  windows: document.querySelectorAll(".veil").length,
  sideways: document.documentElement.scrollWidth > innerWidth,
}))()`;
const inSight = (id) => `(() => {
  const box = document.querySelector('${byId(id)}')?.getBoundingClientRect();
  const bar = document.querySelector('${byId("tabbar")}')?.getBoundingClientRect();
  return box !== undefined && box.top >= 0 && box.bottom <= (bar?.top > innerHeight / 2 ? bar.top : innerHeight);
})()`;
const memory = `JSON.parse(localStorage.getItem("${KEY}") ?? "null")`;

async function restart(page, { trip, finished = [], building = null }) {
  await page.evaluate(`(() => {
    const state = JSON.parse(localStorage.getItem("${SAVE}"));
    state.now = Date.now();
    for (const index of ${JSON.stringify(finished)})
      state.quests.items[index].progress = state.quests.items[index].target;
    if (${String(building)} !== null) state.construction = {
      organelle: "mitochondrion", toLevel: 8, endsAt: state.now + ${String(building)},
      durationMs: ${String(building)}, helped: true,
    };
    sessionStorage.setItem("essai-partie", JSON.stringify(state));
    sessionStorage.setItem("essai-voyage", JSON.stringify(${JSON.stringify(trip)}));
  })()`);
  await load(page, `${BASE}/`);
}

const SWAP = `(() => {
  const kept = sessionStorage.getItem("essai-partie");
  if (kept === null) return;
  sessionStorage.removeItem("essai-partie");
  localStorage.setItem("${SAVE}", kept);
  const trip = sessionStorage.getItem("essai-voyage");
  if (trip === "null") localStorage.removeItem("${KEY}");
  else localStorage.setItem("${KEY}", trip);
})();`;

const photo = (page, size, name) => shoot(page, OUT, size, `${LANG}-${name}`);
const settle = () => sleep(2600);

async function before(page, size) {
  await restart(page, { trip: { on: false }, finished: [3] });
  await settle();
  await photo(page, size, "avant-quete-finie");
  await openSettings(page);
  await photo(page, size, "avant-reglages");
  return [];
}

async function openSettings(page) {
  await touch(page, byId("account-open"));
  await touch(page, byId("account-tab-settings"));
  await sleep(500);
}

const ranks = (led) => led.map((name) => name.split("/")[1]).join();
const problem = (bad, text) => (bad ? [text] : []);

async function arrivedAt(page, id) {
  const now = await page.evaluate(HERE);
  return [
    ...problem(!now.chests, "le joueur n'est pas mené à la page des coffres"),
    ...problem(now.focus !== id, `le coffre n'est pas visé : ${String(now.focus)}`),
    ...problem(!(await page.evaluate(inSight(id))), "le coffre n'est pas à l'écran"),
    ...problem(now.windows > 0, "une fenêtre s'est ouverte toute seule"),
    ...problem(now.sideways, "la page dépasse en largeur"),
  ];
}

async function arrival(page, size) {
  await restart(page, { trip: null, finished: [3] });
  await sleep(4200);
  const found = await arrivedAt(page, "claim-3");
  await photo(page, size, "arrivee-au-coffre");
  const { led, on, opened } = await page.evaluate(memory);
  found.push(...problem(!on || opened !== 0 || ranks(led) !== "3", `gardé : ${String(led)}`));
  await page.tap(byId("tab-map"));
  await sleep(4000);
  const back = await page.evaluate(HERE);
  return [...found, ...problem(back.chests, "ramené deux fois pour le même coffre")];
}

async function several(page) {
  await restart(page, { trip: null, finished: [1, 3, 5] });
  await sleep(4200);
  const found = await arrivedAt(page, "claim-1");
  const { led } = await page.evaluate(memory);
  return [...found, ...problem(ranks(led) !== "1,3,5", `un seul voyage : ${String(led)}`)];
}

const CLOSE_SCENE = `(() => {
  const stage = document.querySelector(".veil");
  if (stage === null) return false;
  const next = [...stage.querySelectorAll("button")].find((one) => /Continuer|Continue/.test(one.textContent));
  (next ?? stage.querySelector('[data-testid="glyph-close"]'))?.click();
  return true;
})()`;

async function third(page, size) {
  await restart(page, { trip: { on: true, opened: 2 }, finished: [3] });
  await sleep(4200);
  const found = await arrivedAt(page, "claim-3");
  await page.tap(byId("claim-3"));
  await sleep(700);
  await photo(page, size, "coffre-ouvert");
  for (let turn = 0; turn < 12 && !(await page.evaluate(has("quest-trip-note"))); turn++) {
    await page.evaluate(CLOSE_SCENE);
    await sleep(700);
  }
  if (!(await page.evaluate(has("quest-trip-note")))) return [...found, "pas d'explication"];
  await sleep(500);
  await photo(page, size, "troisieme-coffre");
  const note = await page.evaluate(`(() => {
    const text = document.querySelector('${byId("quest-trip-note")} p');
    const small = [...document.querySelectorAll('${byId("quest-trip-note")} button')]
      .filter((one) => one.getBoundingClientRect().height < 43.5).length;
    return {
      lines: Math.round(text.getBoundingClientRect().height / parseFloat(getComputedStyle(text).lineHeight)),
      small,
    };
  })()`);
  found.push(...problem(note.lines > 2, `${String(note.lines)} lignes`));
  found.push(...problem(note.small > 0, "un bouton sous 44 px"));
  await page.tap(byId("quest-trip-stop"));
  await sleep(600);
  const kept = await page.evaluate(memory);
  found.push(...problem(await page.evaluate(has("quest-trip-note")), "la fenêtre reste"));
  found.push(...problem(kept.on || !kept.told || kept.opened !== 3, JSON.stringify(kept)));
  return found;
}

async function legend(page) {
  await restart(page, { trip: null, finished: [3] });
  await page.tap(byId("tab-map"));
  await sleep(700);
  await page.tap(byId("cut-legend-open"));
  await sleep(2600);
  const open = await page.evaluate(has("cut-legend-panel"));
  const found = problem(!open, "la légende de la carte ne s'ouvre pas");
  found.push(...problem((await page.evaluate(HERE)).chests, "l'aide ouverte n'est pas respectée"));
  await page.tap(byId("tab-stories"));
  await sleep(3000);
  return [...found, ...(await arrivedAt(page, "claim-3"))];
}

async function settings(page, size) {
  await restart(page, { trip: null });
  await settle();
  await openSettings(page);
  await page.evaluate(`document.querySelector('${byId("menu-quest-trip")}').focus()`);
  const pressed = `document.querySelector('${byId("menu-quest-trip")}').ariaPressed`;
  const found = problem((await page.evaluate(pressed)) !== "true", "coupé au départ");
  await photo(page, size, "reglage-allume");
  await page.press({ key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await sleep(400);
  found.push(...problem((await page.evaluate(pressed)) !== "false", "le clavier ne le coupe pas"));
  await photo(page, size, "reglage-coupe");
  await restart(page, { trip: { on: false }, finished: [3] });
  await sleep(4200);
  const now = await page.evaluate(HERE);
  return [...found, ...problem(now.chests, "mené malgré le réglage coupé")];
}

async function waits(page, size) {
  await restart(page, { trip: null, building: 5500 * 60 });
  for (let tries = 0; tries < 60; tries += 1) {
    if (await page.evaluate(has("slot-mitochondrion"))) break;
    await sleep(250);
  }
  await sleep(1500);
  await page.evaluate(`document.querySelector('${byId("slot-mitochondrion")}')?.click()`);
  await sleep(6500);
  const done = await page.evaluate(
    `JSON.parse(localStorage.getItem("${SAVE}")).quests.items[3].progress`,
  );
  const now = await page.evaluate(HERE);
  const found = problem(now.chests || now.windows === 0, "la fiche ouverte n'est pas respectée");
  await photo(page, size, "attend-la-fiche");
  await page.tap(`[role="dialog"] ${byId("glyph-close")}`);
  await sleep(3600);
  found.push(...(await arrivedAt(page, "claim-3")));
  await photo(page, size, "attend-puis-mene");
  return [...found, ...problem(done === 0, "la quête n'était pas finie pendant l'attente")];
}

const SCENES = [
  { name: "avant", act: before, asked: true },
  { name: "arrivee", act: arrival },
  { name: "ensemble", act: several },
  { name: "troisieme", act: third },
  { name: "legende", act: legend },
  { name: "reglage", act: settings },
  { name: "attente", act: waits },
];

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let bad = 0;
  for (const size of SIZES) {
    const browser = await open(PORT);
    try {
      for (const scene of SCENES) {
        const chosen = ONLY === null ? !scene.asked : ONLY.split(",").includes(scene.name);
        if (!chosen) continue;
        const page = await browser.page({ ...size, mobile: size.width < 600 });
        const run = async () => {
          await openTrial(page, { base: BASE, tier: TIER, change: QUIET, local: LOCAL });
          await page.before(SWAP);
          return [...(await tierProblems(page, TIER)), ...(await scene.act(page, size))];
        };
        const problems = await run().catch((error) => [String(error)]);
        bad += problems.length;
        console.log(
          `${problems.length === 0 ? "bon  " : "PANNE"} ${LANG} ${String(size.width)}x${String(size.height)} ${scene.name}`,
        );
        for (const problem of problems) console.log(`      ${problem}`);
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
  process.exitCode = bad === 0 ? 0 : 1;
}

void main();
