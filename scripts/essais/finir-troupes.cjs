const fs = require("node:fs");
const path = require("node:path");
const { sleep } = require("../video/navigateur.cjs");
const { PAGE, makeStates, stub } = require("./amis-serveur.cjs");
const { alone, byId, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, closeWindows, load } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const LANG = process.argv[4] ?? "fr";
const ONLY = process.argv[5] ?? "";
const PORT = 9480 + (LANG === "en" ? 1 : 0);
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const MICRO = 1_000_000;
const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 1280, height: 800 },
];
const LOCAL = {
  ...NO_TUTORIAL,
  "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
  "o27.plus-loin.vu": "1",
};

const LEVELS = ["tab-evolve", "rubric-troops"];
const EVOLUTIONS = ["tab-evolve", "rubric-cell"];
const STOCK = ["tab-cell", "slot-vacuole"];
const ONE = "boost-rankResearch";
const WHOLE = "boost-whole-rankResearch";
const SAID = "boost-refused-rankResearch";
const STOCK_WHOLE = "stock-boost-whole-rankResearch";
const STOCK_SAID = "stock-refused-rankResearch";
const research = (left) => ({ rankResearch: { rank: 3, endsAt: left } });
const LONG = research(23 * HOUR + 20 * MINUTE);

const GONE = {
  fr: /cette recherche de niveau n’était plus en cours/,
  en: /that level research was no longer/,
};
const GONE_EVOLUTION = {
  fr: /cette évolution n’était plus en cours/,
  en: /that evolution was no longer/,
};
const DONE = { rankResearch: null, boostMs: 40 * HOUR };
const TOO_FEW = { fr: /ne suffisent plus/, en: /no longer have enough/ };

const SCENES = {
  "niveau-assez": { state: { ...LONG, boosts: 40 * HOUR }, has: [ONE, WHOLE] },
  "niveau-manque": { state: { ...LONG, boosts: 5 * HOUR + 5 * MINUTE }, has: [ONE, WHOLE] },
  "niveau-reste": {
    state: { ...research(40 * MINUTE), boosts: 40 * HOUR },
    ...{ has: [ONE], misses: [WHOLE] },
  },
  "niveau-vide": { state: { ...LONG, boosts: 0 }, misses: [ONE, WHOLE] },
  "niveau-palier6": { state: { ...LONG, boosts: 40 * HOUR, tier: 6 }, misses: [ONE, WHOLE] },
  "niveau-offerte": {
    ...{ state: { ...LONG, boosts: 40 * HOUR, offered: HOUR, tier: 6 }, press: "legend-open" },
    ...{ has: ["rank-running"], misses: [ONE, WHOLE] },
  },
  "niveau-palier7": {
    ...{ state: { ...LONG, boosts: 40 * HOUR, tier: 7 }, press: "legend-open" },
    ...{ has: [ONE, WHOLE], misses: ["drills"] },
    says: { fr: /Accélérateurs/, en: /Boosters/ },
  },
  "niveau-aide": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, press: "legend-open", has: [ONE] },
    says: { fr: /Accélérateurs/, en: /Boosters/ },
  },
  "niveau-attente": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, press: WHOLE, word: "attente" },
    ...{ has: ["rank-next", "rank-note"], misses: [ONE] },
  },
  "niveau-reussite": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, press: WHOLE, word: "bon" },
    ...{ has: ["rank-next", "rank-note"], misses: [ONE, SAID] },
  },
  "niveau-suivant": {
    ...{ state: { ...LONG, boosts: 40 * HOUR, level: 12, rich: true }, press: WHOLE },
    ...{ has: ["rank-next", "rank-note"], misses: [ONE, SAID], lit: "rank-research-go" },
  },
  "niveau-refus": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, press: WHOLE, word: "refus" },
    ...{ has: [ONE, WHOLE, SAID], misses: ["rank-note"], says: TOO_FEW },
  },
  "niveau-refus-fini": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, press: WHOLE, word: "refus", says: GONE },
    ...{ error: "nothingToBoost", late: { ...DONE, troopRank: 3 } },
    ...{ look: SAID, has: ["rank-next", "rank-note", SAID], misses: [ONE, WHOLE] },
  },
  "niveau-refus-lance": {
    ...{ state: { ...LONG, boosts: 40 * HOUR, level: 12, rich: true }, press: WHOLE },
    ...{ word: "refus", error: "nothingToBoost", late: { ...DONE, troopRank: 3 }, says: GONE },
    then: { press: "rank-research-go", order: { type: "researchRank" }, focus: "rank-research" },
    ...{ has: ["rank-running", ONE], misses: ["rank-next", SAID] },
  },
  "niveau-panne": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, press: WHOLE, word: "panne", misses: [ONE] },
  },
  "evolution-assez": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, open: EVOLUTIONS, root: "evolutions" },
    has: ["boost-research", "boost-whole-research"],
  },
  "evolution-refus": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, open: EVOLUTIONS, root: "evolutions" },
    ...{
      press: "boost-whole-research",
      look: "boost-refused-research",
      word: "refus",
      says: TOO_FEW,
    },
    ...{ has: ["boost-whole-research", "boost-refused-research"], misses: ["evolution-note"] },
  },
  "evolution-refus-lance": {
    ...{ state: { ...LONG, boosts: 40 * HOUR, level: 12, rich: true }, open: EVOLUTIONS },
    ...{ root: "evolutions", press: "boost-whole-research", word: "refus", says: GONE_EVOLUTION },
    ...{ error: "nothingToBoost", late: { research: null }, look: "boost-research" },
    then: { press: "express-venom", order: { type: "research", evolution: "venom" } },
    ...{ has: ["research", "boost-research"], misses: ["boost-refused-research"] },
  },
  "stock-assez": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, open: STOCK, root: "stock-boosts" },
    has: ["stock-boost-rankResearch", "stock-boost-whole-rankResearch"],
  },
  "stock-offerte": {
    ...{ state: { ...LONG, boosts: 40 * HOUR, offered: HOUR, tier: 6 }, open: STOCK },
    ...{ root: "stock-body", has: ["stock-empty"] },
    misses: ["stock-boosts", "stock-boost-construction", "stock-boost-rankResearch"],
  },
  "stock-rien": {
    ...{ state: { rankResearch: null, boosts: 40 * HOUR }, open: STOCK, root: "stock-boosts" },
    ...{ has: ["stock-boost-rankResearch"], misses: ["stock-boost-whole-rankResearch"] },
    says: { fr: /Aucune recherche de niveau/, en: /No level research/ },
  },
  "stock-tous": {
    ...{ state: { rankResearch: null, troopRank: 5, boosts: 40 * HOUR }, open: STOCK },
    ...{ root: "stock-boosts", misses: ["stock-boost-rankResearch"] },
  },
  "stock-refus": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, open: STOCK, root: "stock-boosts" },
    ...{ press: STOCK_WHOLE, word: "refus", says: TOO_FEW },
    has: [STOCK_WHOLE, STOCK_SAID],
  },
  "stock-refus-fini": {
    state: { rankResearch: { rank: 5, endsAt: 3 * HOUR }, troopRank: 4, boosts: 40 * HOUR },
    ...{ open: STOCK, root: "stock-boosts", press: STOCK_WHOLE, word: "refus", says: GONE },
    ...{ error: "nothingToBoost", late: { ...DONE, troopRank: 5 } },
    ...{ has: [STOCK_SAID], misses: ["stock-boost-rankResearch", STOCK_WHOLE] },
  },
  "stock-refus-vide": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, open: STOCK, root: "stock-body" },
    ...{ press: STOCK_WHOLE, word: "refus", late: { boostMs: 0 }, says: TOO_FEW },
    ...{ has: ["stock-empty", STOCK_SAID], misses: ["stock-boosts", STOCK_WHOLE] },
  },
};

const ORDERS = `(() => {
  const real = window.fetch.bind(window);
  window.fetch = (input, init) => {
    if (!/jeu\\/ordre$/.test(String(input?.url ?? input))) return real(input, init);
    const { word, after, error, then } = window.__monde.word;
    if (then !== undefined) window.__monde.word = then;
    const json = (body, status = 200) =>
      Promise.resolve(new Response(JSON.stringify(body), { status }));
    if (word === "attente") return new Promise(() => undefined);
    if (word === "panne") return json({}, 500);
    if (word === "refus") return json({ ...after, outcome: { ok: false, error } });
    return json({ ...after, outcome: { ok: true } });
  };
})();`;

const LAYOUT = (root) => `(() => {
  const found = [];
  if (document.documentElement.scrollWidth > innerWidth) found.push("la page déborde");
  const held = document.querySelector('${byId(root)}');
  if (held === null) return ["${root} manque"];
  const box = (one) => one.getBoundingClientRect();
  for (const one of held.querySelectorAll("button, p")) {
    const name = one.dataset.testid ?? one.className;
    if (box(one).width === 0) continue;
    if (box(one).right > box(held).right + 0.5) found.push(name + " déborde");
    if (one.tagName !== "BUTTON" || one.classList.contains("link-button")) continue;
    if (box(one).height < 43.5) found.push(name + " : " + String(box(one).height) + " px");
    if (one.scrollWidth > one.clientWidth + 1) found.push(name + " coupé");
  }
  return found;
})()`;

const lookup = (id) => `document.querySelector('${byId(id)}')`;

const place = (id) =>
  `(() => { const box = document.querySelector('${byId(id)}')?.getBoundingClientRect();
    return box === undefined ? null : [box.top, box.bottom, box.left, box.right].map(Math.round); })()`;

const purse = (sugar, bricks, proteins) => ({
  sugar: sugar * MICRO,
  bricks: bricks * MICRO,
  proteins: proteins * MICRO,
});

function visitOf({ core, build }, scene) {
  const {
    boosts,
    offered = 0,
    tier = 8,
    rankResearch,
    troopRank = 2,
    level = 8,
    rich = false,
  } = scene;
  const { state } = build(tier);
  const { now } = state;
  const organelles = Object.fromEntries(Object.keys(state.organelles).map((id) => [id, level]));
  const made = {
    ...state,
    ...(tier < 8 && { seasonStart: now - (tier < 7 ? 50 : 80) * HOUR }),
    ...{
      organelles,
      boostMs: boosts,
      startBoostMs: offered,
      troopRank,
      chests: [],
      nextRaidAt: null,
    },
    resources: rich ? purse(20_000, 20_000, 2000) : purse(9000, 9000, 900),
    rankResearch: rankResearch && { ...rankResearch, endsAt: now + rankResearch.endsAt },
    research:
      tier < 7 ? null : { evolution: "venom", toLevel: 2, endsAt: now + 3 * HOUR + 20 * MINUTE },
  };
  return { state: made, absence: core.summarizeAbsence(made, made) };
}

function answered(core, { state }, { word = "bon", late }) {
  if (word !== "bon") return { state: { ...state, ...late } };
  return ordered(core, state, core.boostChoices(state, "rankResearch").at(-1)?.order);
}

function ordered(core, state, order) {
  const step = order === undefined ? { ok: false } : core.applyOrder(state, order, state.now);
  return { state: step.ok ? step.state : state };
}

async function launch(page, { says, then }, center) {
  const text = await page.evaluate("document.body.innerText");
  await center(then.press);
  await page.tap(byId(then.press));
  await sleep(1200);
  const after = await page.evaluate("document.body.innerText");
  const held = await page.evaluate("document.activeElement?.dataset.testid ?? null");
  return [
    ...(says[LANG].test(text) ? [] : [`absent avant de lancer : ${String(says[LANG])}`]),
    ...(says[LANG].test(after) ? [`encore là : ${String(says[LANG])}`] : []),
    ...(then.focus === undefined || held === then.focus ? [] : [`focus sur ${String(held)}`]),
  ];
}

async function play(page, scene, visit, { after, then }) {
  await page.call("Network.enable");
  await page.call("Network.setBlockedURLs", { urls: ["*supabase.co*", "*origins27.com*"] });
  await page.before(
    stub({
      ...{ lang: LANG, visit, page: PAGE, local: LOCAL, told: {} },
      word: { word: scene.word ?? "bon", after, error: scene.error ?? "noBoost", then },
    }),
  );
  await page.before(ORDERS);
  await load(page, `${BASE}/`);
  await sleep(2500);
  await closeWindows(page);
  for (const id of scene.open ?? LEVELS) await touch(page, byId(id));
  await sleep(700);
  const center = (id) =>
    page.evaluate(`document.querySelector('${byId(id)}')?.scrollIntoView({ block: "center" })`);
  await center(scene.root ?? "rank-research");
  const { press } = scene;
  if (press !== undefined) await center(press);
  const from = press === WHOLE ? await page.evaluate(place(WHOLE)) : null;
  if (press !== undefined) await page.tap(byId(press));
  await sleep(1200);
  if ((scene.open ?? LEVELS) !== STOCK) await closeWindows(page);
  const go = await page.evaluate(place("rank-research-go"));
  const launched = scene.then === undefined ? [] : await launch(page, scene, center);
  await center(press === "legend-open" ? "legend" : (scene.look ?? scene.root ?? "rank-research"));
  await sleep(200);
  const under =
    from !== null && go !== null && go[0] < from[1] && from[0] < go[1] && go[2] < from[3];
  if (under) launched.push("« Rechercher » arrive sous le doigt qui a touché « Finir »");
  return launched;
}

async function check(page, scene) {
  const found = await page.evaluate(LAYOUT(scene.root ?? "rank-research"));
  const has = (id) => page.evaluate(`document.querySelector('${byId(id)}') !== null`);
  for (const id of scene.has ?? []) if (!(await has(id))) found.push(`${id} manque`);
  for (const id of scene.misses ?? []) if (await has(id)) found.push(`${id} est là`);
  if (scene.lit !== undefined && (await page.evaluate(`${lookup(scene.lit)}?.disabled`)) !== false)
    found.push(`${scene.lit} est éteint`);
  const text = await page.evaluate("document.body.innerText");
  if (scene.says !== undefined && scene.then === undefined && !scene.says[LANG].test(text))
    found.push(`absent : ${String(scene.says[LANG])}`);
  return found;
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  const states = await makeStates();
  const core = await states.load("@o27/core");
  const names = Object.keys(SCENES).filter((name) => name.includes(ONLY));
  const visits = new Map(
    names.map((name) => {
      const visit = visitOf({ core, build: states.build }, SCENES[name].state);
      const after = answered(core, visit, SCENES[name]);
      const { then } = SCENES[name];
      const next = then && { word: "bon", after: ordered(core, after.state, then.order) };
      return [name, { visit, after, then: next }];
    }),
  );
  await states.close();
  let wrong = 0;
  await alone(PORT, async (browser) => {
    for (const name of names)
      for (const size of SIZES) {
        const mobile = size.width < 600;
        const page = await browser.page({ ...size, scale: mobile ? 2 : 1, mobile });
        const { visit, ...replies } = visits.get(name);
        const found = await play(page, SCENES[name], visit, replies);
        found.push(...(await check(page, SCENES[name])));
        await shoot(page, OUT === null ? null : path.resolve(OUT), size, `${LANG}-${name}`);
        console.log(`${found.length === 0 ? "bon  " : "ÉCART"} ${LANG} ${name} ${size.width}`);
        for (const one of found) console.log(`      ${one}`);
        wrong += found.length;
        await page.close();
      }
  });
  console.log(`${String(names.length)} états, ${String(wrong)} écart(s)`);
  process.exit(wrong === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
