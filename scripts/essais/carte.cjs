const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");
const { openTool } = require("./gestes.cjs");
const { openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const PORT = Number(process.argv[4] ?? 9474);
const ONLY = process.argv[5] ?? null;
const CORE = `/@fs/${path.resolve(__dirname, "../../packages/core/src/index.ts").replace(/\\/g, "/")}`;

const SIZES = [
  [375, 667],
  [412, 900],
  [1280, 800],
].filter((size) => ONLY === null || size.join("x") === ONLY);

const CHANGE = `const real = Date.now.bind(Date);
  const start = real();
  Date.now = () => start + Math.floor((real() - start) / 60);
  state.worldSeed = Number(localStorage.getItem("essai-monde") ?? "27");
  state.slot = 4;
  state.alliance = null;
  state.zone = 0;
  state.energy = 10;
  state.sorties = JSON.parse(localStorage.getItem("essai-sorties") ?? "[]").map((sortie) => ({
    ...sortie,
    outcome: null,
    cancelled: false,
    kind: "aggressive",
    power: 1,
    sugar: 0,
    bricks: 0,
    proteins: 0,
    energy: 0,
    restMs: 0,
    party: Object.fromEntries(
      Object.keys(state.troops).map((id) => [id, id === "hunter" ? 20 : 0]),
    ),
    startedAt: state.now - 60000,
    arrivesAt: state.now + 240000,
    resolveAt: state.now + 270000,
    returnsAt: state.now + 570000,
  }));
  state.troops = { ...state.troops, hunter: 60, armored: 60, swift: 60 };
  state.organelles = { ...state.organelles, nursery: 6, symbiosome: 1 };`;

const byId = (id) => `[data-testid="${id}"]`;

const TABS = JSON.stringify(["heroes", "cell", "map", "stories", "more"]);

async function touch(page, selector, wait = 700) {
  const found = await page.evaluate(`(() => {
    const element = document.querySelector('${selector}');
    element?.click();
    return element !== null;
  })()`);
  await sleep(wait);
  return found;
}

const layout = `(() => {
  const map = document.querySelector('${byId("map")}').getBoundingClientRect();
  const seen = [...document.querySelectorAll(".map-ring, .map-label, .map-home-ring")]
    .map((element) => ({ owner: element.closest("button"), box: element.getBoundingClientRect() }))
    .filter(({ box }) => box.right > map.left && box.left < map.right &&
      box.bottom > map.top && box.top < map.bottom);
  const crossed = seen.flatMap((one, index) => seen.slice(index + 1).filter((other) =>
    one.owner !== other.owner &&
    one.box.left < other.box.right - 1 && other.box.left < one.box.right - 1 &&
    one.box.top < other.box.bottom - 1 && other.box.top < one.box.bottom - 1)
    .map((other) => one.owner.ariaLabel + " / " + other.owner.ariaLabel));
  const small = [...document.querySelectorAll('${byId("map")} button')]
    .filter((button) => button.offsetWidth < 44 || button.offsetHeight < 44)
    .map((button) => button.dataset.testid);
  const edges = [...document.querySelectorAll(".map-tools button, .map-dock button, .map-zoom button, .map-line:not([data-covered])")]
    .map((element) => element.getBoundingClientRect());
  const under = [...document.querySelectorAll(".map-label, .map-trip-time")]
    .map((element) => ({ element, box: element.getBoundingClientRect() }))
    .filter(({ box }) => edges.some((edge) =>
      box.left < edge.right - 1 && edge.left < box.right - 1 &&
      box.top < edge.bottom - 1 && edge.top < box.bottom - 1))
    .map(({ element }) => element.closest("button")?.ariaLabel ?? element.textContent);
  const near = [...document.querySelectorAll('${byId("cut-target-place")}, ${byId("cut-target-prey")}')];
  const reached = near.filter((button) => {
    const box = button.getBoundingClientRect();
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return hit?.closest("button") === button;
  });
  return {
    under,
    near: near.length,
    reached: reached.length,
    crossed,
    small,
    sideways: document.documentElement.scrollWidth > innerWidth,
    trips: document.querySelectorAll('${byId("cut-trip")}').length,
  };
})()`;

async function openMap(
  browser,
  [width, height],
  tier,
  { sorties = [], world = 27, opened = tier >= 6 } = {},
) {
  const page = await browser.page({
    width,
    height,
    scale: width < 800 ? 2 : 1,
    mobile: width < 800,
  });
  await openTrial(page, {
    base: BASE,
    tier,
    change: CHANGE,
    local: {
      "o27.onglets.v1": TABS,
      "o27.carte.v1": JSON.stringify({ zone: 0, world: opened }),
      "essai-monde": String(world),
      "essai-sorties": JSON.stringify(sorties),
    },
  });
  await touch(page, byId("tab-map"), 1800);
  return page;
}

async function writeCoords(page, text) {
  await page.evaluate(`(() => {
    const input = document.querySelector('${byId("coords-go-input")}');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "${text}");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
  await sleep(200);
}

async function sendOnce(page, kind, button) {
  await touch(page, `${byId(`cut-target-${kind}`)}:not([data-side="ally"])`);
  await touch(page, byId("forecast-just"), 400);
  const sent = await touch(page, `${byId(button)}:not([disabled])`);
  await touch(page, byId("glyph-close"), 400);
  return sent;
}

async function send(page, kind, button) {
  return (await sendOnce(page, kind, button)) || (await sendOnce(page, kind, button));
}

function reporter(size, say) {
  const name = (what) => `${what}-${size.join("x")}`;
  return async (page, what, trips = null, start = false) => {
    const {
      crossed,
      small,
      sideways,
      trips: drawn,
      under,
      near,
      reached,
    } = await page.evaluate(layout);
    if (crossed.length > 0) say(`${what} : se chevauchent : ${crossed.join(" ; ")}`);
    if (small.length > 0) say(`${what} : boutons trop petits : ${small.join(", ")}`);
    if (sideways) say(`${what} : la page déborde en largeur`);
    if (trips !== null && drawn !== trips) say(`${what} : ${drawn} trajets au lieu de ${trips}`);
    if (start && under.length > 0) say(`${what} : sous un bouton : ${under.join(" ; ")}`);
    if (start && (near !== 9 || reached !== 9))
      say(
        `${what} : ${String(reached)} lieux et proies touchables sur ${String(near)}, 9 attendus`,
      );
    if (OUT !== null) fs.writeFileSync(path.join(OUT, `${name(what)}.jpg`), await page.shot(90));
  };
}

const RIVAL = `(async () => {
  const core = await import("${CORE}");
  const state = JSON.parse(localStorage.getItem("o27.partie-essai.v1"));
  return core.nearRivals(state)[0]?.id ?? null;
})()`;

const LEVIATHAN = `(async () => {
  const core = await import("${CORE}");
  const state = JSON.parse(localStorage.getItem("o27.partie-essai.v1"));
  for (let worldSeed = 1; worldSeed < 400; worldSeed += 1) {
    const event = core.visibleEvents({ ...state, worldSeed }).find((one) => one.kind === "leviathan");
    if (event !== undefined) return { worldSeed, id: event.id };
  }
  return null;
})()`;

async function leave(page) {
  await page.close();
  await sleep(900);
}

async function beforeOcean(browser, size, look, say) {
  const page = await openMap(browser, size, 5);
  await look(page, "1-goutte-avant-ocean", 0);
  const rival = await page.evaluate(RIVAL);
  await leave(page);
  if (rival === null) {
    say("aucun rival à attaquer avant l'océan");
    return;
  }
  const sorties = [{ type: "raid", rival }];
  const drop = await openMap(browser, size, 5, { sorties });
  await look(drop, "10a-attaque-avant-ocean", 1);
  await leave(drop);
  const ocean = await openMap(browser, size, 12, { sorties });
  await look(ocean, "10b-la-meme-ocean-ouvert", 1, true);
  await leave(ocean);
}

async function centred(page, say) {
  const off = await page.evaluate(`(() => {
    const box = (id) => document.querySelector("[data-testid=" + id + "]").getBoundingClientRect();
    const [map, home] = [box("map"), box("map-home-ocean")];
    return Math.max(
      Math.abs(map.x + map.width / 2 - home.x - home.width / 2),
      Math.abs(map.y + map.height / 2 - home.y - home.height / 2),
    );
  })()`);
  if (off > 73)
    say(`« ma cellule » laisse la cellule à ${String(Math.round(off))} points du milieu`);
}

async function views(browser, size, look, say) {
  const page = await openMap(browser, size, 12);
  if (await page.evaluate(`document.querySelector('${byId("map-drop-view")}') !== null`))
    say("la goutte est encore là, l'océan ouvert");
  await look(page, "2-ocean-depart", 0, true);
  await touch(page, byId("zoom-out"), 700);
  await look(page, "3a-ocean-un-peu-plus-loin", 0);
  for (let step = 0; step < 5; step += 1) await touch(page, byId("zoom-out"), 400);
  await look(page, "3b-ocean-dezoome", 0);
  await touch(page, byId("cut-you"), 900);
  await centred(page, say);
  await look(page, "2-ocean-depart", 0, true);
  for (let step = 0; step < 4; step += 1) await touch(page, byId("zoom-in"), 400);
  await look(page, "4-ocean-zoome", 0);
  await touch(page, byId("cut-you"), 900);
  await touch(page, byId("cut-target-prey"));
  await look(page, "5-fiche-ouverte", 0);
  await touch(page, byId("glyph-close"));
  await openTool(page, "coords-go-open");
  await writeCoords(page, "60 E 90 N");
  await look(page, "7a-aller-a", 0);
  await touch(page, byId("coords-go-show"), 1000);
  await look(page, "7b-aller-a-arrive", 0);
  await touch(page, byId("cut-legend-open"));
  await look(page, "8-point-d-interrogation", 0);
  await leave(page);
}

async function sorties(browser, size, look, say) {
  const page = await openMap(browser, size, 12);
  if (!(await send(page, "place", "place-send"))) say("la récolte n'est pas partie");
  if (!(await send(page, "prey", "prey-send"))) say("la chasse n'est pas partie");
  if (!(await send(page, "rival", "rival-raid"))) say("l'attaque n'est pas partie");
  await sleep(4000);
  await look(page, "6-trois-sorties", 3, true);
  await openTool(page, "map-to-table");
  await look(page, "9-tableau");
  await leave(page);
}

async function leviathan(browser, size, look, say) {
  const probe = await openMap(browser, size, 12);
  const found = await probe.evaluate(LEVIATHAN);
  await leave(probe);
  if (found === null) {
    say("aucun Léviathan dans aucun monde essayé");
    return;
  }
  const page = await openMap(browser, size, 12, {
    world: found.worldSeed,
    sorties: [{ type: "hunt", prey: found.id }],
  });
  await look(page, "11-leviathan", 1, true);
  await leave(page);
}

async function opening(browser, size, look, say) {
  const page = await openMap(browser, size, 7, { opened: false });
  if (!(await page.evaluate(`document.querySelector('${byId("map-drop-view")}') !== null`)))
    say("l'océan s'ouvre sans la goutte derrière son annonce");
  await look(page, "12a-la-goutte-devient-l-ocean", 0);
  await touch(page, byId("cut-moment-go"), 1200);
  await look(page, "12b-puis-l-ocean", 0, true);
  await leave(page);
}

async function main() {
  const browser = await open(PORT);
  const failures = [];
  try {
    for (const size of SIZES) {
      const say = (problem) => failures.push(`${size.join("x")} : ${problem}`);
      const look = reporter(size, say);
      const page = await openMap(browser, size, 12);
      for (const problem of await tierProblems(page, 12)) say(problem);
      await page.close();
      await sleep(900);
      await beforeOcean(browser, size, look, say);
      await views(browser, size, look, say);
      await sorties(browser, size, look, say);
      await leviathan(browser, size, look, say);
      await opening(browser, size, look, say);
    }
  } finally {
    await browser.close();
  }
  for (const failure of failures) console.error(`✗ ${failure}`);
  if (failures.length > 0) process.exitCode = 1;
  else console.log("✓ la goutte puis l'océan se lisent, trajets compris, à chaque taille");
}

void main();
