const fs = require("node:fs");
const { sleep } = require("../video/navigateur.cjs");
const mesures = require("./dons-mesures.cjs");
const { FROZEN, alone, byId, drag, shoot, textOf, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, openTrial } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const ONLY = process.argv[4] === "tout" ? null : (process.argv[4] ?? null);
const WIDTH = process.argv[5] ?? null;
const PORT = 9463;
const MICRO = 1_000_000;
const THUMB = 28;
const SHORT = 480;

const SIZES = [
  { width: 320, height: 568 },
  { width: 360, height: 740 },
  { width: 375, height: 667 },
  { width: 375, height: 812 },
  { width: 812, height: 375 },
  { width: 1280, height: 800 },
];
const REACHED = [0, 400, 1200, 2800, 6000, 12_400];
const TECH = {
  network: REACHED[3] + 1280,
  reserves: REACHED[2] + 840,
  worksites: REACHED[3] + 160,
  pack: REACHED[3] + 480,
  looting: REACHED[2] + 1120,
  currents: REACHED[2] + 360,
  membrane: REACHED[3] + 80,
  reinforcements: REACHED[2] + 560,
  sharedUpkeep: REACHED[3] + 240,
  donations: REACHED[1] + 260,
  helping: REACHED[2] + 300,
};

const stateOf = ({ stock = [8640, 6180], tech = {}, given = 5, points = 460, change = "" }) => `
  ${FROZEN}
  state.now = Date.now();
  state.seasonStart = state.now - 13 * 86_400_000 - 67_680_000;
  Object.assign(state, { zone: 0, energy: 10, worldSeed: 27, slot: 120, troopRank: 3 });
  Object.assign(state, { construction: null, buildQueue: [], rankResearch: null, training: null });
  Object.assign(state.organelles, {
    ...{ nucleus: 12, mitochondrion: 11, vacuole: 11, cilia: 10, ribosome: 11, nursery: 10 },
    ...{ wall: 10, receptor: 8, plasmid: 10, reticulum: 9, symbiosome: 9 },
  });
  for (const troop of Object.keys(state.troops)) state.troops[troop] = 0;
  Object.assign(state.troops, { hunter: 60, armored: 45, toxic: 70, guardian: 48, rotifer: 40 });
  state.resources = {
    sugar: ${String(stock[0] * MICRO)}, bricks: ${String(stock[1] * MICRO)}, proteins: 640_000_000,
  };
  state.alliance = {
    ...{ banner: "nox", freeUntil: state.now - 1000, points: ${String(points)}, credits: 740 },
    ...{ day: 14, donations: ${String(given)}, donationCredits: ${String(given * 60)} },
    ...{ helped: 20, gift: true, recommended: "network", syncedAt: state.now },
    tech: ${JSON.stringify({ ...TECH, ...tech })},
  };
  ${change}`;

const BIG = { stock: [900_000, 900_000], change: "state.organelles.vacuole = 20;" };
const pick = (id) => (page) => touch(page, byId(`tech-${id}`));
const press = (id) => (page) =>
  page.evaluate(`document.querySelector('${byId(id)}').click()`).then(() => sleep(260));
const inTurn =
  (...steps) =>
  async (page) => {
    for (const step of steps) await step(page);
  };
const opened = async (page) => {
  const room = await page.evaluate(mesures.firstShown);
  return room >= 0 ? [] : [`la première recherche se lit à l'ouverture : non (${String(room)} px)`];
};

const SCENES = [
  { name: "page", check: opened },
  { name: "apres-un-don", keep: true, act: press("donate-network") },
  { name: "autre-recherche", act: pick("worksites") },
  { name: "curseur-max", act: press("donation-max") },
  { name: "apres-le-lot", keep: true, act: inTurn(press("donation-max"), press("donate-network")) },
  {
    name: "don-page-defilee",
    keep: true,
    act: async (page) => {
      await page.evaluate(mesures.underPanel);
      await sleep(150);
      await press("donate-network")(page);
    },
    check: async (page) => [
      ...(await page.evaluate(mesures.creditsLand)),
      ...(await page.evaluate(mesures.dayShown)),
    ],
  },
  {
    name: "note-du-moment",
    keep: true,
    act: (page) => page.evaluate(mesures.poseNote).then(() => sleep(900)),
    check: (page) => page.evaluate(mesures.noteShown),
  },
  { name: "un-seul-don", with: { given: 21 } },
  { name: "manque-des-briques", with: { stock: [8640, 22] } },
  {
    name: "reserve-vide-sans-production",
    with: { stock: [0, 0], change: "state.organelles.ribosome = 0;" },
  },
  { name: "dons-finis", with: { given: 22 } },
  {
    name: "au-maximum",
    with: { tech: { sharedUpkeep: REACHED[5] } },
    act: pick("sharedUpkeep"),
    check: opened,
  },
  { name: "niveau-0", with: { tech: { currents: 150 } }, act: pick("currents") },
  { name: "reserves-niveau-0", with: { ...BIG, tech: { reserves: 150 } }, act: pick("reserves") },
  {
    name: "reserves-au-maximum",
    with: { ...BIG, tech: { reserves: REACHED[5] } },
    act: pick("reserves"),
  },
  { name: "grandes-reserves", with: BIG, act: inTurn(pick("reserves"), press("donation-max")) },
  { name: "aide", act: press("legend-open") },
  { name: "dons-genereux", act: pick("donations") },
  { name: "dons-genereux-aide", act: inTurn(pick("donations"), press("legend-open")) },
  { name: "entraide-vive", act: pick("helping") },
  { name: "officier", with: { points: 900 }, act: pick("reinforcements") },
  {
    name: "officier-aide",
    with: { points: 900 },
    act: inTurn(pick("worksites"), press("legend-open")),
  },
  { name: "anglais", lang: "en", act: press("donation-max") },
  { name: "anglais-dons-genereux", lang: "en", act: pick("donations") },
  { name: "anglais-reserves", lang: "en", with: BIG, act: pick("reserves") },
];

async function start(browser, size, scene) {
  const phone = Math.min(size.width, size.height) < 768;
  const page = await browser.page({ ...size, scale: 2, mobile: phone });
  await openTrial(page, {
    base: BASE,
    tier: 10,
    change: stateOf(scene.with ?? {}),
    local: {
      ...NO_TUTORIAL,
      "o27.langue": scene.lang ?? "fr",
      "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
    },
  });
  await page.tap(byId("tab-alliance"));
  await sleep(700);
  await touch(page, byId("rubric-techs"));
  await page.evaluate("scrollTo(0, 0)");
  return page;
}

const labelOf = (size, name) => `${String(size.width)}x${String(size.height)}-${name}`;

function report(label, found) {
  console.log(found.length === 0 ? `ok    ${label}` : `ÉCHEC ${label}\n  ${found.join("\n  ")}`);
  return found.length > 0;
}

async function oneScene(browser, size, scene, first) {
  const page = await start(browser, size, scene);
  await scene.act?.(page);
  if (scene.act !== undefined && scene.keep !== true) await page.evaluate("scrollTo(0, 0)");
  const early = scene.keep === true ? await scene.check?.(page) : [];
  await shoot(page, OUT, size, scene.name);
  const seen = await page.evaluate(mesures.measure);
  if (seen === null) return { failed: report(labelOf(size, scene.name), ["pas de page"]), first };
  const found = [...seen.found, ...(early ?? [])];
  const rest = first ?? seen;
  for (const what of ["head", "day", "go"])
    if (seen[what] !== null && seen[what] !== rest[what])
      found.push(`${what} bouge : ${String(rest[what])} px, puis ${String(seen[what])} px`);
  if (scene.keep !== true && size.height >= SHORT)
    found.push(...((await scene.check?.(page)) ?? []));
  const room = await page.evaluate(mesures.underPanel);
  if (!scene.name.endsWith("aide") && room < 0)
    found.push(`la dernière recherche reste sous le panneau (${String(room)} px)`);
  await page.close();
  return { failed: report(labelOf(size, scene.name), found), first: rest };
}

const KEYS = { Home: 36, Escape: 27, Tab: 9 };
async function strike(page, key, modifiers = 0) {
  const what = { key, code: key, windowsVirtualKeyCode: KEYS[key], modifiers };
  await page.call("Input.dispatchKeyEvent", { type: "keyDown", ...what });
  await page.call("Input.dispatchKeyEvent", { type: "keyUp", ...what });
  await sleep(60);
}

async function walkKeys(page, found, modifiers, says) {
  const seen = new Set();
  for (let step = 0; step < 40; step++) {
    const row = await page.evaluate(mesures.focused);
    if (row !== null) {
      seen.add(row.id);
      if (!row.seen) found.push(`au clavier${says}, la recherche visée se voit : pas ${row.id}`);
    } else if (seen.size > 0) break;
    await strike(page, "Tab", modifiers);
  }
  if (seen.size !== Object.keys(TECH).length)
    found.push(`au clavier${says}, ${String(seen.size)} recherches atteintes`);
}

async function keys(browser, size) {
  const page = await start(browser, size, {});
  const found = [];
  await page.evaluate(`document.querySelector('${byId("tech-network")}').focus()`);
  await walkKeys(page, found, 0, "");
  await page.evaluate(`[...document.querySelectorAll(".tech-row")].at(-1).focus()`);
  await walkKeys(page, found, 8, " en remontant");
  await page.close();
  return report(labelOf(size, "clavier"), found);
}

async function touches(browser, size) {
  const page = await start(browser, size, {});
  const found = [];
  const expect = async (what, expression, wanted) => {
    const seen = await page.evaluate(expression);
    if (seen !== wanted) found.push(`${what} : « ${String(seen)} », pas « ${String(wanted)} »`);
  };
  const range = `document.querySelector('${byId("donation-range")}')`;
  const value = `${range}.value`;
  const left = `/restants aujourd’hui.*?: (\\d+)/.exec(document.querySelector('${byId("donation-day-left")}').ariaLabel)[1]`;
  const twice = `(() => { const b = document.querySelector('${byId("donate-network")}'); b.click(); b.click(); })()`;
  await drag(page, { range, thumb: THUMB }, 1);
  await expect("tiré au bout, tout ce qui est possible", value, "17");
  await expect("le bouton dit combien", textOf("donate-network"), "Donner × 17");
  await page.evaluate(`${range}.focus()`);
  await strike(page, "Home");
  await expect("Début, un seul don", value, "1");
  await page.tap(byId("donate-network"));
  await sleep(1500);
  await expect("un don, un de moins", left, "16");
  await expect("le curseur revient à un", value, "1");
  await drag(page, { range, thumb: THUMB }, 4 / 15);
  await expect("un lot de cinq", textOf("donate-network"), "Donner × 5");
  await page.evaluate(twice);
  await sleep(1500);
  await expect("un double toucher ne donne qu'un lot", left, "11");
  await press("donation-max")(page);
  await page.evaluate(twice);
  await sleep(1500);
  await expect("tout donné", left, "0");
  await expect(
    "le bouton est éteint",
    `document.querySelector('${byId("donate-network")}').disabled`,
    true,
  );
  await touch(page, byId("legend-open"));
  await page.evaluate(`document.querySelector('${byId("legend-open")}').focus()`);
  await strike(page, "Escape");
  await sleep(200);
  await expect("Échap ferme l'aide", `document.querySelector('${byId("legend")}') === null`, true);
  await page.close();
  return report(labelOf(size, "touchers"), found);
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  const wanted = (name) => ONLY === null || new RegExp(ONLY).test(name);
  let failed = 0;
  for (const size of SIZES) {
    if (WIDTH !== null && WIDTH !== `${String(size.width)}x${String(size.height)}`) continue;
    await alone(PORT, async (browser) => {
      let first = null;
      for (const scene of SCENES) {
        if (!wanted(scene.name)) continue;
        const result = await oneScene(browser, size, scene, first);
        first = result.first;
        failed += result.failed ? 1 : 0;
      }
      if (wanted("clavier")) failed += (await keys(browser, size)) ? 1 : 0;
      if (wanted("touchers")) failed += (await touches(browser, size)) ? 1 : 0;
    });
  }
  console.log(failed === 0 ? "Le panneau ne bouge pas." : `${String(failed)} cas en échec.`);
  process.exitCode = failed === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
