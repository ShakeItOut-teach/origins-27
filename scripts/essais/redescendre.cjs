const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");
const { PAGE, makeStates, stub } = require("./amis-serveur.cjs");
const { NO_TUTORIAL, closeWindows, load, openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] || null;
const PORT = Number(process.argv[4] ?? 9391);
const TIER = 12;
const ONLY = process.argv[5] ?? "";
const LANG = process.argv[6] ?? "fr";
const SIZES = [
  [320, 568],
  [375, 667],
  [412, 900],
  [1280, 800],
];

const byId = (id) => `[data-testid="${id}"]`;
const SHEET = byId("migrate-sheet");

const CALM = `const real = Date.now.bind(Date);
  const start = real();
  Date.now = () => start + Math.floor((real() - start) / 60);
  state.worldSeed = 27;
  state.slot = 4;
  state.move = null;
  state.escort = null;
  state.apex = null;
  state.sorties = [];
  state.nightStart = null;
  state.nextRaidAt = state.now + 20 * 86400000;
  state.troops = { ...state.troops, hunter: 60 };
  state.heroes.arrival = Math.max(0, state.heroes.arrival - 1);
  state.seasonStart -= 19 * 86400000;
  state.organelles = { ...state.organelles, vacuole: 20 };
  state.resources = { ...state.resources, sugar: 3e9, bricks: 3e9, proteins: 1e9 };`;

const MOVED = "state.place = { x: -43, y: 49 };";

const LATE_REFUSAL = "refus-tardif";
const LATE_AND_QUEST = "refus-tardif-et-quete-finie";
const UNDER_ATTACK = { fr: "attaque vous vise", en: "an attack is heading for you" };

const SCENES = [
  {
    name: "peut",
    zone: 2,
    says: {
      fr: "Zone de minuit, juste en dessous",
      en: "Midnight zone, just below",
    },
    round: true,
  },
  {
    name: "case-choisie",
    zone: 2,
    change: MOVED,
    says: {
      fr: "Votre case est perdue",
      en: "Your spot is lost",
    },
  },
  {
    name: "tout-en-haut",
    zone: 3,
    says: {
      fr: "Zone crépusculaire, juste en dessous",
      en: "Twilight zone, just below",
    },
  },
  { name: "abysses", zone: 0 },
  { name: "abysses-bord-bas", zone: 0, change: "state.place = { x: 0, y: 139 };" },
  { name: "abysses-bord-droit", zone: 0, change: "state.place = { x: 139, y: 0 };" },
  {
    name: "refus-trajet",
    zone: 2,
    change: `state.move = { x: 3, y: 4, startsAt: state.now - 60000, arrivesAt: state.now + 86400000 };`,
    refused: {
      fr: "Un trajet est déjà en cours",
      en: "A trip is already under way",
    },
  },
  {
    name: "refus-cellules-dehors",
    zone: 2,
    sends: true,
    refused: {
      fr: "attendez leur retour, ou",
      en: "wait for their return, or",
    },
  },
  {
    name: "refus-recolte-auto",
    zone: 2,
    sends: true,
    change: "state.autoHarvest = true;",
    refused: {
      fr: "La récolte automatique",
      en: "Automatic harvest",
    },
  },
  {
    name: "refus-renforts",
    zone: 2,
    change: `state.escort = {
      attack: "00000000-0000-4000-8000-000000000001", slot: 9,
      party: { ...state.troops, hunter: 1, armored: 0, swift: 0 },
      startedAt: state.now, arrivesAt: state.now + 86400000, returnsAt: null,
      losses: { ...state.troops, hunter: 0, armored: 0, swift: 0 }, held: false };`,
    refused: {
      fr: "Vos renforts sont chez un allié",
      en: "Your reinforcements are with an ally",
    },
  },
  {
    name: "refus-attaque",
    zone: 2,
    change: `state.shieldUntil = 0; state.nextRaidAt = state.now + 480000;`,
    refused: UNDER_ATTACK,
  },
  {
    name: "refus-sortie-des-eaux",
    zone: 3,
    change: `state.apex = { endsAt: state.now + 86400000, place: 0 };`,
    refused: {
      fr: "Votre lignée sort des eaux",
      en: "Your lineage is leaving the water",
    },
  },
];

const named = ([width, height], name) =>
  `${String(width)}x${String(height)}-${name}${LANG === "fr" ? "" : `-${LANG}`}`;
const wanted = (size, name) => named(size, name).includes(ONLY);

const LOOK = `(() => {
  const sheet = document.querySelector('${SHEET}');
  if (sheet === null) return null;
  const button = sheet.querySelector('${byId("descend")}');
  const box = sheet.getBoundingClientRect();
  const tall = [...sheet.querySelectorAll(".button")].map((one) => one.getBoundingClientRect().height);
  const cut = [...sheet.querySelectorAll("p, .button, h2, .cost")]
    .filter((one) => one.scrollWidth > one.clientWidth + 1 && getComputedStyle(one).display !== "inline")
    .map((one) => one.textContent);
  return {
    text: sheet.textContent,
    status: sheet.querySelector('${byId("descend-status")}')?.textContent ?? null,
    has: button !== null,
    off: button?.disabled === true,
    mains: sheet.querySelectorAll(".button:not(.button-quiet):not(.button-danger)").length,
    low: tall.filter((height) => height < 47.5),
    cut,
    height: box.height,
    inside: box.top >= 0 && box.bottom <= innerHeight + 0.5,
    scrolls: sheet.scrollHeight > sheet.clientHeight + 1,
    sideways: document.documentElement.scrollWidth > innerWidth,
    focused: document.activeElement?.dataset?.testid ?? null,
  };
})()`;

const CELL_SEEN = `(() => {
  const cell = document.querySelector('${byId("map-home-ocean")} .map-home-ring')?.getBoundingClientRect();
  if (cell === undefined || cell.width === 0) return null;
  const covers = [...document.querySelectorAll('${SHEET}, .tabbar, .counters, .map-tools button')].map((one) => one.getBoundingClientRect());
  const within = (box, x, y) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
  let all = 0;
  let seen = 0;
  for (let row = 0; row < 40; row++)
    for (let column = 0; column < 40; column++) {
      const [dx, dy] = [(column + 0.5) / 40 - 0.5, (row + 0.5) / 40 - 0.5];
      if (Math.hypot(dx, dy) > 0.5) continue;
      const [x, y] = [cell.left + cell.width * (dx + 0.5), cell.top + cell.height * (dy + 0.5)];
      all += 1;
      if (x >= 0 && y >= 0 && x <= innerWidth && y <= innerHeight && !covers.some((box) => within(box, x, y))) seen += 1;
    }
  const sheet = document.querySelector('${SHEET}')?.getBoundingClientRect();
  return { seen: Math.floor((seen / all) * 100), top: Math.round(cell.top), bottom: Math.round(cell.bottom), sheet: sheet === undefined ? null : Math.round(sheet.top) };
})()`;

const ZONE = `JSON.parse(localStorage.getItem("o27.partie-essai.v1")).zone`;

async function cellHidden(page, file) {
  const cell = await page.evaluate(CELL_SEEN);
  if (cell === null) return [`${file} : la cellule n'est pas sur la carte`];
  if (cell.seen === 100) return [];
  return [`${file} : cellule visible à ${String(cell.seen)} % (${JSON.stringify(cell)})`];
}

async function touch(page, id) {
  await page.tap(byId(id));
  await sleep(900);
}

function frame(seen, screen) {
  if (seen === null) return ["la fiche n'est pas ouverte"];
  const found = [];
  if (screen === 667 && seen.height > screen / 2)
    found.push(`la fiche dépasse le demi-écran : ${String(seen.height)} px`);
  if (!seen.inside) found.push("la fiche sort de l'écran");
  if (seen.scrolls) found.push("la fiche défile");
  if (seen.sideways) found.push("la page défile de côté");
  if (seen.low.length > 0) found.push(`boutons trop bas : ${seen.low.join(", ")}`);
  if (seen.cut.length > 0) found.push(`textes coupés : ${seen.cut.join(" | ")}`);
  if (seen.mains > 1) found.push("deux boutons principaux");
  return found;
}

function offer(scene, seen, screen) {
  const found = frame(seen, screen);
  if (seen === null) return found;
  if (seen.has !== scene.zone > 0) found.push(`bouton présent : ${String(seen.has)}`);
  if (seen.off !== (scene.refused !== undefined)) found.push(`bouton éteint : ${String(seen.off)}`);
  if (scene.refused !== undefined && !(seen.status ?? "").includes(scene.refused[LANG]))
    found.push(`refus : ${String(seen.status)}`);
  return found;
}

async function asks(page, scene, shoot, screen) {
  await touch(page, "descend");
  const asked = await page.evaluate(LOOK);
  await shoot("confirmation");
  const found = frame(asked, screen);
  if (!(asked?.text ?? "").includes(scene.says[LANG])) found.push(`texte : ${String(asked?.text)}`);
  if (asked?.focused !== "descend-stay") found.push(`focus demandé : ${String(asked?.focused)}`);
  return found;
}

async function roundTrip(page, shoot) {
  const found = [];
  if ((await page.evaluate(ZONE)) !== 2) found.push("parti sans confirmation");
  await touch(page, "descend-stay");
  const back = await page.evaluate(LOOK);
  if (back?.focused !== "descend") found.push(`focus rendu : ${String(back?.focused)}`);
  await touch(page, "descend");
  await touch(page, "descend-confirm");
  await sleep(900);
  await shoot("apres-la-descente");
  if ((await page.evaluate(ZONE)) !== 1) found.push("la zone n'a pas baissé");
  if ((await page.evaluate(LOOK)) !== null) found.push("la fiche reste ouverte");
  await touch(page, "cut-rise");
  await shoot("fiche-apres-la-descente");
  await touch(page, "migrate-send");
  await sleep(900);
  if ((await page.evaluate(ZONE)) !== 2) found.push("la remontée n'a pas marché");
  if (await page.evaluate(`document.querySelector('${byId("cut-moment")}') !== null`))
    found.push("la fête de la remontée se rejoue");
  await shoot("remonte");
  return found;
}

async function oneScene(browser, [width, height], scene) {
  const page = await browser.page({ width, height, scale: 2, mobile: width < 768 });
  const name = named([width, height], scene.name);
  const hidden = [];
  const shoot = async (more = "") => {
    const file = more === "" ? name : `${name}-${more}`;
    hidden.push(...(await cellHidden(page, file)));
    if (OUT !== null) fs.writeFileSync(path.join(OUT, `${file}.jpg`), await page.shot(88));
  };
  try {
    await openTrial(page, {
      base: BASE,
      tier: TIER,
      change: `${CALM} state.zone = ${String(scene.zone)}; ${scene.change ?? ""}`,
      local: {
        "o27.langue": LANG,
        "o27.onglets.v2": JSON.stringify([
          "cell",
          "evolve",
          "map",
          "stories",
          "season",
          "alliance",
        ]),
        "o27.carte.v1": JSON.stringify({ zone: scene.zone, world: true }),
      },
    });
    const found = await tierProblems(page, TIER);
    await page.tap(byId("tab-map"));
    await sleep(1800);
    if (scene.sends === true) {
      for (const id of ["cut-target-deposit", "deposit-send"]) {
        await page.evaluate(`document.querySelector('${byId(id)}').click()`);
        await sleep(900);
      }
    }
    await touch(page, "cut-rise");
    await shoot();
    found.push(...offer(scene, await page.evaluate(LOOK), height));
    if (scene.says !== undefined) found.push(...(await asks(page, scene, shoot, height)));
    if (scene.round === true) found.push(...(await roundTrip(page, shoot)));
    found.push(...hidden);
    console.log(found.length === 0 ? `ok    ${name}` : `ÉCHEC ${name} : ${found.join(" ; ")}`);
    return found.length === 0 ? 0 : 1;
  } finally {
    await page.close();
  }
}

const refuses = (isQuestDone) => `(() => {
  const real = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const isDescent = String(init?.body ?? "").includes('"descend"');
    const reply = await real(input, init);
    if (!isDescent) return reply;
    const outcome = { ok: false, error: "underAttack" };
    const told = await reply.json();
    if (${String(isQuestDone)}) told.state.quests.items[0].progress = told.state.quests.items[0].target;
    return new Response(JSON.stringify({ ...told, outcome }));
  };
})();`;

async function chestAfter(page) {
  const at = `document.querySelector('${byId("quests")}')?.checkVisibility() === true`;
  await sleep(2500);
  if (await page.evaluate(at)) return ["la quête finie passe devant le refus"];
  await page.tap(`${SHEET} .glyph-close`);
  await sleep(3000);
  return (await page.evaluate(at)) ? [] : ["la fiche fermée, la quête finie ne mène pas au coffre"];
}

async function lateRefusal(browser, [width, height], visit, last) {
  const page = await browser.page({ width, height, scale: 2, mobile: width < 768 });
  const name = named([width, height], last);
  try {
    await page.call("Network.enable");
    await page.call("Network.setBlockedURLs", { urls: ["*supabase.co*", "*origins27.com*"] });
    const map = { "o27.carte.v1": JSON.stringify({ zone: visit.state.zone, world: true }) };
    await page.before(
      stub({ lang: LANG, visit, page: PAGE, word: null, local: { ...NO_TUTORIAL, ...map } }),
    );
    await page.before(refuses(last === LATE_AND_QUEST));
    await load(page, `${BASE}/`);
    await sleep(2500);
    await closeWindows(page);
    await sleep(900);
    for (const id of ["tab-map", "cut-rise", "descend", "descend-confirm"]) await touch(page, id);
    await sleep(900);
    const seen = await page.evaluate(LOOK);
    if (OUT !== null) fs.writeFileSync(path.join(OUT, `${name}.jpg`), await page.shot(88));
    const found = offer({ zone: visit.state.zone, refused: UNDER_ATTACK }, seen, height);
    found.push(...(await cellHidden(page, name)));
    if (last === LATE_AND_QUEST) found.push(...(await chestAfter(page)));
    console.log(found.length === 0 ? `ok    ${name}` : `ÉCHEC ${name} : ${found.join(" ; ")}`);
    return found.length === 0 ? 0 : 1;
  } finally {
    await page.close();
  }
}

async function visitAt(zone) {
  const states = await makeStates();
  const visit = states.build(9);
  await states.close();
  const { state } = visit;
  const calm = { shieldUntil: state.now + 86400000, nextRaidAt: state.now + 5 * 86400000 };
  const organelles = { ...state.organelles, vacuole: 20 };
  const resources = { sugar: 3e9, bricks: 3e9, proteins: 1e9 };
  const heroes = { ...state.heroes, chests: 0, arrival: 0 };
  const quest = { id: "winHunts", target: 3, progress: 0, challenge: false, claimed: false };
  const quests = { day: 13, items: [quest] };
  const kept = { organelles, resources, heroes, quests };
  return { ...visit, state: { ...state, ...calm, ...kept, zone, nightStart: null } };
}

async function main() {
  const lates = [LATE_REFUSAL, LATE_AND_QUEST];
  const names = [...SCENES.map(({ name }) => name), ...lates];
  if (!SIZES.some((size) => names.some((name) => wanted(size, name))))
    throw new Error(`aucune scène ne correspond à « ${ONLY} »`);
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  const visit = SIZES.some((size) => lates.some((name) => wanted(size, name)))
    ? await visitAt(2)
    : null;
  const browser = await open(PORT);
  let failed = 0;
  try {
    for (const size of SIZES) {
      for (const scene of SCENES.filter(({ name }) => wanted(size, name)))
        failed += await oneScene(browser, size, scene);
      for (const last of lates.filter((name) => wanted(size, name)))
        failed += await lateRefusal(browser, size, visit, last);
    }
  } finally {
    await browser.close();
  }
  console.log(
    failed === 0 ? "On redescend, et chaque refus se lit." : `${String(failed)} cas en échec.`,
  );
  process.exitCode = failed === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
