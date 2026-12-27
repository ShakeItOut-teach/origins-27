const { open, sleep } = require("../video/navigateur.cjs");
const { FROZEN, SIZES, byId, closeSheet, drag, key, keyboard } = require("./gestes.cjs");
const { openMap, openTool, shoot, textOf, touch } = require("./gestes.cjs");
const { openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const ONLY = process.argv[4] === undefined ? null : Number(process.argv[4]);
const SCENE = process.argv[5] ?? null;
const PORT = 9474 + (ONLY ?? 0);
const TIER = 12;
const MEMORY = "o27.troupe-retenue.v1";

const SMALL = { toxic: 9, scout: 6, guardian: 5, hunter: 36, swift: 12 };
const TINY = { toxic: 2, guardian: 1, hunter: 8, swift: 2 };
const HUGE = {
  ...{ eurypterid: 4, chaetognath: 12, rotifer: 36, tardigrade: 18, toxic: 60 },
  ...{ guardian: 24, armored: 80, hunter: 1340, swift: 80 },
};

const ENDLESS = { ...HUGE, eurypterid: 2345, hunter: 45678, swift: 12000 };

const onDay = (day, spies = 2) => `
  state.seasonStart = state.now - ${String(day - 1)} * 86_400_000;
  state.spies = ${String(spies)};
  state.spiesAt = state.now;`;
const LATER = onDay(17);
const receptors = (level) => `state.organelles.receptor = ${String(level)};`;

const stateOf = ({ troops, hero = "heros-megalodon", change = "" }) => `
  ${FROZEN}
  state.now = Date.now();
  state.worldSeed = 27;
  state.slot = 4;
  state.alliance = null;
  state.zone = 2;
  state.energy = 10;
  state.sorties = [];
  state.move = null;
  state.training = null;
  state.trainingQueue = [];
  for (const troop of Object.keys(state.troops)) state.troops[troop] = 0;
  Object.assign(state.troops, ${JSON.stringify(troops)});
  Object.assign(state.organelles, { nursery: 6, symbiosome: 1, receptor: 5 });
  state.heroes.arrival = Math.max(0, state.heroes.arrival - 1);
  state.heroes.owned = ${hero === null ? "{}" : `{ "${hero}": { level: 3, stars: 1, experience: 0 } }`};
  state.heroes.offense = ${JSON.stringify(hero)};
  state.heroes.defense = null;
  ${change}`;

const target = (kind) => `${byId(`cut-target-${kind}`)}:not([data-side="ally"])`;
const value = (troop, id) =>
  `document.querySelector('[data-testid="send-scroll"] [data-troop-glyph="${troop}"]')
    .closest('[role="group"]').querySelector('[data-testid="${id}"]')`;

const slider = (troop) => ({ range: value(troop, "slider-range"), thumb: 24 });

async function type(page, troop, text) {
  const [x, y] = await page.evaluate(`(() => {
    const field = ${value(troop, "slider-field")};
    field.scrollIntoView({ block: "center" });
    const box = field.getBoundingClientRect();
    return [box.x + box.width / 2, box.y + box.height / 2];
  })()`);
  await page.tapAt(x, y);
  if (text === "") {
    await page.press({ key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
  } else await page.call("Input.insertText", { text });
  await sleep(150);
}

const ALLIED = `
  state.alliance = {
    ...{ banner: "aby", freeUntil: 0, points: 0, credits: 0, day: 0, donations: 0, helped: 0 },
    ...{ gift: false, recommended: null, syncedAt: state.now },
    tech: {
      ...{ network: 0, reserves: 0, worksites: 0, pack: 0, looting: 0, currents: 0 },
      ...{ membrane: 0, reinforcements: 0, sharedUpkeep: 0, donations: 0, helping: 0 },
    },
  };`;

const ALLY = `{
  ...{ id: "3f8b2c1e-6a4d-4f27-9b58-0c1d2e3f4a5b", status: "pending", summary: null, battle: null },
  ...{ attackerSlot: 9, attackerName: "Vampyroteuthis", attackerBanner: "krk" },
  ...{ defenderSlot: 5, defenderName: "Trilobium abyssalis", defenderBanner: "aby" },
  ...{ arrivesAt: now + 9e7, resolveAt: now + 9e7 },
  ...{ mine: false, aimed: false, helping: false, helpers: [] },
}`;

const reach = (then) => `(() => {
  const main = document.querySelector("main.page");
  let fiber = main[Object.keys(main).find((name) => name.startsWith("__reactFiber"))];
  while (fiber !== null && fiber.memoizedProps?.store === undefined) fiber = fiber.return;
  const now = JSON.parse(localStorage.getItem("o27.partie-essai.v1")).now;
  const store = fiber.memoizedProps.store;
  ${then}
  return true;
})()`;

const FEED = reach(`
  const isFeeds = (hook) => {
    const deps = hook.next?.next?.memoizedState?.deps;
    return hook.memoizedState === null && deps?.length === 3 && deps[1] === true;
  };
  let hook = fiber?.memoizedState;
  while (hook?.next && !isFeeds(hook)) hook = hook.next;
  if (!hook?.next) return false;
  hook.queue.dispatch({ spies: [], attacks: [${ALLY}] });
  store.send = (order) => {
    window.essaiOrdre = order;
    return { ok: true, events: [] };
  };`);

const RIVAL = `document.querySelector('${target("rival")}')?.dataset.id`;

const human = (id, { banner = null, spied = false, sent = false, defense = 1840, shield = 0 }) =>
  reach(`
  const id = ${JSON.stringify(id)};
  const most = 9_000;
  const card = {
    ...{ slot: Number(id.slice(2)), name: "Cyclotella benthica", hue: 200, tier: 9, zone: 2 },
    scores: { power: most, cell: most, troops: most, loot: 0, defense: most, duel: 0 },
    ...{ week: 0, contest: 0, seenAt: now, family: null, banner: ${JSON.stringify(banner)} },
    given: 0,
    shield: ${shield === 0 ? "0" : `now + ${String(shield)}`},
    portrait: { figure: "cell", water: "night", outline: "membrane" },
  };
  const intel = {
    ...{ at: now, level: 11, total: 412_360_000_000, sugar: 38_120_000_000 },
    ...{ bricks: 21_740_000_000, proteins: 5_310_000_000, defense: ${String(defense)} },
    ...{ troopsLow: 214, troopsHigh: 214, shieldUntil: now + 7_500_000 },
    troops: { ...JSON.parse(localStorage.getItem("o27.partie-essai.v1")).troops,
      hunter: 120, swift: 64, toxic: 30 },
  };
  const seen = ${String(spied || sent)}
    ? {
        spyLevels: { [id]: 11 },
        spiedUntil: { [id]: now + 9e7 },
        intel: ${String(spied)} ? { [id]: intel } : {},
      }
    : {};
  const read = store.getState;
  let late = {};
  window.essaiRapport = () => {
    late = { intel: { [id]: intel } };
    from = null;
  };
  let from = null;
  let shown = null;
  store.getState = () => {
    if (read() !== from) {
      from = read();
      shown = { ...from, ...seen, ...late, crowd: { cards: [card] } };
    }
    return shown;
  };
`);

const openHuman = (more) => async (page) => {
  const id = await page.evaluate(RIVAL);
  if (!(await page.evaluate(human(id, more)))) return false;
  await touch(page, byId("tab-stories"));
  await touch(page, byId("tab-map"));
  await sleep(1800);
  return touch(page, `[data-id="${id}"]`);
};

async function openGuarded(page) {
  await touch(page, byId("tab-stories"));
  await touch(page, byId("rubric-rivals"));
  const found = await page.evaluate(`(() => {
    const strong = [...document.querySelectorAll(".rival")].find((one) =>
      one.textContent.includes("Ligox"),
    );
    strong?.click();
    return strong !== undefined;
  })()`);
  await sleep(700);
  return found;
}

const saved = `JSON.parse(localStorage.getItem("o27.partie-essai.v1"))`;

async function openAlly(page) {
  await touch(page, byId("tab-alliance"));
  if (!(await page.evaluate(FEED))) return false;
  await sleep(500);
  return touch(page, byId("feed-defend"));
}

async function openFromTable(page) {
  await openTool(page, "map-to-table");
  return touch(page, `${byId("cut-row-rival")}:not([data-side="ally"])`);
}

async function openRivalPage(page) {
  await touch(page, byId("tab-stories"));
  await touch(page, byId("rubric-rivals"));
  return touch(page, ".rival:not(.is-out):not(.is-closed)");
}

async function sentAway(page, button, look) {
  await touch(page, byId(button));
  await sleep(1500);
  const found = [];
  if (await page.evaluate(`document.querySelector(".send-sheet") !== null`))
    found.push("la fiche reste ouverte après l'envoi");
  if (!(await page.evaluate(look))) found.push("le groupe n'est pas parti");
  return found;
}

const shown = (id) => `document.querySelector('${byId(id)}') !== null`;
const hidden = (id) => `document.querySelector('${byId(id)}') === null`;
const count = (troop) => `${value(troop, "slider-field")}.value`;
const chosen = (id) => `document.querySelector('${byId(id)}')?.ariaPressed === "true"`;
const inSheet = (selector) => `document.querySelector('.send-sheet ${selector}') !== null`;
const reported = (level) => inSheet(`[data-testid="rival-report"][data-level="${String(level)}"]`);
const all = (...looks) => looks.join(" && ");
const stuck = all(inSheet(`${byId("forecast-just")}:disabled`), shown("forecast-short"));
const because = (words) =>
  `(${textOf("forecast-short")})?.includes(${JSON.stringify(words)}) === true`;
const PHOTOS = ["375x667", "1280x800"];

const ringApart = `(() => {
  const range = document.activeElement;
  if (range?.dataset.testid !== "slider-range") return false;
  const box = (element) => element.getBoundingClientRect();
  const line = range.closest(".troop-slider");
  const track = line.querySelector(".slider-track");
  if (getComputedStyle(track).outlineStyle !== "solid") return false;
  const ring = box(track);
  return [".troop-slider-name", ".troop-slider-value", ".troop-slider-figure"].every((name) => {
    const other = box(line.querySelector(name));
    return (
      other.bottom <= ring.top + 0.5 ||
      other.top >= ring.bottom - 0.5 ||
      other.right <= ring.left + 0.5 ||
      other.left >= ring.right - 0.5
    );
  });
})()`;

const dockTop = `Math.round(document.querySelector('${byId("send-dock")}').getBoundingClientRect().top)`;

const spyFree = all(
  `document.querySelector('${byId("rival-spy")}').disabled === false`,
  `document.querySelector('${byId("rival-raid")}').disabled`,
);
const besideSpy = `(() => {
  const box = (id) => document.querySelector('[data-testid="' + id + '"]').getBoundingClientRect();
  const [said, spy, raid] = ["rival-status", "rival-spy", "rival-raid"].map(box);
  return said.left >= spy.right && said.left === raid.left && said.bottom <= raid.top
    && Math.abs(spy.top - raid.top) < 1;
})()`;
const saysWhy = (words) =>
  `(${textOf("rival-status")})?.includes(${JSON.stringify(words)}) === true`;

const sendOut = (trips) => async (page) => {
  for (const [kind, index, part] of trips) {
    await touch(page, target(kind), index);
    await touch(page, byId(part));
    await touch(page, byId("prey-send"));
    await sleep(600);
  }
};
const ALL_OUT = sendOut([["prey", 0, "party-all"]]);
const THREE_OUT = sendOut([
  ["prey", 0, "party-third"],
  ["prey", 1, "party-third"],
  ["prey", 2, "party-third"],
]);
const spied = async (page) => {
  await touch(page, byId("rival-spy"));
  return (await page.evaluate(inSheet(byId("rival-report"))))
    ? []
    : ["l'espionnage n'est pas parti"];
};

async function oneLess(page) {
  await touch(page, byId("forecast-just"));
  await page.evaluate(`(() => {
    for (const range of document.querySelectorAll('[data-testid="slider-range"]')) {
      if (Number(range.value) === 0) continue;
      range.focus();
      break;
    }
  })()`);
  await page.press({ key: "ArrowLeft", code: "ArrowLeft", windowsVirtualKeyCode: 37 });
  await sleep(200);
}

const SCENES = [
  { name: "tout", seen: chosen("party-all"), kind: "predator", troops: SMALL },
  {
    name: "tiers",
    seen: chosen("party-third"),
    kind: "predator",
    troops: SMALL,
    act: (page) => touch(page, byId("party-third")),
  },
  {
    name: "juste-assez",
    seen: chosen("forecast-just"),
    kind: "predator",
    troops: SMALL,
    act: (page) => touch(page, byId("forecast-just")),
  },
  {
    name: "main",
    seen: `${count("hunter")} === "24"`,
    kind: "predator",
    troops: SMALL,
    act: (page) => drag(page, slider("hunter"), 0.66),
  },
  {
    name: "ajout",
    seen: all(shown("forecast-add"), ringApart),
    kind: "predator",
    troops: SMALL,
    act: oneLess,
  },
  {
    name: "vide",
    seen: `${count("hunter")} === "0"`,
    kind: "predator",
    troops: { hunter: 12 },
    act: (page) => type(page, "hunter", "0"),
  },
  {
    name: "clavier",
    seen: `${count("hunter")} === "24"`,
    kind: "predator",
    troops: SMALL,
    keyboard: true,
    act: (page) => type(page, "hunter", "24"),
  },
  {
    name: "grande-armee",
    seen: chosen("party-third"),
    kind: "predator",
    troops: HUGE,
    act: (page) => touch(page, byId("party-third")),
  },
  {
    name: "goutte",
    seen: all(chosen("forecast-just"), shown("map-drop-view")),
    kind: "prey",
    tier: 5,
    troops: SMALL,
    change: "state.zone = 0;",
    shots: PHOTOS,
    act: async (page) => {
      for (const button of ["party-all", "party-third", "forecast-just"])
        await touch(page, byId(button));
    },
  },
  {
    name: "derniere-fois",
    seen: `${count("hunter")} === "20"`,
    kind: "prey",
    troops: SMALL,
    local: { [MEMORY]: JSON.stringify({ prey: { hunter: 20, swift: 4 } }) },
  },
  {
    name: "petite",
    seen: chosen("party-third"),
    kind: "prey",
    troops: TINY,
    hero: null,
    act: (page) => touch(page, byId("party-third")),
  },
  {
    name: "trop-faible",
    seen: inSheet(".forecast.is-lose"),
    kind: "predator",
    troops: { hunter: 3 },
    hero: null,
  },
  {
    name: "sans-energie",
    seen: inSheet(".send-why"),
    kind: "prey",
    troops: SMALL,
    change: "state.energy = 0;",
  },
  {
    name: "sans-cellule",
    seen: all(inSheet(".send-why"), hidden("party-all")),
    kind: "prey",
    troops: {},
  },
  {
    name: "rival-tout",
    seen: inSheet("[data-guard=range]"),
    kind: "rival",
    troops: HUGE,
    change: LATER,
  },
  {
    name: "rival-incertain",
    seen: all(inSheet(".forecast.is-maybe"), shown("forecast-bubble")),
    kind: "rival",
    troops: { hunter: 600 },
    change: LATER,
  },
  {
    name: "rival-immense",
    seen: chosen("party-all"),
    kind: "rival",
    troops: ENDLESS,
    change: LATER,
  },
  {
    name: "rival-tiers",
    seen: chosen("party-third"),
    kind: "rival",
    troops: HUGE,
    change: LATER,
    act: (page) => touch(page, byId("party-third")),
  },
  {
    name: "rival-main",
    seen: `document.querySelector('.send-sheet [data-testid^="party-"][aria-pressed=true]') === null`,
    kind: "rival",
    troops: HUGE,
    change: LATER,
    act: (page) => drag(page, slider("hunter"), 0.3),
  },
  {
    name: "rival-sans-sonde",
    seen: `document.querySelector('${byId("rival-spy")}').disabled`,
    kind: "rival",
    troops: SMALL,
    change: `${LATER} state.spies = 0;`,
  },
  {
    name: "rival-espionne",
    seen: all(reported(5), chosen("forecast-just")),
    kind: "rival",
    troops: HUGE,
    change: LATER,
    act: async (page) => {
      await touch(page, byId("rival-spy"));
      await touch(page, byId("forecast-just"));
    },
  },
  {
    name: "heros-dehors",
    seen: shown("leader-away"),
    kind: "prey",
    troops: SMALL,
    before: async (page) => {
      await touch(page, target("prey"), 1);
      await touch(page, byId("party-third"));
      await touch(page, byId("prey-send"));
      await sleep(600);
    },
  },
  {
    name: "legende",
    seen: inSheet("[aria-expanded=true]"),
    kind: "rival",
    troops: SMALL,
    change: LATER,
    act: (page) => touch(page, byId("forecast-legend")),
  },
  {
    name: "rival-parti-sans-sonde",
    kind: "rival",
    troops: SMALL,
    change: onDay(17, 0),
    shots: PHOTOS,
    before: async (page) => {
      await touch(page, target("rival"));
      await touch(page, byId("party-third"));
      await touch(page, byId("rival-raid"));
      await sleep(600);
    },
    seen: all(shown("rival-status"), `document.querySelector('${byId("rival-spy")}').disabled`),
  },
  {
    name: "rival-tout-dehors",
    kind: "rival",
    troops: SMALL,
    change: LATER,
    before: ALL_OUT,
    seen: all(spyFree, besideSpy, saysWhy("en route")),
    after: spied,
  },
  {
    name: "rival-trois-marches",
    kind: "rival",
    troops: SMALL,
    change: LATER,
    before: THREE_OUT,
    seen: all(spyFree, besideSpy, saysWhy("marches")),
    after: spied,
  },
  {
    name: "rival-sans-energie",
    kind: "rival",
    troops: SMALL,
    change: `${LATER} state.energy = 0;`,
    seen: all(spyFree, besideSpy, saysWhy("énergie")),
  },
  {
    name: "rival-tout-dehors-sans-sonde",
    kind: "rival",
    troops: SMALL,
    change: onDay(17, 0),
    before: ALL_OUT,
    seen: all(`document.querySelector('${byId("rival-spy")}').disabled`, besideSpy),
  },
  {
    name: "rival-parti",
    kind: "rival",
    troops: SMALL,
    change: LATER,
    before: async (page) => {
      await touch(page, target("rival"));
      await touch(page, byId("party-all"));
      await touch(page, byId("rival-raid"));
      await sleep(600);
    },
    seen: all(
      hidden("rival-raid"),
      `document.querySelector('${byId("rival-spy")}').disabled === false`,
    ),
    after: spied,
  },
  {
    name: "humain-protege",
    troops: SMALL,
    change: LATER,
    open: openHuman({ shield: 7_500_000 }),
    seen: all(hidden("rival-robot"), spyFree, besideSpy, saysWhy("À l’abri")),
  },
  {
    name: "rival-espionne-bas",
    open: openFromTable,
    troops: { hunter: 600, swift: 80 },
    change: `${onDay(9)} ${receptors(4)}`,
    shots: PHOTOS,
    act: async (page) => {
      await touch(page, byId("rival-spy"));
      await type(page, "swift", "0");
      await type(page, "hunter", "200");
    },
    seen: all(reported(4), inSheet("[data-guard=range]"), shown("forecast-add")),
  },
  {
    name: "rival-espionnage-dejoue",
    kind: "rival",
    troops: SMALL,
    change: `${onDay(17, 1)} ${receptors(1)}`,
    shots: PHOTOS,
    act: (page) => touch(page, byId("rival-spy")),
    seen: all(shown("rival-spy-failed"), `document.querySelector('${byId("rival-spy")}').disabled`),
  },
  {
    name: "rival-su-complet",
    kind: "rival",
    troops: HUGE,
    change: `${LATER} ${receptors(11)}`,
    shots: PHOTOS,
    act: (page) => touch(page, byId("rival-spy")),
    seen: all(
      reported(11),
      shown("rival-seen-troops"),
      `(${textOf("send-scroll")}).includes("×2")`,
    ),
  },
  {
    name: "humain-inconnu",
    troops: SMALL,
    change: LATER,
    shots: PHOTOS,
    open: openHuman({}),
    seen: all(hidden("rival-robot"), inSheet(".forecast.is-unknown"), stuck),
  },
  {
    name: "humain-sonde-partie",
    troops: SMALL,
    change: `${LATER} ${receptors(11)}`,
    shots: PHOTOS,
    open: openHuman({ sent: true }),
    seen: all(hidden("rival-robot"), hidden("rival-spy"), stuck, because("sa réponse arrive")),
  },
  {
    name: "humain-sans-recepteurs",
    troops: SMALL,
    change: `${LATER} ${receptors(0)}`,
    shots: PHOTOS,
    open: openHuman({}),
    seen: all(hidden("rival-spy-locked"), stuck, because("Construisez les Récepteurs")),
  },
  {
    name: "humain-recepteurs-bas",
    troops: SMALL,
    change: `${LATER} ${receptors(4)}`,
    shots: PHOTOS,
    open: openHuman({}),
    seen: all(hidden("rival-robot"), stuck, because("plus hauts")),
  },
  {
    name: "humain-juste-assez",
    troops: SMALL,
    change: `${LATER} ${receptors(11)}`,
    shots: PHOTOS,
    open: openHuman({ spied: true, defense: 90 }),
    act: (page) => touch(page, byId("forecast-just")),
    seen: all(chosen("forecast-just"), inSheet(".forecast.is-maybe")),
  },
  {
    name: "humain-ajout",
    troops: SMALL,
    change: `${LATER} ${receptors(12)}`,
    shots: PHOTOS,
    open: openHuman({ spied: true, defense: 90 }),
    act: oneLess,
    seen: all(hidden("rival-robot"), inSheet(".forecast.is-maybe"), shown("forecast-add")),
  },
  {
    name: "humain-su-complet",
    troops: SMALL,
    change: `${LATER} ${receptors(11)}`,
    shots: PHOTOS,
    open: openHuman({ spied: true }),
    seen: all(
      hidden("rival-robot"),
      reported(11),
      shown("rival-seen-shield"),
      shown("rival-seen-loot"),
    ),
  },
  {
    name: "allie-humain",
    troops: SMALL,
    change: `${LATER} ${ALLIED}`,
    shots: PHOTOS,
    open: openHuman({ banner: "aby" }),
    seen: all(shown("rival-ally"), hidden("rival-robot"), hidden("rival-spy")),
  },
  {
    name: "renfort-sans-cellule",
    troops: {},
    change: ALLIED,
    shots: PHOTOS,
    open: openAlly,
    seen: all(shown("defend-blocked"), hidden("party-all")),
  },
  {
    name: "defaite-exacte",
    troops: { hunter: 6800 },
    change: `${onDay(27)} ${receptors(9)} ${ALLIED}`,
    shots: ["320x568", ...PHOTOS],
    open: openGuarded,
    act: (page) => touch(page, byId("rival-spy")),
    seen: all(inSheet("[data-guard=mark]"), shown("forecast-bubble")),
  },
  {
    name: "recolte",
    seen: `document.querySelector(".sheet, [role=dialog]") !== null`,
    kind: "deposit",
    troops: SMALL,
    plain: true,
  },
  {
    name: "rival-page",
    seen: chosen("party-third"),
    troops: HUGE,
    change: LATER,
    open: openRivalPage,
    act: (page) => touch(page, byId("party-third")),
    after: (page) => sentAway(page, "rival-raid", `${saved}.sorties.length === 1`),
  },
  {
    name: "renfort",
    seen: all(shown("defend-send"), shown("party-all")),
    troops: SMALL,
    change: ALLIED,
    open: openAlly,
    after: (page) =>
      sentAway(
        page,
        "defend-send",
        "essaiOrdre.type === 'reinforceAlly' && essaiOrdre.slot === 5 && essaiOrdre.party.hunter === 36",
      ),
  },
  {
    name: "anglais",
    seen: chosen("party-third"),
    kind: "predator",
    troops: SMALL,
    lang: "en",
    act: (page) => touch(page, byId("party-third")),
  },
  {
    name: "anglais-trois-marches",
    seen: all(spyFree, besideSpy, saysWhy("marches")),
    kind: "rival",
    troops: SMALL,
    change: LATER,
    before: THREE_OUT,
    lang: "en",
  },
  {
    name: "anglais-rival",
    seen: shown("rival-raid"),
    kind: "rival",
    troops: HUGE,
    change: LATER,
    lang: "en",
  },
];

const measure = `(() => {
  const sheet = document.querySelector(".send-sheet");
  if (sheet === null) return ["la fiche d'envoi n'est pas ouverte"];
  const found = [];
  const box = (element) => element.getBoundingClientRect();
  const say = (element, what) =>
    found.push((element.dataset.testid ?? element.className ?? element.tagName) + " : " + what);
  const room = box(sheet);
  for (const element of sheet.querySelectorAll("*")) {
    if (element.closest("svg, .voice-only, .troop-glyph, .forecast-gauge, .target-head, #essai-clavier"))
      continue;
    const seen = box(element);
    if (seen.width === 0) continue;
    if (seen.right > room.right + 0.5 || seen.left < room.left - 0.5) say(element, "dépasse de la fiche");
    if (
      getComputedStyle(element).overflowX === "hidden" &&
      element.scrollWidth > element.clientWidth + 1
    )
      say(element, "coupé : " + element.textContent);
    if (
      getComputedStyle(element).overflowY === "hidden" &&
      element.scrollHeight > element.clientHeight + 1
    )
      say(element, "coupé en hauteur : " + element.textContent);
  }
  for (const button of sheet.querySelectorAll("button")) {
    const seen = box(button);
    if (seen.width === 0) continue;
    if (seen.height < 43.5 || seen.width < 43.5) say(button, "trop petit");
    if (seen.height > 52 && !button.matches(".hero-strip-one")) say(button, "passe à la ligne");
    if (button.scrollWidth > button.clientWidth + 1) say(button, "son texte dépasse");
  }
  const facts = [...sheet.querySelectorAll(".send-fact")];
  if (new Set(facts.map((fact) => Math.round(box(fact).top))).size > 1)
    say(facts[0].parentElement, "passe à la ligne");
  const corner = box(sheet.querySelector(".send-corner"));
  for (const fact of sheet.querySelector(".send-facts").children)
    if (box(fact).top < corner.bottom - 2 && box(fact).right > corner.left)
      say(fact, "sous la croix");
  const go = sheet.querySelector(".send-go");
  if (go !== null) {
    const seen = box(go);
    const top = document.elementFromPoint(seen.x + seen.width / 2, seen.y + seen.height / 2);
    if (top === null || !(top === go || go.contains(top))) say(go, "caché");
  }
  for (const line of sheet.querySelectorAll(".troop-slider")) {
    const name = box(line.querySelector(".troop-slider-title > :last-child"));
    const field = box(line.querySelector(".troop-slider-value"));
    if (name.right > field.left && name.bottom > field.top + 8 && innerWidth >= 375)
      say(line, "le nom touche le nombre");
  }
  if (document.documentElement.scrollWidth > innerWidth) found.push("la page défile de côté");
  return found;
})()`;

async function start(browser, size, scene) {
  const page = await browser.page({ ...size, scale: 2, mobile: size.width < 768 });
  await openTrial(page, {
    base: BASE,
    tier: scene.tier ?? TIER,
    change: stateOf(scene),
    local: {
      "o27.onglets.v2": JSON.stringify([
        ...["cell", "evolve", "map", "stories", "season", "alliance"],
      ]),
      "o27.carte.v1": JSON.stringify({ zone: 2, world: scene.tier === undefined }),
      ...(scene.lang === undefined ? {} : { "o27.langue": scene.lang }),
      ...scene.local,
    },
  });
  await openMap(page);
  return page;
}

async function show(page, size, scene) {
  await scene.before?.(page);
  const opened = await (scene.open?.(page) ?? touch(page, target(scene.kind)));
  if (!opened) return ["la fiche ne s'ouvre pas d'ici"];
  await sleep(900);
  if (scene.keyboard === true && size.keyboard === 0) return null;
  await scene.act?.(page);
  if (scene.keyboard === true) await keyboard(page, size.keyboard);
  await sleep(500);
  const found = scene.plain === true ? [] : await page.evaluate(measure);
  if (!(await page.evaluate(scene.seen))) found.push("l'état voulu n'est pas à l'écran");
  const label = `${String(size.width)}x${String(size.height)}`;
  if (scene.shots?.includes(label) ?? true) await shoot(page, OUT, size, scene.name);
  found.push(...((await scene.after?.(page)) ?? []));
  return found;
}

const go = `document.querySelector(".send-go").textContent`;
const pressed = `document.querySelector('.send-sheet [data-testid^="party-"][aria-pressed="true"]')?.dataset.testid ?? null`;
async function using(browser, size) {
  const page = await start(browser, size, { troops: SMALL });
  const found = await tierProblems(page, TIER);
  const expect = async (what, expression, wanted) => {
    const seen = await page.evaluate(expression);
    if (seen !== wanted)
      found.push(`${what} : « ${String(seen)} » au lieu de « ${String(wanted)} »`);
  };
  await touch(page, target("prey"));
  await expect("à l'ouverture, tout part", pressed, "party-all");
  await touch(page, byId("party-third"));
  await expect("1/3 donne 12 sur 36", count("hunter"), "12");
  await expect("1/3 part à 23", go, "Chasser23");
  await drag(page, slider("hunter"), 0.5);
  await expect("glisser à moitié", count("hunter"), "18");
  await expect("réglé à la main, rien n'est marqué", pressed, null);
  await page.press(key("ArrowRight", 39));
  await expect("flèche droite", count("hunter"), "19");
  await type(page, "hunter", "999");
  await expect("trop grand donne le plus grand", count("hunter"), "36");
  await type(page, "hunter", "");
  await expect("effacé, le champ est vide", count("hunter"), "");
  await expect("effacé, aucune ne part", go, "Chasser11");
  await type(page, "hunter", "7");
  if (size.keyboard > 0) {
    await keyboard(page, size.keyboard);
    found.push(...(await page.evaluate(measure)));
    await expect(
      "le champ reste visible, clavier ouvert",
      `(() => {
        const field = document.activeElement.getBoundingClientRect();
        const dock = document.querySelector('[data-testid="send-dock"]').getBoundingClientRect();
        return field.bottom <= dock.top && dock.bottom <= innerHeight - ${String(size.keyboard)} + 1;
      })()`,
      true,
    );
  }
  await page.press({ ...key("Enter", 13), text: "\r" });
  if (size.keyboard > 0) await keyboard(page, 0);
  await expect("Entrée garde le nombre", count("hunter"), "7");
  await expect("Entrée n'envoie rien", `document.querySelector(".send-go") !== null`, true);
  await touch(page, byId("prey-send"));
  await expect("envoyer ferme la fiche", `document.querySelector(".send-sheet") === null`, true);
  await expect("le groupe parti", `JSON.parse(localStorage.getItem("${MEMORY}")).prey.hunter`, 7);
  await touch(page, target("prey"), 1);
  await expect("rouvert, le dernier groupe", count("hunter"), "7");
  await expect("rouvert, le héros est dehors", `(${textOf("leader-away")}) !== null`, true);
  await page.press(key("Escape", 27));
  await sleep(500);
  await expect("Échap ferme", `document.querySelector(".send-sheet") === null`, true);
  await openFromTable(page);
  await expect("contre un rival, une autre mémoire", pressed, "party-all");
  await closeSheet(page);
  await page.close();
  return found;
}

const inList = (element) => `(() => {
  const seen = (${element})?.getBoundingClientRect();
  const list = document.querySelector('${byId("send-scroll")}').getBoundingClientRect();
  return seen !== undefined && seen.top >= list.top - 1 && seen.bottom <= list.bottom + 1;
})()`;

const PROBES = [
  { name: "sonde-dejouee", level: 1, says: "rival-spy-failed", typing: true },
  { name: "sonde-reussie", level: 5, says: "rival-report", typing: true },
  { name: "sonde-dejouee-sans-clavier", level: 1, says: "rival-spy-failed", typing: false },
];

const NARROW = [
  { width: 412, height: 667, keyboard: 330 },
  { width: 412, height: 775, keyboard: 330 },
];
const LAST_PROBE = {
  ...{ name: "sonde-dejouee", level: 1, says: "rival-spy-failed", typing: true, probes: 1 },
};
const FIELD = "document.activeElement?.closest('.troop-slider-value')";

async function typed(browser, size) {
  const scene = SCENES.find((one) => one.name === "clavier");
  const page = await start(browser, size, scene);
  const found = (await show(page, size, scene)) ?? [];
  if (!(await page.evaluate(inList(FIELD)))) found.push("hors de la vue : le champ touché");
  await page.close();
  return found;
}

async function probing(browser, size, { name, level, says, typing, probes = 2 }) {
  const page = await start(browser, size, {
    troops: SMALL,
    change: `${onDay(17, probes)} ${receptors(level)}`,
  });
  const found = [];
  await touch(page, target("rival"));
  await type(page, "hunter", "24");
  if (typing) await keyboard(page, size.keyboard);
  const before = await page.evaluate(dockTop);
  await page.tap(byId("rival-spy"));
  await sleep(500);
  if (!(await page.evaluate(shown(says)))) found.push(`absent : ${says}`);
  const field = await page.evaluate("document.activeElement?.dataset.testid ?? null");
  if (field !== "slider-field") found.push(`espionner ferme le clavier : ${String(field)}`);
  const after = await page.evaluate(dockTop);
  if (says === "rival-spy-failed" && probes > 1 && after !== before)
    found.push(`le bas bouge : ${String(before)} puis ${String(after)}`);
  const lifted = typing && size.keyboard > 0;
  const kept = lifted ? FIELD : `document.querySelector('${byId(says)}')`;
  if (!(await page.evaluate(inList(kept))))
    found.push(`hors de la vue : ${lifted ? "le champ touché" : says}`);
  if (typing) await shoot(page, OUT, size, name);
  await page.close();
  return found;
}

async function answered(browser, size) {
  const page = await start(browser, size, {
    troops: SMALL,
    change: `${LATER} ${receptors(11)}`,
  });
  const found = [];
  const look = async (when, seen) => {
    await sleep(900);
    if (!(await page.evaluate(seen))) found.push(`${when} : l'état voulu n'est pas à l'écran`);
    if (!(await page.evaluate(inList(FIELD)))) found.push(`${when} : le champ sort de la vue`);
  };
  await openHuman({ defense: 90 })(page);
  await type(page, "hunter", "24");
  await keyboard(page, size.keyboard);
  await page.tap(byId("rival-spy"));
  await look("la sonde partie", all(stuck, because("sa réponse arrive")));
  await page.evaluate("essaiRapport()");
  await look("le rapport arrivé", all(shown("rival-seen-total"), hidden("forecast-short")));
  await shoot(page, OUT, size, "humain-rapport-arrive");
  await page.close();
  return found;
}

async function twice(browser, size) {
  const page = await start(browser, size, {
    troops: SMALL,
    change: `${LATER} ${receptors(1)}`,
  });
  await touch(page, target("rival"));
  await type(page, "hunter", "24");
  await keyboard(page, size.keyboard);
  for (let probe = 0; probe < 2; probe++) {
    await page.tap(byId("rival-spy"));
    await sleep(500);
  }
  const found = [];
  if (!(await page.evaluate(`document.querySelector('${byId("rival-spy")}').disabled`)))
    found.push("il reste une sonde");
  if (!(await page.evaluate(inList(FIELD)))) found.push("hors de la vue : le champ touché");
  await page.close();
  return found;
}

async function finger(browser, size) {
  const page = await start(browser, size, { troops: HUGE });
  await page.call("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await touch(page, target("prey"));
  const stroke = async (from, step) => {
    const send = (type, touchPoints) =>
      page.call("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", [from]);
    for (let turn = 1; turn <= 12; turn++) {
      await send("touchMove", [{ x: from.x + turn * step.x, y: from.y + turn * step.y }]);
      await sleep(16);
    }
    await send("touchEnd", []);
    await sleep(500);
  };
  const place = () =>
    page.evaluate(`(() => {
      const box = ${value("rotifer", "slider-range")}.getBoundingClientRect();
      return [box.x, box.y + box.height / 2, box.width];
    })()`);
  const scrolled = `document.querySelector('[data-testid="send-scroll"]').scrollTop`;
  const found = [];
  const before = await page.evaluate(go);
  let [x, y, width] = await place();
  await stroke({ x: x + width / 2, y }, { x: 0.2, y: -8 });
  const long = await page.evaluate(`(() => {
    const list = document.querySelector('[data-testid="send-scroll"]');
    return list.scrollHeight > list.clientHeight + 60;
  })()`);
  if (long && (await page.evaluate(scrolled)) < 30) found.push("la liste ne défile pas au doigt");
  const after = await page.evaluate(go);
  if (after !== before) found.push(`défiler change le groupe : ${before} puis ${after}`);
  if ((await page.evaluate(pressed)) !== "party-all") found.push("défiler retire la marque");
  await page.evaluate(`document.querySelector('[data-testid="send-scroll"]').scrollTop = 0`);
  [x, y, width] = await place();
  await stroke({ x: x + width - 12, y }, { x: -(width - 24) / 24, y: 0.2 });
  const slid = Number(await page.evaluate(count("rotifer")));
  if (Math.abs(slid - 18) > 2) found.push(`glissé à moitié au doigt : ${String(slid)} sur 36`);
  await page.close();
  return found;
}

async function main() {
  const browser = await open(PORT);
  let failed = 0;
  const say = (size, name, found) => {
    const label = `${String(size.width)}x${String(size.height)}-${name}`;
    if (found.length > 0) failed += 1;
    console.log(found.length === 0 ? `ok    ${label}` : `ÉCHEC ${label}\n  ${found.join("\n  ")}`);
  };
  try {
    for (const size of SIZES.filter((one) => ONLY === null || one.width === ONLY)) {
      for (const scene of SCENES.filter((one) => SCENE === null || one.name === SCENE)) {
        if (scene.lang === "en" && size.width !== 320) continue;
        const page = await start(browser, size, scene);
        const found = await show(page, size, scene);
        if (found !== null) say(size, scene.name, found);
        await page.close();
      }
      if (size.width < 768 && (SCENE === null || SCENE === "doigt"))
        say(size, "doigt", await finger(browser, size));
      for (const probe of PROBES)
        if (SCENE === null || SCENE === "sonde")
          say(size, probe.name, await probing(browser, size, probe));
      if (size.keyboard > 0 && (SCENE === null || SCENE === "sonde")) {
        say(size, "humain-rapport-arrive", await answered(browser, size));
        say(size, "sonde-dejouee-deux-fois", await twice(browser, size));
      }
      if (SCENE === null || SCENE === "usage") say(size, "usage", await using(browser, size));
    }
    for (const size of NARROW.filter((one) => ONLY === null || one.width === ONLY)) {
      if (SCENE !== null && SCENE !== "serre") continue;
      say(size, "clavier", await typed(browser, size));
      say(size, LAST_PROBE.name, await probing(browser, size, LAST_PROBE));
      say(size, "humain-rapport-arrive", await answered(browser, size));
      say(size, "sonde-dejouee-deux-fois", await twice(browser, size));
    }
  } finally {
    await browser.close();
  }
  process.exitCode = failed > 0 ? 1 : 0;
}

void main();
