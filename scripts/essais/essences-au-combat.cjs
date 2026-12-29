const fs = require("node:fs");
const path = require("node:path");
const { sleep } = require("../video/navigateur.cjs");
const { PAGE, SLOTS, friend, makeStates, stub } = require("./amis-serveur.cjs");
const { alone, byId, count, reveal, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, closeWindows, load } = require("./partie.cjs");

const [BASE = "http://127.0.0.1:5173", OUT = "-", LANG = "fr", ONLY = "tout", SIZE = "tout"] =
  process.argv.slice(2);
const LANGS = ["fr", "en"];
const HOUR = 3_600_000;
const MICRO = 1_000_000;
const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 412, height: 900 },
  { width: 1280, height: 800 },
];
const PORT =
  9520 + 5 * LANGS.indexOf(LANG) + SIZES.findIndex(({ width }) => String(width) === SIZE) + 1;
const LOCAL = {
  ...NO_TUTORIAL,
  "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
  "o27.plus-loin.vu": "1",
};

const HERO = "heros-mosasaure";
const OTHER = "heros-ichtyosaure";
const UNFOUND = "heros-liopleurodon";
const MYTHIC = "heros-megalodon";
const HOME = ["tab-cell", "slot-symbiosome"];
const GRID = [...HOME, "hero-collection-door"];
const sheetOf = (hero) => [...GRID, `hero-card-${hero}`];
const REPORT = ["tab-stories", "rubric-reports", "journal-battle"];
const RIVALS = ["tab-stories", "rubric-rivals"];
const CHESTS = ".hero-sheet .hero-actions > .button:last-of-type";
const NARROW = { width: 360, height: 640, keyboard: 260 };
const FRIEND = ["account-open", "account-tab-friends", "friends-all", "friend-row-1"];

const followed = (hero, more = {}) => ({ followed: hero, waiting: 0, ...more });
const NONE = followed(null);
const WAITS = followed(null, { waiting: 6 });
const HAPPY = { fr: /Vos combats lui donnent des essences/, en: /Your fights give this hero/ };

const SCENES = {
  "choix-attend": { essences: WAITS, open: HOME, has: ["follow-dot"] },
  "choix-attend-grille": {
    ...{ essences: WAITS, open: GRID, has: ["follow-line"], misses: ["follow-dot"] },
    says: { fr: /6 essences attendent/, en: /6 essences are waiting/ },
  },
  "choix-attend-fiche": {
    ...{ essences: WAITS, open: sheetOf(OTHER), has: ["hero-follow", "follow-dot"] },
    still: "hero-follow",
  },
  "rien-avant-le-jour": {
    ...{ essences: WAITS, tier: 7, day: 4, open: sheetOf(OTHER) },
    misses: ["hero-follow", "follow-dot", "hero-followed"],
  },
  fiche: { essences: NONE, open: sheetOf(HERO), has: ["hero-follow"], misses: ["follow-dot"] },
  "fiche-suivi": {
    ...{ essences: followed(HERO), open: sheetOf(HERO) },
    ...{ has: ["hero-followed"], misses: ["hero-follow", "follow-dot"] },
  },
  "fiche-a-trouver": {
    ...{ essences: NONE, open: sheetOf(UNFOUND), has: ["hero-follow"], look: "hero-follow" },
  },
  "aide-suivi": {
    essences: followed(HERO, { today: { revenge: 1, newFoe: 1 } }),
    ...{ open: [...sheetOf(HERO), "legend-open"], has: ["essence-ways"], seen: "essence-ways" },
    says: HAPPY,
  },
  "aide-mythique": {
    ...{ essences: NONE, open: [...sheetOf(MYTHIC), "legend-open"], look: "essence-no" },
    ...{ has: ["essence-no"], misses: ["hero-follow", "essence-ways"] },
    says: { fr: /Un Mythique ne se suit pas/, en: /A Mythic cannot be followed/ },
  },
  grille: { essences: followed(HERO), open: GRID, has: ["hero-card-followed"] },
  "ordre-attente": {
    ...{ essences: WAITS, open: sheetOf(OTHER), press: "hero-follow", word: "attente" },
    ...{ has: ["hero-followed"], misses: ["follow-dot"] },
  },
  "ordre-bon": {
    ...{
      essences: WAITS,
      open: sheetOf(OTHER),
      press: "hero-follow",
      word: "bon",
      focus: "hero-followed",
      still: "hero-follow",
      stays: "hero-followed",
    },
    ...{ has: ["hero-followed"], misses: ["hero-follow", "follow-refused"] },
  },
  "ordre-refus": {
    also: NARROW,
    ...{
      essences: WAITS,
      open: sheetOf(OTHER),
      press: "hero-follow",
      word: "refus",
      focus: "hero-follow",
      still: "hero-follow",
      seen: "follow-refused",
    },
    ...{ has: ["hero-follow", "follow-refused"], misses: ["hero-followed"] },
  },
  "ordre-panne": {
    ...{ essences: WAITS, open: sheetOf(OTHER), press: "hero-follow", word: "panne" },
    has: ["hero-followed"],
  },
  "ordre-refus-rempli": {
    also: NARROW,
    ...{ essences: WAITS, open: sheetOf(OTHER), press: "hero-follow", word: "refus", fills: true },
    ...{ focus: "follow-refused", has: ["follow-refused"], misses: ["hero-follow"] },
    seen: "follow-refused",
    says: { fr: /de quoi gagner toutes ses étoiles/, en: /enough for all its stars/ },
  },
  "a-trouver-suivi": {
    ...{ essences: WAITS, open: sheetOf(UNFOUND), chosen: UNFOUND, press: "hero-follow" },
    ...{ word: "bon", focus: "hero-followed", still: "hero-follow", stays: "hero-followed" },
    ...{ firm: CHESTS, has: ["hero-followed"], misses: ["hero-follow"] },
  },
  "a-trouver-refus": {
    also: NARROW,
    ...{ essences: WAITS, open: sheetOf(UNFOUND), chosen: UNFOUND, press: "hero-follow" },
    ...{ word: "refus", focus: "hero-follow", still: "hero-follow", firm: CHESTS },
    ...{ seen: "follow-refused", over: [CHESTS, byId("follow-refused")] },
    has: ["hero-follow", "follow-refused"],
  },
  "a-trouver-refus-sans-defiler": {
    ...{ essences: WAITS, open: sheetOf(UNFOUND), chosen: UNFOUND, press: "hero-follow" },
    ...{ word: "refus", asIs: true, focus: "hero-follow", seen: "follow-refused", also: NARROW },
    has: ["hero-follow", "follow-refused"],
  },
  "grille-a-trouver": {
    ...{ essences: followed(UNFOUND), open: GRID, has: ["hero-card-followed"] },
    look: "hero-card-followed",
  },
  "rival-a-punir": {
    ...{ essences: followed(HERO), avenge: 5, open: RIVALS, rival: "robot", has: ["revenge"] },
    says: { fr: /Vengeance\s: encore [45]/, en: /Revenge: [45]/ },
  },
  "rival-a-punir-humain": {
    ...{ essences: followed(HERO), avenge: 23, open: RIVALS, rival: "human", has: ["revenge"] },
    says: { fr: /Vengeance\s: encore 2[23] h \d\d, \+4/, en: /Revenge: 2[23] h \d\d left, \+4/ },
  },
  "rival-amis-inconnus": {
    ...{ essences: followed(HERO), avenge: 23, open: RIVALS, rival: "human", has: ["revenge"] },
    ...{ friends: "panne", hides: /\+4/ },
    says: { fr: /Vengeance\s: encore 2[23]/, en: /Revenge: 2[23]/ },
  },
  "rival-deja-venge": {
    essences: followed(HERO, { today: { revenge: 1 } }),
    ...{ avenge: 5, open: RIVALS, rival: "robot", misses: ["revenge"] },
  },
  "rival-ami": {
    ...{ essences: followed(HERO), friends: true, open: RIVALS, rival: "human" },
    has: ["friend-fights"],
  },
  "fiche-ami": {
    ...{ essences: NONE, friends: true, open: FRIEND, has: ["friend-fights"] },
    says: { fr: /combat entre amis ne donne pas/, en: /between friends gives no/ },
  },
  "rapport-une": {
    ...{ essences: followed(HERO), report: { gains: { newFoe: 2 }, hero: HERO } },
    ...{ has: ["essence-paid"], misses: ["essence-waits"] },
  },
  "rapport-deux": {
    ...{ essences: followed(HERO), report: { gains: { revenge: 4, newFoe: 2 }, hero: HERO } },
    ...{ has: ["essence-paid"], misses: ["essence-waits", "essence-revenge"] },
    hides: /Vengeance|Nouveau rival|Revenge|New rival/,
  },
  "rapport-reste": {
    essences: followed(HERO, { waiting: 5 }),
    report: { gains: { revenge: 4, newFoe: 2 }, hero: HERO, waiting: 5 },
    has: ["essence-paid", "essence-left"],
  },
  "rapport-aide": {
    ...{ essences: followed(HERO), legend: true, has: ["essence-paid", "legend"] },
    report: { gains: { revenge: 4, newFoe: 2 }, hero: HERO },
    says: { fr: /Essences gagnées pour un héros/, en: /Essences gained for a hero/ },
  },
  "rapport-attend": {
    ...{ essences: WAITS, report: { gains: { revenge: 4, newFoe: 2 }, hero: null, waiting: 6 } },
    ...{ has: ["essence-waits"], misses: ["essence-gains"] },
    says: { fr: /en attente au Symbiosome/, en: /waiting in the Symbiosome/ },
  },
  "rapport-attaque": {
    ...{ essences: followed(HERO), avenge: 5, report: { attacked: true } },
    has: ["revenge-go"],
  },
  "carte-deux": {
    ...{ essences: followed(HERO), card: true },
    ...{ report: { gains: { revenge: 4, newFoe: 2 }, hero: HERO }, has: ["combat-card-essences"] },
  },
  "carte-attend": {
    ...{ essences: WAITS, card: true, has: ["combat-card-essences"] },
    report: { gains: { newFoe: 2 }, hero: null, waiting: 2 },
  },
  fete: {
    ...{ essences: followed(UNFOUND), formed: UNFOUND, card: true },
    ...{ report: { gains: { revenge: 4 }, hero: UNFOUND }, has: ["hero-formed", "reveal-card"] },
    ...{
      square: ".reveal-card .hero-paper",
      apart: [".stage-head h2", ".stage-head .glyph-close"],
    },
    then: "glyph-close",
  },
  "fete-au-choix": {
    ...{ essences: followed(null, { waiting: 99 }), open: sheetOf(UNFOUND), chosen: UNFOUND },
    ...{ press: "hero-follow", word: "bon", rest: 3500, focus: "hero-formed-next" },
    ...{ then: "hero-formed-next", back: `hero-card-${UNFOUND}` },
    ...{ has: ["hero-formed", "reveal-card"], misses: ["hero-follow"] },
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
    if (word === "refus") return json({ ...after, outcome: { ok: false, error: "maxStars" } });
    return json({ ...after, outcome: { ok: true } });
  };
})();`;

const LAYOUT = `(() => {
  const found = [];
  if (document.documentElement.scrollWidth > innerWidth) found.push("la page déborde");
  const held = [...document.querySelectorAll("[role=dialog]")].at(-1) ?? document.querySelector("main");
  const box = (one) => one.getBoundingClientRect();
  for (const one of held.querySelectorAll("button, p, dt, dd, h2, h3, strong")) {
    const name = one.dataset.testid ?? (one.className || one.textContent);
    if (box(one).width < 2 || one.closest(".voice-only, svg, .counters, .hero-purse") !== null) continue;
    if (box(one).right > innerWidth + 0.5) found.push(name + " déborde");
    if (one.tagName !== "BUTTON" || one.classList.contains("link-button")) continue;
    if (box(one).height < 43.5) found.push(name + " : " + String(box(one).height) + " px");
    if (one.classList.contains("button") && one.scrollWidth > one.clientWidth + 1) found.push(name + " coupé");
  }
  return found;
})()`;

const boxOf = (selector) => `(() => {
  const box = document.querySelector('${selector}')?.getBoundingClientRect();
  return box === undefined ? null : [box.left, box.top, box.width, box.height].map(Math.round);
})()`;
const placesOf = async (page, ids) =>
  Promise.all(ids.map(async (one) => (await page.evaluate(boxOf(one)))?.join(" ") ?? "nulle part"));

const side = (troops, hero) => ({
  ...{ troops, lines: [], total: 1200, lossPercent: 10 },
  ...(hero === undefined ? {} : { hero: { hero, level: 9, stars: 2, percent: 8 } }),
});
const cells = (count, lost) => [{ troop: "hunter", count, each: 20, strong: false, lost }];

function reportOf(state, rival, { attacked = false, gains, hero = null, waiting = 0 }) {
  return {
    ...{ at: state.now - 60_000, kind: attacked ? "defense" : "raid", won: !attacked },
    ...{ who: rival.id, sugar: 640 * MICRO, bricks: 120 * MICRO, proteins: 0, lost: 0, troops: 12 },
    battle: {
      ...{ mine: attacked ? "defender" : "attacker", attackerWon: true, kind: null },
      ...(attacked
        ? { attacker: { ...side([]), lossPercent: null }, defender: side(cells(84, 21), HERO) }
        : { attacker: side(cells(160, 12), HERO), defender: { ...side([]), lossPercent: null } }),
    },
    ...(gains === undefined ? {} : { essences: { hero, gains, waiting } }),
  };
}

function heroesOf(state, { essences, formed }, rival, avenge) {
  const { today = {}, ...rest } = essences;
  const { heroes, now } = state;
  const grown = (level, stars) => ({ level, stars, experience: 0 });
  const day = Math.floor((now - state.seasonStart) / (24 * HOUR)) + 1;
  return {
    ...{ ...heroes, arrival: 0, bonus: 0, chests: 0, amber: 40, offense: HERO, defense: null },
    owned: {
      ...{ [HERO]: grown(9, 2), [OTHER]: grown(4, 1), "heros-ammonite": grown(6, 0) },
      ...(formed === undefined ? {} : { [formed]: grown(1, 0) }),
    },
    cells: { ...heroes.cells, [HERO]: 14, [OTHER]: 9, [UNFOUND]: formed === undefined ? 31 : 1 },
    essences: {
      ...{ day, paid: today, repelled: [], attackers: {}, ...rest },
      formed: formed === undefined ? [] : [formed],
      ...(avenge === undefined ? {} : { attackers: { [rival.mark]: now - (24 - avenge) * HOUR } }),
    },
  };
}

function rivalOf(core, state, human) {
  const near = core.reachableRivals(state).filter((one) => one.human === human);
  const rival = near[0];
  if (rival === undefined) throw new Error("aucun rival à portée");
  const since = human ? core.occupantSince(state, rival.id) : 0;
  return { ...rival, mark: since === 0 ? rival.id : `${rival.id}@${String(since)}` };
}

function visitOf({ core, build }, scene) {
  const { tier = 9, report, avenge, card = false } = scene;
  const built = build(tier).state;
  const state =
    scene.day === undefined
      ? built
      : { ...built, seasonStart: built.now - (scene.day - 1) * 24 * HOUR };
  const rival = rivalOf(core, state, scene.rival === "human" || scene.friends === true);
  const since = card ? 10 * 60_000 : 0;
  const made = {
    ...{ ...state, nextRaidAt: null, chests: [], energy: 10 },
    troops: { ...state.troops, hunter: 60, armored: 40 },
    organelles: { ...state.organelles, symbiosome: 3, nursery: 8, receptor: 4 },
    resources: { sugar: 9000 * MICRO, bricks: 9000 * MICRO, proteins: 900 * MICRO },
    heroes: heroesOf(state, scene, rival, avenge),
    reports: report === undefined ? [] : [reportOf(state, rival, report)],
  };
  const seen = core.stampPresence(made, made.now - since);
  core.deserializeState(core.serializeState(seen));
  return { visit: { state: seen, absence: core.summarizeAbsence(seen, seen) }, rival };
}

function answered(core, { state }, { word = "bon", chosen = OTHER, fills = false }) {
  const { heroes } = state;
  if (fills)
    return {
      state: { ...state, heroes: { ...heroes, cells: { ...heroes.cells, [chosen]: 999 } } },
    };
  if (word !== "bon") return { state };
  const step = core.applyOrder(state, { type: "followHero", hero: chosen }, state.now);
  return { state: step.ok ? step.state : state };
}

const met = ({ id }) => {
  const slot = Number(id.slice(2));
  const at = Math.max(0, SLOTS.indexOf(slot));
  return { ...friend(at), id: 1, slot, zone: 0 };
};
const partiesSeen = ({ state }, heroes) =>
  JSON.stringify({ game: `${state.seed}/${state.seasonStart}`, heroes });
const friendsOf = ({ friends }, rival) =>
  typeof friends === "string" ? friends : { ...PAGE, friends: friends ? [met(rival)] : [] };

async function reachParty(page) {
  for (let round = 0; round < 12; round++) {
    if (await page.evaluate(`${count(byId("hero-formed"))} > 0`)) break;
    await page.evaluate(`(() => {
      const held = [...document.querySelectorAll(".veil")].at(-1);
      const go = [...(held?.querySelectorAll("button") ?? [])];
      const next = go.find((one) => /^(Continuer|Continue|Suivant|Next)$/.test(one.textContent));
      (next ?? held?.querySelector('[data-testid="glyph-close"]'))?.click();
    })()`);
    await sleep(700);
  }
  await sleep(3500);
}

async function play(page, scene, { visit, after, rival }) {
  await page.call("Network.enable");
  await page.call("Network.setBlockedURLs", { urls: ["*supabase.co*", "*origins27.com*"] });
  const formed = scene.formed === undefined ? {} : { "o27.fetes-vues.v1": partiesSeen(visit, []) };
  await page.before(
    stub({
      ...{
        lang: LANG,
        visit,
        page: friendsOf(scene, rival),
        local: { ...LOCAL, ...formed },
        told: {},
      },
      word: { word: scene.word ?? "bon", after },
    }),
  );
  await page.before(ORDERS);
  await load(page, `${BASE}/`).catch(() => load(page, `${BASE}/`));
  await sleep(2500);
  if (scene.card !== true) await closeWindows(page);
  if (scene.formed !== undefined) await reachParty(page);
  const report = scene.report !== undefined && scene.card !== true;
  const way = report ? [...REPORT, ...(scene.legend ? ["legend-open"] : [])] : (scene.open ?? []);
  for (const id of way) {
    await reveal(page, id);
    await touch(page, byId(id), await page.evaluate(`${count(byId(id))} - 1`));
  }
  if (scene.rival !== undefined) {
    await reveal(page, `rival-${rival.id}`);
    await touch(page, byId(`rival-${rival.id}`));
  }
  await sleep(700);
  if (scene.press !== undefined && scene.asIs !== true) await reveal(page, scene.press);
  const firm = [
    ...(scene.still === undefined ? [] : [byId(scene.still)]),
    ...(scene.firm === undefined ? [] : [scene.firm]),
  ];
  const from = await placesOf(page, firm);
  if (scene.asIs === true) {
    await page.tap(byId(scene.press));
    await sleep(700);
  } else if (scene.press !== undefined) await touch(page, byId(scene.press));
  await sleep(scene.rest ?? 600);
  if (scene.look !== undefined)
    await page.evaluate(
      `document.querySelector('${byId(scene.look)}')?.scrollIntoView({ block: "center" })`,
    );
  await sleep(200);
  const stays = scene.stays === undefined ? firm : [byId(scene.stays), ...firm.slice(1)];
  const to = await placesOf(page, stays);
  return firm.flatMap((one, index) =>
    from[index] === to[index] ? [] : [`${one} bouge de ${from[index]} à ${to[index]}`],
  );
}

async function shapes(page, { square, apart, over, seen }) {
  const found = [];
  if (square !== undefined) {
    const [, , width = 0, height = 0] = (await page.evaluate(boxOf(square))) ?? [];
    if (width < 40 || Math.abs(width - height) > 1)
      found.push(`${square} : ${width} sur ${height}`);
  }
  if (apart !== undefined) {
    const [first, second] = await Promise.all(apart.map((one) => page.evaluate(boxOf(one))));
    if (!first || !second || first[0] + first[2] > second[0])
      found.push("titre et croix se touchent");
  }
  if (over !== undefined) {
    const [first, second] = await Promise.all(over.map((one) => page.evaluate(boxOf(one))));
    if (!first || !second || first[1] + first[3] > second[1]) found.push(`${over[1]} recouvre`);
  }
  if (
    seen !== undefined &&
    !(await page.evaluate(`(() => {
    const box = document.querySelector('${byId(seen)}')?.getBoundingClientRect();
    return box !== undefined && box.top >= 0 && Math.min(box.bottom, box.top + 60) <= innerHeight;
  })()`))
  )
    found.push(`${seen} hors de l'écran`);
  return found;
}

async function check(page, scene) {
  const found = [...(await page.evaluate(LAYOUT)), ...(await shapes(page, scene))];
  const has = (id) => page.evaluate(`document.querySelector('${byId(id)}') !== null`);
  for (const id of scene.has ?? []) if (!(await has(id))) found.push(`${id} manque`);
  for (const id of scene.misses ?? []) if (await has(id)) found.push(`${id} est là`);
  const held = () => page.evaluate("document.activeElement?.dataset.testid ?? null");
  if (scene.focus !== undefined && (await held()) !== scene.focus)
    found.push(`le focus est sur ${String(await held())}`);
  const text = await page.evaluate("document.body.innerText");
  if (scene.says !== undefined && !scene.says[LANG].test(text))
    found.push(`absent : ${String(scene.says[LANG])}`);
  if (scene.hides?.test(text)) found.push(`de trop : ${String(scene.hides)}`);
  return found;
}

async function leave(page, { then, back }) {
  if (then === undefined) return [];
  await touch(page, byId(then));
  const held = await page.evaluate("document.activeElement?.dataset.testid ?? null");
  const open = await page.evaluate(count(".veil"));
  return (back === undefined || held === back) && open === 0
    ? []
    : [`après : focus sur ${String(held)}, ${String(open)} voile`];
}

function asked() {
  const names = Object.keys(SCENES).filter((name) => ONLY === "tout" || name === ONLY);
  const sizesOf = (name) =>
    [...SIZES, SCENES[name].also ?? []]
      .flat()
      .filter(({ width }) => SIZE === "tout" || String(width) === SIZE);
  if (!LANGS.includes(LANG)) throw new Error(`langue inconnue : ${LANG} (${LANGS.join(", ")})`);
  if (names.length === 0)
    throw new Error(`scène inconnue : ${ONLY} (${Object.keys(SCENES).join(", ")})`);
  if (names.every((name) => sizesOf(name).length === 0))
    throw new Error(`taille inconnue : ${SIZE}`);
  return { names, sizesOf };
}

async function main() {
  const { names, sizesOf } = asked();
  const out = OUT === "-" ? null : path.resolve(OUT);
  if (out !== null) fs.mkdirSync(out, { recursive: true });
  const states = await makeStates();
  const core = await states.load("@o27/core");
  const visits = new Map(
    names.map((name) => {
      const made = visitOf({ core, build: states.build }, SCENES[name]);
      return [name, { ...made, after: answered(core, made.visit, SCENES[name]) }];
    }),
  );
  await states.close();
  let wrong = 0;
  await alone(PORT, async (browser) => {
    for (const name of names)
      for (const size of sizesOf(name)) {
        const mobile = size.width < 600;
        const page = await browser.page({ ...size, scale: mobile ? 2 : 1, mobile });
        const found = await play(page, SCENES[name], visits.get(name));
        found.push(...(await check(page, SCENES[name])));
        await shoot(page, out, size, `${LANG}-${name}`);
        found.push(...(await leave(page, SCENES[name])));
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
