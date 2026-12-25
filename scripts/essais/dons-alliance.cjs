const fs = require("node:fs");
const path = require("node:path");
const { sleep } = require("../video/navigateur.cjs");
const { FROZEN, alone, byId, drag, textOf, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, openTrial } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const ONLY = process.argv[4] === "tout" ? null : (process.argv[4] ?? null);
const WIDTH = process.argv[5] ?? null;
const PORT = 9463;
const MICRO = 1_000_000;
const THUMB = 28;

const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 375, height: 812 },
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
};

const stateOf = ({ stock = [8640, 6180], tech = {}, given = 5, points = 460, change = "" }) => `
  ${FROZEN}
  state.now = Date.now();
  state.seasonStart = state.now - 13 * 86_400_000 - 67_680_000;
  Object.assign(state, { zone: 0, energy: 10, worldSeed: 27, slot: 120, troopRank: 3 });
  Object.assign(state, { construction: null, buildQueue: [], rankResearch: null, training: null });
  Object.assign(state.organelles, {
    ...{ nucleus: 12, mitochondrion: 11, vacuole: 11, cilia: 10, ribosome: 11, nursery: 10 },
    ...{ wall: 10, receptor: 8, plasmid: 10, reticulum: 9, symbiosome: 9, junctions: 3 },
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

const pick = (id) => (page) => touch(page, byId(`tech-${id}`));
const press = (id) => (page) =>
  page.evaluate(`document.querySelector('${byId(id)}').click()`).then(() => sleep(260));
const RANGE = `document.querySelector('${byId("donation-range")}')`;

const SCENES = [
  { name: "page" },
  { name: "apres-un-don", act: press("donate-network") },
  { name: "autre-recherche", act: pick("worksites") },
  { name: "curseur-max", act: press("donation-max") },
  {
    name: "apres-le-lot",
    act: async (page) => {
      await press("donation-max")(page);
      await press("donate-network")(page);
    },
  },
  { name: "manque-des-briques", with: { stock: [8640, 22] } },
  {
    name: "reserve-vide-sans-production",
    with: { stock: [0, 0], change: "state.organelles.ribosome = 0;" },
  },
  { name: "dons-finis", with: { given: 22 } },
  { name: "au-maximum", with: { tech: { sharedUpkeep: REACHED[5] } }, act: pick("sharedUpkeep") },
  { name: "niveau-0", with: { tech: { currents: 150 } }, act: pick("currents") },
  { name: "aide", act: press("legend-open") },
  { name: "officier", with: { points: 900 }, act: pick("reinforcements") },
  {
    name: "officier-aide",
    with: { points: 900 },
    act: async (page) => {
      await pick("worksites")(page);
      await press("legend-open")(page);
    },
  },
  {
    name: "grandes-reserves",
    with: { stock: [900_000, 900_000], change: "state.organelles.vacuole = 20;" },
    act: async (page) => {
      await pick("reserves")(page);
      await press("donation-max")(page);
    },
  },
  { name: "anglais", lang: "en", act: press("donation-max") },
];

const measure = `(() => {
  const panel = document.querySelector('${byId("donation-panel")}');
  const page = document.querySelector(".alliance-techs");
  if (panel === null || page === null) return null;
  const box = (element) => element.getBoundingClientRect();
  const bar = document.querySelector(".tabbar");
  const found = [];
  const within = box(panel);
  const head = box(panel.querySelector(".donation-head"));
  for (const one of page.querySelectorAll("*")) {
    if (one.closest("svg, .credit-flight, .voice-only") !== null || one.matches("input")) continue;
    const part = box(one);
    if (part.width === 0) continue;
    const limit = one.closest(".donation-panel") === null ? box(page) : within;
    if (part.right > limit.right + 1 || part.left < limit.left - 1)
      found.push("dépasse : " + (one.className || one.tagName) + " " + one.textContent.slice(0, 30));
    if (one.scrollWidth > one.clientWidth + 1 && getComputedStyle(one).display !== "inline")
      found.push("coupé : " + one.className + " " + one.textContent.slice(0, 40));
  }
  for (const row of page.querySelectorAll(".donation-day, .donation-deal, .donation-worth, .donation-head, .donation-gauge, .troop-refusal")) {
    const parts = [...row.children].map(box).filter((one) => one.width > 0);
    parts.slice(1).forEach((part, index) => {
      const before = parts[index];
      if (part.top < before.bottom && part.left < before.right + 3)
        found.push("se touchent : " + row.className + " " + row.textContent.slice(0, 40));
    });
  }
  for (const button of page.querySelectorAll("button")) {
    const part = box(button);
    if (part.height < 43.5 || part.width < 43.5) found.push("petit : " + button.className);
  }
  const rail = box(document.querySelector(".edge-tabs"));
  if (panel.querySelector(".legend") === null && rail.bottom > within.top && rail.right > within.left && rail.left < within.right)
    found.push("les rubriques passent sous le panneau");
  if (document.documentElement.scrollWidth > innerWidth) found.push("la page défile de côté");
  const floor = innerWidth < 1100 ? box(bar).top : innerHeight;
  if (Math.abs(within.bottom - floor) > 1) found.push("le panneau ne touche pas le bas");
  return {
    found: [...new Set(found)],
    head: Math.round(floor - head.top),
    day: Math.round(box(page.querySelector(".donation-day")).height),
    go: document.querySelector(".donation-go") === null ? null
      : Math.round(floor - box(document.querySelector(".donation-go")).top),
  };
})()`;

const underPanel = `(() => {
  document.scrollingElement.scrollTo(0, 99_999);
  const last = [...document.querySelectorAll(".tech-row")].at(-1).getBoundingClientRect();
  const panel = document.querySelector('${byId("donation-panel")}').getBoundingClientRect();
  return Math.round(panel.top - last.bottom);
})()`;

async function start(browser, size, scene) {
  const page = await browser.page({ ...size, scale: 2, mobile: size.width < 768 });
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
  if (scene.act !== undefined && !scene.name.startsWith("apres"))
    await page.evaluate("scrollTo(0, 0)");
  if (OUT !== null)
    fs.writeFileSync(
      path.join(OUT, `${scene.name}-${String(size.width)}x${String(size.height)}.jpg`),
      await page.shot(90),
    );
  const seen = await page.evaluate(measure);
  if (seen === null) return { failed: report(labelOf(size, scene.name), ["pas de page"]), first };
  const found = [...seen.found];
  const rest = first ?? seen;
  for (const what of ["head", "day", "go"])
    if (seen[what] !== null && seen[what] !== rest[what])
      found.push(`${what} bouge : ${String(rest[what])} px, puis ${String(seen[what])} px`);
  const room = await page.evaluate(underPanel);
  if (!scene.name.endsWith("aide") && room < 0)
    found.push(`la dernière recherche reste sous le panneau (${String(room)} px)`);
  await page.close();
  return { failed: report(labelOf(size, scene.name), found), first: rest };
}

async function touches(browser, size) {
  const page = await start(browser, size, {});
  const found = [];
  const expect = async (what, expression, wanted) => {
    const seen = await page.evaluate(expression);
    if (seen !== wanted) found.push(`${what} : « ${String(seen)} », pas « ${String(wanted)} »`);
  };
  const value = `${RANGE}.value`;
  const left = `/restants aujourd’hui.*?: (\\d+)/.exec(document.querySelector('${byId("donation-day-left")}').ariaLabel)[1]`;
  await drag(page, { range: RANGE, thumb: THUMB }, 1);
  await expect("tiré au bout, tout ce qui est possible", value, "17");
  await expect("le bouton dit combien", textOf("donate-network"), "Donner × 17");
  await page.evaluate(`document.querySelector('${byId("donation-max")}').focus()`);
  await page.evaluate(`${RANGE}.focus()`);
  await page.call("Input.dispatchKeyEvent", {
    type: "keyDown",
    key: "Home",
    code: "Home",
    windowsVirtualKeyCode: 36,
  });
  await sleep(200);
  await expect("Début, un seul don", value, "1");
  await page.tap(byId("donate-network"));
  await sleep(1500);
  await expect("un don, un de moins", left, "16");
  await expect("le curseur revient à un", value, "1");
  await press("donation-max")(page);
  await page.evaluate(
    `(() => { const b = document.querySelector('${byId("donate-network")}'); b.click(); b.click(); })()`,
  );
  await sleep(1500);
  await expect("un double toucher ne donne qu'un lot", left, "0");
  await expect(
    "le bouton est éteint",
    `document.querySelector('${byId("donate-network")}').disabled`,
    true,
  );
  await touch(page, byId("legend-open"));
  await page.evaluate(`document.querySelector('${byId("legend-open")}').focus()`);
  await page.call("Input.dispatchKeyEvent", {
    type: "keyDown",
    key: "Escape",
    code: "Escape",
    windowsVirtualKeyCode: 27,
  });
  await sleep(200);
  await expect("Échap ferme l'aide", `document.querySelector('${byId("legend")}') === null`, true);
  await page.close();
  return report(labelOf(size, "touchers"), found);
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let failed = 0;
  for (const size of SIZES) {
    if (WIDTH !== null && WIDTH !== `${String(size.width)}x${String(size.height)}`) continue;
    await alone(PORT, async (browser) => {
      let first = null;
      for (const scene of SCENES) {
        if (ONLY !== null && !new RegExp(ONLY).test(scene.name)) continue;
        const result = await oneScene(browser, size, scene, first);
        first = result.first;
        failed += result.failed ? 1 : 0;
      }
      if (ONLY === null || new RegExp(ONLY).test("touchers"))
        failed += (await touches(browser, size)) ? 1 : 0;
    });
  }
  console.log(failed === 0 ? "Le panneau ne bouge pas." : `${String(failed)} cas en échec.`);
  process.exitCode = failed === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
