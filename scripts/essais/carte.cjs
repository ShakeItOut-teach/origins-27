const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");
const { SLOW, byId, count, openTool, writeCoords } = require("./gestes.cjs");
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

const CHANGE = `${SLOW}
  const soon = (hours) =>
    Object.fromEntries(Object.entries(hours).map(([name, ms]) => [name, state.now + ms]));
  const more = JSON.parse(localStorage.getItem("essai-etat") ?? "{}");
  state.worldSeed = Number(localStorage.getItem("essai-monde") ?? "27");
  state.slot = more.slot ?? 4;
  state.placeReadyAt = { ...state.placeReadyAt, ...soon(more.resting ?? {}) };
  state.move = more.move ? { ...more.move.cell, ...soon(more.move.hours) } : state.move;
  state.alliance = null;
  state.zone = 0;
  state.energy = 10;
  state.sorties = JSON.parse(localStorage.getItem("essai-sorties") ?? "[]").map(({ hours = {}, ...sortie }) => ({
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
    ...sortie,
    ...soon(hours),
  }));
  state.troops = { ...state.troops, hunter: 60, armored: 60, swift: 60 };
  state.organelles = { ...state.organelles, nursery: 6, symbiosome: 1, cilia: 1 };`;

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
  { sorties = [], world = 27, opened = tier >= 6, more = {} } = {},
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
      "essai-etat": JSON.stringify(more),
    },
  });
  await touch(page, byId("tab-map"), 1800);
  return page;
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

const DOTS = `(() => {
  const map = document.querySelector('${byId("map-ocean-view")}').getBoundingClientRect();
  return [...document.querySelectorAll('${byId("map-dot")}')]
    .map((dot) => ({ name: dot.ariaLabel, box: dot.getBoundingClientRect() }))
    .map(({ name, box }) => ({ name, x: box.x + box.width / 2, y: box.y + box.height / 2 }))
    .filter(({ x, y }) => x > map.left && x < map.right && y > map.top && y < map.bottom);
})()`;

async function touchDots(browser, size, slot, say) {
  const page = await openMap(browser, size, 12, { more: { slot } });
  const dots = await page.evaluate(DOTS);
  for (const { name, x, y } of dots) {
    await page.tapAt(x, y);
    await sleep(600);
    const title = await page.evaluate(`document.querySelector(".sheet h2")?.textContent ?? ""`);
    if (!title.includes(name.split(",")[0]))
      say(`place ${String(slot)} : le point « ${name} » ouvre « ${title} »`);
    await touch(page, byId("glyph-close"), 400);
  }
  await leave(page);
  return dots.length;
}

async function points(browser, size, say) {
  let seen = 0;
  for (const slot of [4, 190, 222]) seen += await touchDots(browser, size, slot, say);
  if (seen === 0) say("aucun être resté en point à toucher, l'essai ne prouve rien");
}

async function stillness(page, [width], say) {
  const from = width / 2 + 20;
  await page.evaluate(`(() => {
    const clear = CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect = function (...box) {
      if (this.canvas.classList.contains("map-ruler")) window.paints += 1;
      return clear.apply(this, box);
    };
  })()`);
  const mouse = (type, x) =>
    page.call("Input.dispatchMouseEvent", { type, x, y: 300, button: "left", buttons: 1 });
  const drag = async () => {
    await page.evaluate("window.paints = 0");
    await mouse("mousePressed", from);
    for (let step = 1; step <= 6; step += 1) await mouse("mouseMoved", from - step * 5);
    await sleep(60);
    const moving = await page.evaluate("window.paints");
    await sleep(700);
    const still = await page.evaluate("window.paints");
    await mouse("mouseReleased", from - 30);
    await sleep(300);
    return { moving, still };
  };
  await drag();
  const { moving, still } = await drag();
  if (moving === 0) say("glisser ne repeint pas la carte, l'essai ne prouve rien");
  if (still !== moving) say(`à l'arrêt, la carte est repeinte ${String(still - moving)} fois`);
}

async function expect(page, selector, what, say) {
  if ((await page.evaluate(count(selector))) === 0) say(`${what} : ${selector} manque`);
}

const NEAR = `(async () => {
  const core = await import("${CORE}");
  const state = JSON.parse(localStorage.getItem("o27.partie-essai.v1"));
  const id = (kind) => document.querySelector('${byId("cut-target-KIND")}'.replace("KIND", kind)).dataset.id;
  const home = core.playerCell(state);
  const around = Array.from({ length: 81 }, (_, index) => ({
    x: home.x + 4 - (index % 9),
    y: home.y - 5 + Math.floor(index / 9),
  }));
  return {
    rival: core.nearRivals(state)[0].id,
    prey: id("prey"),
    place: id("place"),
    cell: around.find((cell) => core.cellFree(state, cell, state.now)),
  };
})()`;

async function states(browser, size, look, say) {
  const probe = await openMap(browser, size, 12);
  const { rival, prey, place, cell } = await probe.evaluate(NEAR);
  await leave(probe);
  const shown = [
    {
      what: "14a-au-combat",
      selector: ".map-trip.is-fight",
      trips: 1,
      sorties: [
        {
          type: "raid",
          rival,
          hours: { arrivesAt: -60_000, resolveAt: 600_000, returnsAt: 1_200_000 },
        },
      ],
    },
    {
      what: "14b-sur-le-retour",
      selector: ".map-trip.is-back",
      trips: 1,
      sorties: [{ type: "hunt", prey, cancelled: true }],
    },
    {
      what: "14c-au-repos",
      selector: `${byId("map-rest-mark")}, ${byId("map-rest-time")}`,
      trips: 0,
      more: { resting: { [place]: 1_800_000 } },
    },
    {
      what: "14d-demenagement-en-route",
      selector: byId("move-target"),
      trips: 0,
      more: { move: { cell, hours: { startsAt: -60_000, arrivesAt: 1_800_000 } } },
    },
  ];
  for (const { what, selector, trips, ...prepared } of shown) {
    const page = await openMap(browser, size, 12, prepared);
    await expect(page, selector, what, say);
    await look(page, what, trips, true);
    await leave(page);
  }
}

async function refused(page, look, say) {
  await openTool(page, "coords-go-open");
  await writeCoords(page, "ici");
  await touch(page, byId("coords-go-show"));
  await expect(page, byId("coords-go-wrong"), "14e-aller-a-refuse", say);
  await look(page, "14e-aller-a-refuse", 0);
}

async function band(browser, size, look, say) {
  const page = await openMap(browser, size, 12);
  await touch(page, byId("tab-cell"), 900);
  await touch(page, byId("slot-cilia"), 1800);
  await expect(page, byId("building-arrival"), "13-bandeau-d-arrivee", say);
  await look(page, "13-bandeau-d-arrivee", 0);
  await leave(page);
}

async function narrow(browser, say) {
  const size = [320, 568];
  const page = await openMap(browser, size, 5);
  await reporter(size, (problem) => say(`320 px, ${problem}`))(page, "1-goutte-avant-ocean", 0);
  await leave(page);
}

async function views(browser, size, look, say) {
  const page = await openMap(browser, size, 12);
  if (await page.evaluate(`document.querySelector('${byId("map-drop-view")}') !== null`))
    say("la goutte est encore là, l'océan ouvert");
  await look(page, "2-ocean-depart", 0, true);
  await stillness(page, size, say);
  await touch(page, byId("cut-you"), 900);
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
  await refused(page, look, say);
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
  await touch(page, byId("cut-legend-open"));
  await expect(page, byId("cut-legend-panel"), "9b-tableau-point-d-interrogation", say);
  await look(page, "9b-tableau-point-d-interrogation");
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
      await points(browser, size, say);
      await states(browser, size, look, say);
      await band(browser, size, look, say);
      if (size[0] === 375) await narrow(browser, say);
    }
  } finally {
    await browser.close();
  }
  for (const failure of failures) console.error(`✗ ${failure}`);
  if (failures.length > 0) process.exitCode = 1;
  else console.log("✓ la goutte puis l'océan se lisent, trajets compris, à chaque taille");
}

void main();
