const fs = require("node:fs");
const { sleep } = require("../video/navigateur.cjs");
const { SLOW, alone, byId, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, openTrial } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const PORT = 9458;
const MINUTE = 60_000;

const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
  { width: 412, height: 900 },
  { width: 812, height: 375 },
  { width: 1280, height: 800 },
];

const SCENES = [
  { name: "fermee", change: "state.research = null;", pick: "evolution-frenzy" },
  { name: "repos", change: "state.research = null;" },
  {
    name: "en-cours",
    change: `state.research = { evolution: "pursuit", toLevel: 2, endsAt: state.now + ${String(14 * MINUTE)} };
      state.boostMs = 7_200_000;`,
  },
];

const stateOf = (change) => `${SLOW}
  state.now = Date.now();
  state.zone = 0;
  Object.assign(state.organelles, { nucleus: 6, plasmid: 5, reticulum: 5, vacuole: 12 });
  Object.assign(state.evolutions, { ferocity: 5, pursuit: 1, plunder: 5 });
  state.resources = { sugar: 66_940e6, bricks: 10_335e6, proteins: 906e6 };
  ${change}`;

const measure = `(() => {
  const box = (selector) => document.querySelector(selector)?.getBoundingClientRect() ?? null;
  const helps = document.querySelectorAll('${byId("legend-open")}');
  const help = helps[0]?.getBoundingClientRect() ?? null;
  const tag = box('${byId("evolution-detail")} .tree-detail-tag');
  const title = box('${byId("evolution-detail")} .tree-detail-title');
  const root = box('${byId("evolutions")}');
  const first = [...document.querySelector('${byId("evolutions")}').children]
    .map((one) => one.getBoundingClientRect())
    .find((one) => one.height > 1);
  const middle = help && document.elementFromPoint(help.x + 22, help.y + 22);
  return {
    count: helps.length,
    gap: Math.round(first.top - root.top),
    first: Math.round(first.height),
    tree: Math.round(box(".research-tree").top - root.top),
    after: help !== null && help.left >= tag.right,
    level: help !== null && Math.abs(help.y + 22 - (title.y + title.height / 2)) < 6,
    touchable: middle?.closest('${byId("legend-open")}') !== null && middle !== null,
    size: help?.height ?? 0,
    sideways: document.documentElement.scrollWidth > innerWidth,
  };
})()`;

const legendSeen = `(() => {
  const legend = document.querySelector('${byId("legend")}');
  if (legend === null) return null;
  const { top } = legend.getBoundingClientRect();
  const bar = document.querySelector(".tabbar").getBoundingClientRect();
  const limit = innerWidth < 1100 ? bar.top : innerHeight;
  const lines = [...legend.querySelectorAll("li")].filter((one) => {
    const { left, top: up, bottom } = one.getBoundingClientRect();
    return bottom <= limit && one.contains(document.elementFromPoint(left + 60, (up + bottom) / 2));
  });
  return { top: Math.round(top), lines: lines.length };
})()`;

async function oneScene(browser, size, scene) {
  const page = await browser.page({
    ...size,
    scale: 2,
    mobile: Math.min(size.width, size.height) < 768,
  });
  try {
    await openTrial(page, {
      base: BASE,
      tier: 12,
      change: stateOf(scene.change),
      local: {
        ...NO_TUTORIAL,
        "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season"]),
      },
    });
    await touch(page, byId("tab-evolve"));
    await sleep(500);
    if (scene.pick !== undefined) await touch(page, byId(scene.pick));
    await page.evaluate("scrollTo(0, 0)");
    await sleep(300);
    if (size.height <= 640 && scene.name === "en-cours")
      await page.evaluate(
        `document.querySelector('${byId("legend-open")}').scrollIntoView({ block: "center" })`,
      );
    const seen = await page.evaluate(measure);
    await shoot(page, OUT, size, `${scene.name}-1-ferme`);
    await touch(page, byId("legend-open"));
    const open = await page.evaluate(legendSeen);
    await shoot(page, OUT, size, `${scene.name}-2-ouvert`);
    const found = [];
    if (scene.pick !== undefined) {
      await touch(page, byId("legend-open"));
      await touch(page, byId("need-venom"));
      const title = await page.evaluate(
        `document.querySelector('${byId("evolution-detail")} h3').textContent`,
      );
      if (title !== "Toxines") found.push(`le lien mène à « ${title} »`);
    }
    if (seen.count !== 1) found.push(`${String(seen.count)} « ? » au lieu d'un`);
    if (!seen.after || !seen.level) found.push("le « ? » n'est pas à droite du niveau");
    if (!seen.touchable) found.push("le « ? » est couvert");
    if (seen.size < 44) found.push(`le « ? » mesure ${String(seen.size)} px`);
    if (seen.gap > 1) found.push(`${String(seen.gap)} px vides en haut`);
    if (scene.name === "repos" && seen.tree > 8)
      found.push(`${String(seen.tree)} px au-dessus de l'arbre`);
    if (seen.sideways) found.push("la page défile de côté");
    if (open === null || open.lines < 2) found.push(`aide illisible (${JSON.stringify(open)})`);
    console.log(
      `${found.length === 0 ? "ok   " : "ÉCHEC"} ${String(size.width)} ${scene.name} ${JSON.stringify({ ...seen, open })}\n  ${found.join("\n  ")}`,
    );
    return found.length;
  } finally {
    await page.close();
  }
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let failed = 0;
  for (const size of SIZES)
    for (const scene of SCENES)
      failed += await alone(PORT, (browser) => oneScene(browser, size, scene));
  process.exitCode = failed === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
