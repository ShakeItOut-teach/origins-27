const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");
const { PAGE, face, makeStates, stub } = require("./amis-serveur.cjs");
const { FROZEN, NOTE, back, byId, noteWrong } = require("./gestes.cjs");
const { NO_TUTORIAL, load, openTrial } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const LANG = process.argv[4] ?? "fr";
const ONLY = process.argv[5] ?? "";
const PORT = 9650 + (LANG === "en" ? 1 : 0);

const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
  { width: 412, height: 900 },
  { width: 1280, height: 800 },
];
const ANDROID =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";

const LOCAL = {
  ...NO_TUTORIAL,
  "o27.langue": LANG,
  "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
  "o27.carte.v1": JSON.stringify({ zone: 0, world: true }),
};

const GAME = `
  ${FROZEN}
  state.now = Date.now();
  state.worldSeed = 27;
  state.slot = 4;
  state.zone = 0;
  state.energy = 20;
  state.sorties = [];
  state.seasonStart = state.now - 11 * 86_400_000;
  state.counters.harvests = 40;
  Object.assign(state.resources, { sugar: 24_600e6, bricks: 18_900e6, proteins: 940e6 });
  for (const id of Object.keys(state.organelles)) state.organelles[id] = 7;
  for (const troop of Object.keys(state.troops)) state.troops[troop] = 40;
  state.heroes.chests = 0;
  state.heroes.arrival = 0;
  state.heroes.amber = 128;
  state.heroes.owned = {
    "heros-dunkleosteus": { level: 13, stars: 1, experience: 0 },
    "heros-limule": { level: 8, stars: 1, experience: 0 },
    "heros-ammonite": { level: 6, stars: 0, experience: 0 },
  };
  state.alliance = {
    ...{ banner: "aby", freeUntil: 0, points: 0, credits: 0, day: 0, donations: 0, helped: 0 },
    ...{ gift: false, recommended: null, syncedAt: state.now },
    tech: {
      ...{ network: 0, reserves: 0, worksites: 0, pack: 0, looting: 0, currents: 0 },
      ...{ membrane: 0, reinforcements: 0, sharedUpkeep: 0, donations: 0, helping: 0 },
    },
  };`;

async function hold(page, selector) {
  const [x, y] = await page.evaluate(`(() => {
    const box = document.querySelector('${selector}').getBoundingClientRect();
    return [box.x + box.width / 2, box.y + box.height / 2];
  })()`);
  const at = { x, y, button: "left", clickCount: 1 };
  await page.call("Input.dispatchMouseEvent", { type: "mousePressed", ...at });
  await sleep(800);
  await page.call("Input.dispatchMouseEvent", { type: "mouseReleased", ...at });
}

async function tap(page, step) {
  const isHeld = step.startsWith("hold:");
  const selector = byId(step.replace("hold:", ""));
  await page.evaluate(
    `document.querySelector('${selector}')?.scrollIntoView({ block: "center", inline: "center" })`,
  );
  await sleep(200);
  if (isHeld) await hold(page, selector);
  else if (!(await page.tap(selector))) throw new Error(`introuvable : ${selector}`);
  await sleep(1100);
}

const WALKS = [
  ["aide", ["help-open"]],
  ["organite", ["slot-vacuole", "legend-open"]],
  ["menu", ["hold:slot-nucleus"]],
  ["reglage", ["hold:slot-nucleus", "nucleus-menu-stain"]],
  ["souleve", ["hold:slot-wall"]],
  ["profil", ["account-open", "account-tab-settings", "menu-legal"]],
  ["proie", ["tab-map", "cut-target-prey"]],
  ["carte-aller", ["tab-map", "cut-legend-open", "coords-go-open"]],
  ["carte-tableau", ["tab-map", "cut-legend-open", "map-to-table"]],
  ["onglets", ["tab-evolve", "tab-stories", "tab-season"]],
  ["alliance", ["tab-alliance", "rubric-chat", "rubric-help"]],
  ["classement", ["tab-season", "ranking-loot", "ranking-duel"]],
  [
    "heros",
    [
      "slot-symbiosome",
      "hero-collection-door",
      "hero-card-heros-dunkleosteus",
      "hero-devour",
      "hero-prey-heros-limule",
    ],
  ],
];

const LOOK = `(() => ({
  open: [...document.querySelectorAll('[role=dialog], [role=menu], [data-testid="slide-sea"], [data-testid="tuto-know"], [data-testid="legend"], [data-testid="coords-go-form"], [data-testid="cut-table-back"], [data-testid="menu-back"], [data-testid="hero-back"]')]
    .map((one) => one.dataset.testid ?? one.getAttribute("role")),
  tab: document.querySelector('[data-testid^="tab-"][aria-selected="true"], [data-testid^="tab-"][aria-current]')?.dataset.testid ?? null,
  part: [...document.querySelectorAll('[data-testid="page-tabs"] [aria-selected="true"], [data-testid="sheet-tabs"] [aria-selected="true"], [data-testid^="rubric-"][aria-selected="true"], [data-testid^="rubric-"][aria-pressed="true"]')].map((one) => one.dataset.testid),
  depth: history.state,
}))()`;

async function walk(page, [name, taps], shot) {
  const lines = [];
  const say = async (what) => lines.push(`${what} ${JSON.stringify(await page.evaluate(LOOK))}`);
  await tap(page, "tab-cell");
  await say("départ");
  for (const one of taps) {
    await tap(page, one);
    await say(`toucher ${one}`);
  }
  await shot(`${name}-ouvert`);
  let note = null;
  for (let step = 1; step <= 8 && note === null; step++) {
    await back(page);
    if (!(await page.evaluate(`location.origin === ${JSON.stringify(BASE)}`)))
      throw new Error(`${name} : sorti du jeu sans prévenir au retour ${String(step)}`);
    await say(`retour ${String(step)}`);
    note = await page.evaluate(NOTE);
    if (step === 1) await shot(`${name}-retour`);
  }
  const wrong = noteWrong(note);
  if (wrong.length > 0) throw new Error(`${name} : ${wrong.join(" ; ")}`);
  if (!(await page.evaluate("document.querySelector('[role=dialog]') === null")))
    throw new Error(`${name} : une fenêtre reste ouverte`);
  return { lines, note };
}

async function reading(page, shot) {
  const height = () => page.evaluate("Math.round(scrollY)");
  const wrong = [];
  await tap(page, "tab-season");
  await tap(page, "rubric-contest");
  await tap(page, "help-open");
  await tap(page, "glyph-close");
  await page.evaluate("scrollTo(0, 900)");
  await sleep(300);
  const read = await height();
  if (read < 100) return ["la page du Concours ne défile pas assez pour l'essai"];
  await page.evaluate(
    `document.querySelector('${byId("help-open")}').focus({ preventScroll: true })`,
  );
  await page.tap(byId("help-open"));
  await sleep(900);
  await back(page);
  if ((await height()) !== read)
    wrong.push(`fiche fermée : ${String(read)} devient ${String(await height())}`);
  await page.evaluate(
    `document.querySelector('${byId("rubric-gazette")}').scrollIntoView({ block: "center" })`,
  );
  await sleep(300);
  const left = await height();
  await page.tap(byId("rubric-gazette"));
  await sleep(900);
  await back(page);
  const found = await height();
  if (found !== left) wrong.push(`rubrique d'avant : ${String(left)} devient ${String(found)}`);
  await shot("concours-relu");
  return wrong;
}

async function leaves(page, shot) {
  await tap(page, "tab-cell");
  await page.evaluate("void (window.essaiMemePage = true)");
  await back(page);
  const note = await page.evaluate(NOTE);
  const isKept = await page.evaluate("window.essaiMemePage === true");
  await shot("phrase");
  await back(page);
  await sleep(1500);
  return { note, isKept, isOut: !(await page.evaluate("window.essaiMemePage === true")) };
}

async function newPage(browser, size) {
  const mobile = size.width < 700;
  const page = await browser.page({ ...size, scale: 2, mobile });
  if (mobile) await page.call("Emulation.setUserAgentOverride", { userAgent: ANDROID });
  await page.call("Network.enable");
  await page.call("Network.setBlockedURLs", { urls: ["*supabase.co*", "*origins27.com*"] });
  return page;
}

async function pressBack(page) {
  await page.tapAt(100, 12);
  await page.evaluate("void (window.essaiMemePage = true)");
  await back(page);
  const note = await page.evaluate(NOTE);
  const isKept = await page.evaluate("window.essaiMemePage === true");
  return isKept ? noteWrong(note) : ["sorti du jeu sans prévenir"];
}

async function film(browser, size, shot) {
  const page = await newPage(browser, size);
  await page.before(`localStorage.clear(); localStorage.setItem("o27.langue", "${LANG}")`);
  await page.goto("about:blank");
  await load(page, `${BASE}/?vitesse=60`);
  await sleep(2500);
  const wrong = (await pressBack(page)).map((one) => `film : ${one}`);
  await shot(page, "film");
  await page.tap(byId("arrival-descend"));
  await sleep(600);
  await page.tap(byId("arrival-skip"));
  await sleep(900);
  if (!(await page.evaluate(`document.querySelector('${byId("opening-start")}') !== null`)))
    wrong.push("la naissance ne paraît pas");
  wrong.push(...(await pressBack(page)).map((one) => `naissance : ${one}`));
  await shot(page, "naissance");
  await page.close();
  return wrong;
}

async function served(browser, size, { name, show, address = "/", scene }) {
  const page = await newPage(browser, size);
  await page.before(stub({ lang: LANG, page: PAGE, word: null, local: NO_TUTORIAL, ...scene }));
  await page.goto("about:blank");
  await load(page, `${BASE}${address}`);
  await sleep(2500);
  const wrong = await pressBack(page);
  if (!(await page.evaluate(`document.querySelector('${byId(show)}') !== null`)))
    wrong.push(`${show} manque`);
  return { page, wrong: wrong.map((one) => `${name} : ${one}`) };
}

const fronts = (visits) => [
  {
    ...{ name: "sanction", show: "sanction" },
    scene: { visit: visits.known, told: { sanction: { id: 1, sorte: "avertissement" } } },
  },
  {
    ...{ name: "film-invite", show: "invited-by", address: "/?ami=K7PM2Q" },
    scene: { visit: visits.fresh, created: true, host: face(1) },
  },
];

async function table(page, shot) {
  await tap(page, "tab-cell");
  await tap(page, "hold:slot-nucleus");
  await tap(page, "nucleus-menu-table");
  await back(page);
  const wrong = noteWrong(await page.evaluate(NOTE));
  if (!(await page.evaluate(`document.querySelector('${byId("slide-table")}') !== null`)))
    wrong.push("le tableau manque");
  await shot("tableau");
  await tap(page, "table-to-slide");
  return wrong.map((one) => `tableau : ${one}`);
}

async function main() {
  const states = await makeStates();
  const visits = { known: states.build(9), fresh: states.build(1) };
  await states.close();
  const browser = await open(PORT);
  const wrong = [];
  try {
    for (const size of SIZES.filter(({ width }) => ONLY === "" || String(width) === ONLY)) {
      const page = await newPage(browser, size);
      const shoot = async (from, name) => {
        if (OUT === null) return;
        const file = `${LANG}-${name}-${String(size.width)}.jpg`;
        fs.writeFileSync(path.join(OUT, file), await from.shot(82));
      };
      const shot = (name) => shoot(page, name);
      const early = await film(browser, size, shoot);
      for (const one of fronts(visits)) {
        const front = await served(browser, size, one);
        early.push(...front.wrong);
        await shoot(front.page, one.name);
        await front.page.close();
      }
      wrong.push(...early.map((one) => `${String(size.width)} ${one}`));
      await openTrial(page, { base: BASE, tier: 12, change: GAME, local: LOCAL });
      for (const one of WALKS) {
        try {
          const { lines, note } = await walk(page, one, shot);
          console.log(`\n${String(size.width)} ${one[0]} : ${note.text}\n  ${lines.join("\n  ")}`);
        } catch (error) {
          console.log(`${String(size.width)} ${error.message}`);
          wrong.push(`${String(size.width)} ${error.message}`);
          await shot(`${one[0]}-echec`);
          await load(page, `${BASE}/`);
          await sleep(2500);
        }
      }
      const read = await reading(page, shot);
      wrong.push(...read.map((one) => `${String(size.width)} lecture : ${one}`));
      wrong.push(...(await table(page, shot)).map((one) => `${String(size.width)} ${one}`));
      const end = await leaves(page, shot);
      console.log(`${String(size.width)} sortie : ${JSON.stringify(end)}`);
      if (!end.isKept || !end.isOut)
        wrong.push(`${String(size.width)} : le second retour ne sort pas`);
      wrong.push(...noteWrong(end.note).map((one) => `${String(size.width)} sortie : ${one}`));
      await page.close();
    }
  } finally {
    await browser.close();
  }
  if (wrong.length > 0) throw new Error(wrong.join("\n"));
  console.log("\nTout revient en arrière, pas à pas.");
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
