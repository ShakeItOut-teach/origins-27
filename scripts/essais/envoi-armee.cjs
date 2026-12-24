const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");
const { byId, closeSheet, openMap, textOf, touch } = require("./gestes.cjs");
const { openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const ONLY = process.argv[4] === undefined ? null : Number(process.argv[4]);
const SCENE = process.argv[5] ?? null;
const PORT = 9474 + (ONLY ?? 0);
const TIER = 12;
const MEMORY = "o27.troupe-retenue.v1";

const SIZES = [
  { width: 320, height: 568, keyboard: 253 },
  { width: 375, height: 667, keyboard: 260 },
  { width: 412, height: 900, keyboard: 330 },
  { width: 1280, height: 800, keyboard: 0 },
];

const SMALL = { toxic: 9, scout: 6, guardian: 5, hunter: 36, swift: 12 };
const TINY = { toxic: 2, guardian: 1, hunter: 8, swift: 2 };
const HUGE = {
  ...{ eurypterid: 4, chaetognath: 12, rotifer: 36, tardigrade: 18, toxic: 60 },
  ...{ guardian: 24, armored: 80, hunter: 1340, swift: 80 },
};

const ENDLESS = { ...HUGE, eurypterid: 2345, hunter: 45678, swift: 12000 };

const FROZEN = `
  localStorage.setItem("o27.essai.horloge", JSON.stringify({
    real: Date.now() + 600_000, game: Date.now(), speed: 60,
  }));`;

const LATER =
  "state.seasonStart = state.now - 16 * 86_400_000; state.spies = 2; state.spiesAt = state.now;";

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
  state.heroes.owned = ${hero === null ? "{}" : `{ "${hero}": { level: 3, stars: 1, absorbed: 0 } }`};
  state.heroes.offense = ${JSON.stringify(hero)};
  state.heroes.defense = null;
  ${change}`;

const target = (kind) => `${byId(`cut-target-${kind}`)}:not([data-side="ally"])`;
const value = (troop, id) =>
  `document.querySelector('[data-testid="send-scroll"] [data-troop-glyph="${troop}"]')
    .closest('[role="group"]').querySelector('[data-testid="${id}"]')`;

async function drag(page, troop, share) {
  await page.evaluate(`${value(troop, "slider-range")}.scrollIntoView({ block: "center" })`);
  const [x, y, width, from] = await page.evaluate(`(() => {
    const range = ${value(troop, "slider-range")};
    const box = range.getBoundingClientRect();
    return [box.x, box.y + box.height / 2, box.width, Number(range.value) / Number(range.max)];
  })()`);
  const at = (part) => ({ x: x + 12 + (width - 24) * part, y, button: "left", clickCount: 1 });
  await page.call("Input.dispatchMouseEvent", { type: "mousePressed", ...at(from) });
  for (let step = 1; step <= 8; step++)
    await page.call("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      ...at(from + ((share - from) * step) / 8),
      buttons: 1,
    });
  await page.call("Input.dispatchMouseEvent", { type: "mouseReleased", ...at(share) });
  await sleep(200);
}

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

async function keyboard(page, height) {
  await page.evaluate(`(() => {
    const view = window.visualViewport;
    Object.defineProperty(view, "height", {
      configurable: true, get: () => innerHeight - ${String(height)},
    });
    view.dispatchEvent(new Event("resize"));
    document.querySelector("#essai-clavier")?.remove();
    if (${String(height)} === 0) return;
    const keys = document.createElement("div");
    keys.id = "essai-clavier";
    keys.style.cssText = "position:fixed;inset:auto 0 0;height:${String(height)}px;background:#2b2d31";
    document.querySelector("[role=dialog]").append(keys);
  })()`);
  await sleep(300);
}

const ALLIED = `
  state.alliance = {
    ...{ banner: "aby", freeUntil: 0, points: 0, credits: 0, day: 0, donations: 0, helped: 0 },
    ...{ gift: false, recommended: null, syncedAt: state.now },
    tech: {
      ...{ network: 0, reserves: 0, worksites: 0, pack: 0, looting: 0, currents: 0 },
      ...{ membrane: 0, reinforcements: 0, sharedUpkeep: 0 },
    },
  };`;

const ALLY = `{
  ...{ id: "3f8b2c1e-6a4d-4f27-9b58-0c1d2e3f4a5b", status: "pending", summary: null, battle: null },
  ...{ attackerSlot: 9, attackerName: "Vampyroteuthis", attackerBanner: "krk" },
  ...{ defenderSlot: 5, defenderName: "Trilobium abyssalis", defenderBanner: "aby" },
  ...{ arrivesAt: now + 9e7, resolveAt: now + 9e7 },
  ...{ mine: false, aimed: false, helping: false, helpers: [] },
}`;

const FEED = `(() => {
  const main = document.querySelector("main.page");
  let fiber = main[Object.keys(main).find((name) => name.startsWith("__reactFiber"))];
  while (fiber !== null && fiber.memoizedProps?.store === undefined) fiber = fiber.return;
  const isFeeds = (hook) => {
    const deps = hook.next?.next?.memoizedState?.deps;
    return hook.memoizedState === null && deps?.length === 3 && deps[1] === true;
  };
  let hook = fiber?.memoizedState;
  while (hook?.next && !isFeeds(hook)) hook = hook.next;
  if (!hook?.next) return false;
  const now = JSON.parse(localStorage.getItem("o27.partie-essai.v1")).now;
  hook.queue.dispatch({ spies: [], attacks: [${ALLY}] });
  fiber.memoizedProps.store.send = (order) => {
    window.essaiOrdre = order;
    return { ok: true, events: [] };
  };
  return true;
})()`;

const saved = `JSON.parse(localStorage.getItem("o27.partie-essai.v1"))`;

async function openAlly(page) {
  await touch(page, byId("tab-alliance"));
  if (!(await page.evaluate(FEED))) return false;
  await sleep(500);
  return touch(page, byId("feed-defend"));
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

const SCENES = [
  { name: "tout", kind: "predator", troops: SMALL },
  {
    name: "tiers",
    kind: "predator",
    troops: SMALL,
    act: (page) => touch(page, byId("party-third")),
  },
  {
    name: "juste-assez",
    kind: "predator",
    troops: SMALL,
    act: (page) => touch(page, byId("forecast-just")),
  },
  { name: "main", kind: "predator", troops: SMALL, act: (page) => drag(page, "hunter", 0.66) },
  {
    name: "ajout",
    kind: "predator",
    troops: SMALL,
    act: async (page) => {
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
    },
  },
  {
    name: "vide",
    kind: "predator",
    troops: { hunter: 12 },
    act: (page) => type(page, "hunter", "0"),
  },
  {
    name: "clavier",
    kind: "predator",
    troops: SMALL,
    keyboard: true,
    act: (page) => type(page, "hunter", "24"),
  },
  {
    name: "grande-armee",
    kind: "predator",
    troops: HUGE,
    act: (page) => touch(page, byId("party-third")),
  },
  {
    name: "derniere-fois",
    kind: "prey",
    troops: SMALL,
    local: { [MEMORY]: JSON.stringify({ prey: { hunter: 20, swift: 4 } }) },
  },
  {
    name: "petite",
    kind: "prey",
    troops: TINY,
    hero: null,
    act: (page) => touch(page, byId("party-third")),
  },
  { name: "trop-faible", kind: "predator", troops: { hunter: 3 }, hero: null },
  { name: "sans-energie", kind: "prey", troops: SMALL, change: "state.energy = 0;" },
  { name: "sans-cellule", kind: "prey", troops: {} },
  { name: "rival-tout", kind: "rival", troops: HUGE, change: LATER },
  { name: "rival-incertain", kind: "rival", troops: { hunter: 420 }, change: LATER },
  { name: "rival-immense", kind: "rival", troops: ENDLESS, change: LATER },
  {
    name: "rival-tiers",
    kind: "rival",
    troops: HUGE,
    change: LATER,
    act: (page) => touch(page, byId("party-third")),
  },
  {
    name: "rival-main",
    kind: "rival",
    troops: HUGE,
    change: LATER,
    act: (page) => drag(page, "hunter", 0.3),
  },
  {
    name: "rival-sans-sonde",
    kind: "rival",
    troops: SMALL,
    change: `${LATER} state.spies = 0;`,
  },
  {
    name: "rival-espionne",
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
    kind: "rival",
    troops: SMALL,
    change: LATER,
    act: (page) => touch(page, byId("forecast-legend")),
  },
  { name: "recolte", kind: "deposit", troops: SMALL, plain: true },
  {
    name: "rival-page",
    troops: HUGE,
    change: LATER,
    open: openRivalPage,
    act: (page) => touch(page, byId("party-third")),
    after: (page) => sentAway(page, "rival-raid", `${saved}.sorties.length === 1`),
  },
  {
    name: "renfort",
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
    kind: "predator",
    troops: SMALL,
    lang: "en",
    act: (page) => touch(page, byId("party-third")),
  },
  { name: "anglais-rival", kind: "rival", troops: HUGE, change: LATER, lang: "en" },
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
  }
  for (const button of sheet.querySelectorAll("button")) {
    const seen = box(button);
    if (seen.width === 0) continue;
    if (seen.height < 43.5 || seen.width < 43.5) say(button, "trop petit");
    if (seen.height > 52) say(button, "passe à la ligne");
    if (button.scrollWidth > button.clientWidth + 1) say(button, "son texte dépasse");
  }
  const facts = sheet.querySelector(".send-facts");
  if (box(facts).height > 30) say(facts, "passe à la ligne");
  const corner = box(sheet.querySelector(".send-corner"));
  for (const fact of sheet.querySelectorAll(".send-fact"))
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
    tier: TIER,
    change: stateOf(scene),
    local: {
      "o27.onglets.v2": JSON.stringify([
        ...["cell", "evolve", "map", "stories", "season", "alliance"],
      ]),
      "o27.coupe.v1": JSON.stringify({
        ...{ zone: 2, world: true, view: "cut", held: true, picked: true },
      }),
      ...(scene.lang === undefined ? {} : { "o27.langue": scene.lang }),
      ...scene.local,
    },
  });
  await openMap(page);
  return page;
}

async function shoot(page, size, name) {
  if (OUT === null) return;
  await page.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: 2, y: 2 });
  await sleep(200);
  const file = `${name}-${String(size.width)}x${String(size.height)}.jpg`;
  fs.writeFileSync(path.join(OUT, file), await page.shot(90));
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
  await shoot(page, size, scene.name);
  found.push(...((await scene.after?.(page)) ?? []));
  return found;
}

const count = (troop) => `${value(troop, "slider-field")}.value`;
const go = `document.querySelector(".send-go").textContent`;
const pressed = `document.querySelector('[aria-pressed="true"]')?.dataset.testid ?? null`;
const key = (name, code) => ({ key: name, code: name, windowsVirtualKeyCode: code });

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
  await drag(page, "hunter", 0.5);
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
  await touch(page, target("rival"));
  await expect("contre un rival, une autre mémoire", pressed, "party-all");
  await closeSheet(page);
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
      if (SCENE === null || SCENE === "usage") say(size, "usage", await using(browser, size));
    }
  } finally {
    await browser.close();
  }
  process.exitCode = failed > 0 ? 1 : 0;
}

void main();
