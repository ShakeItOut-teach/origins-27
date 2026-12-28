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
const research = (left) => ({ rankResearch: { rank: 3, endsAt: left } });
const LONG = research(23 * HOUR + 20 * MINUTE);

const SCENES = {
  "niveau-assez": { state: { ...LONG, boosts: 40 * HOUR }, has: [ONE, WHOLE] },
  "niveau-manque": { state: { ...LONG, boosts: 5 * HOUR + 5 * MINUTE }, has: [ONE, WHOLE] },
  "niveau-reste": {
    state: { ...research(40 * MINUTE), boosts: 40 * HOUR },
    ...{ has: [ONE], misses: [WHOLE] },
  },
  "niveau-vide": { state: { ...LONG, boosts: 0 }, misses: [ONE, WHOLE] },
  "niveau-palier6": { state: { ...LONG, boosts: 40 * HOUR, tier: 6 }, misses: [ONE, WHOLE] },
  "niveau-aide": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, press: ["legend-open"], has: [ONE] },
    says: { fr: /Accélérateurs/, en: /Boosters/ },
  },
  "niveau-attente": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, press: [WHOLE], word: "attente" },
    ...{ has: ["rank-next"], misses: [ONE] },
  },
  "niveau-reussite": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, press: [WHOLE], word: "bon" },
    ...{ has: ["rank-next"], misses: [ONE, SAID] },
  },
  "niveau-refus": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, press: [WHOLE], word: "refus" },
    ...{ has: [ONE, WHOLE, SAID] },
    says: { fr: /ne suffisent plus/, en: /no longer have enough/ },
  },
  "niveau-panne": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, press: [WHOLE], word: "panne", misses: [ONE] },
  },
  "evolution-assez": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, open: EVOLUTIONS, root: "evolutions" },
    has: ["boost-research", "boost-whole-research"],
  },
  "stock-assez": {
    ...{ state: { ...LONG, boosts: 40 * HOUR }, open: STOCK, root: "stock-boosts" },
    has: ["stock-boost-rankResearch", "stock-boost-whole-rankResearch"],
  },
  "stock-rien": {
    ...{ state: { rankResearch: null, boosts: 40 * HOUR }, open: STOCK, root: "stock-boosts" },
    ...{ has: ["stock-boost-rankResearch"], misses: ["stock-boost-whole-rankResearch"] },
  },
  "stock-tous": {
    ...{ state: { rankResearch: null, troopRank: 5, boosts: 40 * HOUR }, open: STOCK },
    ...{ root: "stock-boosts", misses: ["stock-boost-rankResearch"] },
  },
};

const ORDERS = `(() => {
  const real = window.fetch.bind(window);
  window.fetch = (input, init) => {
    if (!/jeu\\/ordre$/.test(String(input?.url ?? input))) return real(input, init);
    const { word, after } = window.__monde.word;
    const json = (body, status = 200) =>
      Promise.resolve(new Response(JSON.stringify(body), { status }));
    if (word === "attente") return new Promise(() => undefined);
    if (word === "panne") return json({}, 500);
    if (word === "refus") return json({ ...after, outcome: { ok: false, error: "noBoost" } });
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

const place = (id) =>
  `(() => { const box = document.querySelector('${byId(id)}')?.getBoundingClientRect();
    return box === undefined ? null : [box.top, box.bottom, box.left, box.right].map(Math.round); })()`;

function visitOf({ core, build }, { boosts, tier = 8, rankResearch, troopRank = 2 }) {
  const { state } = build(tier);
  const { now } = state;
  const organelles = Object.fromEntries(Object.keys(state.organelles).map((id) => [id, 8]));
  const made = {
    ...state,
    ...(tier < 7 && { seasonStart: now - 50 * HOUR }),
    ...{ organelles, boostMs: boosts, troopRank, chests: [], nextRaidAt: null },
    resources: { sugar: 9000 * MICRO, bricks: 9000 * MICRO, proteins: 900 * MICRO },
    rankResearch: rankResearch && { ...rankResearch, endsAt: now + rankResearch.endsAt },
    research:
      tier < 7 ? null : { evolution: "venom", toLevel: 2, endsAt: now + 3 * HOUR + 20 * MINUTE },
  };
  return { state: made, absence: core.summarizeAbsence(made, made) };
}

function answered(core, { state }, word) {
  if (word !== "bon") return { state };
  const order = core.boostChoices(state, "rankResearch").at(-1)?.order;
  const step = order === undefined ? { ok: false } : core.applyOrder(state, order, state.now);
  return { state: step.ok ? step.state : state };
}

async function play(page, scene, visit, after) {
  await page.call("Network.enable");
  await page.call("Network.setBlockedURLs", { urls: ["*supabase.co*", "*origins27.com*"] });
  await page.before(
    stub({
      ...{ lang: LANG, visit, page: PAGE, local: LOCAL, told: {} },
      word: { word: scene.word ?? "bon", after },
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
  const [last] = (scene.press ?? []).slice(-1);
  const from = last === WHOLE ? await page.evaluate(place(WHOLE)) : null;
  for (const id of scene.press ?? []) await page.tap(byId(id));
  await sleep(1200);
  if ((scene.open ?? LEVELS) !== STOCK) await closeWindows(page);
  const go = await page.evaluate(place("rank-research-go"));
  await center(last === "legend-open" ? "legend" : (scene.root ?? "rank-research"));
  await sleep(200);
  const under =
    from !== null && go !== null && go[0] < from[1] && from[0] < go[1] && go[2] < from[3];
  return under ? ["« Rechercher » arrive sous le doigt qui a touché « Finir »"] : [];
}

async function check(page, scene) {
  const found = await page.evaluate(LAYOUT(scene.root ?? "rank-research"));
  const has = (id) => page.evaluate(`document.querySelector('${byId(id)}') !== null`);
  for (const id of scene.has ?? []) if (!(await has(id))) found.push(`${id} manque`);
  for (const id of scene.misses ?? []) if (await has(id)) found.push(`${id} est là`);
  const text = await page.evaluate("document.body.innerText");
  if (scene.says !== undefined && !scene.says[LANG].test(text))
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
      return [name, { visit, after: answered(core, visit, SCENES[name].word) }];
    }),
  );
  await states.close();
  let wrong = 0;
  await alone(PORT, async (browser) => {
    for (const name of names)
      for (const size of SIZES) {
        const mobile = size.width < 600;
        const page = await browser.page({ ...size, scale: mobile ? 2 : 1, mobile });
        const { visit, after } = visits.get(name);
        const found = await play(page, SCENES[name], visit, after);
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
