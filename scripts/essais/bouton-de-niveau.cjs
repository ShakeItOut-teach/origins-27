const fs = require("node:fs");
const { sleep } = require("../video/navigateur.cjs");
const { SLOW, alone, byId, closeSheet, openBuilding, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, openTrial } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const ONLY = process.argv[4] === "tout" ? null : (process.argv[4] ?? null);
const WIDTH = process.argv[5] === undefined ? null : Number(process.argv[5]);
const PORT = 9457;
const MICRO = 1_000_000;
const HOUR = 3_600_000;

const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
];

const LEVELS = {
  nucleus: 18,
  mitochondrion: 17,
  vacuole: 18,
  cilia: 16,
  ribosome: 17,
  nursery: 16,
  wall: 16,
  receptor: 14,
  plasmid: 16,
  reticulum: 16,
  symbiosome: 16,
};
const RICH = [900_000, 900_000, 40_000];

const stateOf = ({ levels = {}, amounts = RICH, change = "", day = 19 }) => `${SLOW}
  state.now = Date.now();
  state.seasonStart = state.now - ${String(day)} * 86_400_000 - ${String(5 * HOUR)};
  state.zone = 0;
  state.energy = 20;
  state.troopRank = 5;
  state.mutations = ["swiftCilia", "thickWall"];
  state.construction = null;
  state.buildQueue = [];
  state.boostMs = 0;
  Object.assign(state.organelles, ${JSON.stringify({ ...LEVELS, ...levels })});
  for (const troop of Object.keys(state.troops)) state.troops[troop] = 0;
  Object.assign(state.troops, { hunter: 40, rotifer: 36, eurypterid: 22 });
  state.resources = {
    sugar: ${String(amounts[0] * MICRO)},
    bricks: ${String(amounts[1] * MICRO)},
    proteins: ${String(amounts[2] * MICRO)},
  };
  ${change}`;

const building = (organelle, toLevel) =>
  `state.construction = { organelle: "${organelle}", toLevel: ${String(toLevel)}, endsAt: state.now + ${String(5.2 * HOUR)}, helped: false };`;
const queue = (names) =>
  `state.buildQueue = ${JSON.stringify(names)}.map(([organelle, toLevel]) => ({ organelle, toLevel, paid: { sugar: 0, bricks: 0, proteins: 0 } }));`;

const AT_REST = ["possible", "trop-cher"];
const EVERY = Object.keys(LEVELS);
const SCENES = [
  { name: "possible", ids: EVERY },
  {
    name: "trop-cher",
    ids: ["mitochondrion", "nursery", "reticulum", "plasmid"],
    of: (id) => ({ amounts: [900, 900, id === "plasmid" ? 0 : 20] }),
  },
  {
    name: "une-autre-s-exprime",
    ids: ["plasmid"],
    pick: "evolution-venom",
    change: `state.research = { evolution: "frenzy", toLevel: 1, endsAt: state.now + ${String(5 * HOUR)} };`,
  },
  { name: "case-fermee", ids: ["plasmid"], pick: "evolution-frenzy" },
  {
    name: "en-chantier",
    ids: ["mitochondrion", "nursery", "reticulum", "plasmid"],
    of: (id) => ({ change: `${building(id, LEVELS[id] + 1)} state.boostMs = 7_200_000;` }),
  },
  {
    name: "bonus-en-chantier",
    ids: ["mitochondrion"],
    change: `${building("mitochondrion", 18)} state.mutations = ["swiftCilia", "quickDivision"];`,
  },
  {
    name: "mettre-en-file",
    ids: ["mitochondrion", "nursery", "reticulum"],
    change: building("cilia", 17),
  },
  {
    name: "file-pleine",
    ids: ["mitochondrion", "nursery", "reticulum"],
    change: `${building("cilia", 17)} ${queue([
      ["wall", 17],
      ["receptor", 15],
      ["plasmid", 17],
      ["wall", 18],
      ["receptor", 16],
    ])}`,
  },
  {
    name: "noyau-d-abord",
    ids: ["mitochondrion", "nursery", "reticulum"],
    levels: { nucleus: 16, mitochondrion: 16 },
  },
  {
    name: "au-plus-haut",
    ids: ["mitochondrion", "nursery", "reticulum"],
    levels: { nucleus: 20, mitochondrion: 20, nursery: 20, reticulum: 20 },
  },
  {
    name: "niveau-maximum",
    ids: ["mitochondrion", "nursery", "reticulum"],
    tier: 10,
    day: 14,
    levels: { nucleus: 20, mitochondrion: 20, nursery: 20, reticulum: 20 },
  },
  {
    name: "reserve-petite",
    ids: ["mitochondrion", "nursery", "reticulum"],
    levels: { vacuole: 4 },
    amounts: [900, 900, 20],
  },
  {
    name: "a-batir",
    ids: ["mitochondrion", "nursery", "wall"],
    of: (id) => ({ levels: { [id]: 0 } }),
  },
  { name: "noyau-organites", ids: ["nucleus"], levels: { cilia: 12, ribosome: 12 } },
];

const measure = `(() => {
  const head = document.querySelector('[data-testid="sheet"] .sheet-head, [data-testid="building-arrival"] .sheet-head');
  if (head === null) return null;
  const pill = head.querySelector(".level-button");
  const above = [head.querySelector(".sheet-icon"), head.querySelector(".sheet-icon + div")];
  const box = (element) => element.getBoundingClientRect();
  const seen = box(pill);
  const inside = [...pill.querySelectorAll("*")].filter((one) => {
    if (one.closest("svg, .level-gauge") !== null) return false;
    const part = box(one);
    return part.right > seen.right || part.left < seen.left || part.bottom > seen.bottom + 1;
  });
  const words = pill.querySelector("strong");
  const side = pill.querySelector(".level-side");
  const free = [4, seen.height - 6].every((down) =>
    document.elementFromPoint(seen.x + 60, seen.y + down)?.closest(".level-button") === pill);
  return {
    under: Math.round(seen.top - Math.max(...above.map((one) => box(one).bottom))),
    left: Math.round(seen.left - box(above[0]).left),
    right: Math.round(box(head).right - seen.right - (box(above[0]).left - box(head).left)),
    height: Math.round(seen.height),
    bottom: Math.round(seen.bottom),
    high: innerHeight,
    out: inside.map((one) => one.className || one.tagName),
    apart: side === null || box(words).right <= box(side).left + 1,
    top: free,
    sideways: document.documentElement.scrollWidth > innerWidth,
  };
})()`;

const whyHidden = `(() => {
  const act = document.querySelector(".tree-detail .tree-detail-act");
  if (act === null) return [];
  const bar = document.querySelector(".tabbar").getBoundingClientRect();
  const limit = innerWidth < 1100 ? bar.top : innerHeight;
  const reasons = [...act.children].filter((one) => !one.matches(".costs, .button"));
  if (reasons.length === 0) return ["aucune raison à côté de « Rechercher »"];
  return reasons.flatMap((one) => {
    const { left, top, bottom, width } = one.getBoundingClientRect();
    const seen = [top + 2, bottom - 2].every((y) =>
      one.contains(document.elementFromPoint(left + Math.min(20, width / 2), y)));
    return seen && bottom <= limit ? [] : ["caché : " + one.textContent];
  });
})()`;

const pinned = (scroll) => `(() => {
  const act = document.querySelector(".tree-detail .tree-detail-act button, .tree-detail button");
  const bar = document.querySelector(".tabbar");
  if (act === null || bar === null) return null;
  if (${String(scroll)}) act.scrollIntoView({ block: "center" });
  const { top, bottom } = act.getBoundingClientRect();
  return { top, bottom, limit: innerWidth < 1100 ? bar.getBoundingClientRect().top : innerHeight };
})()`;

async function start(browser, size, scene) {
  const page = await browser.page({ ...size, scale: 2, mobile: size.width < 768 });
  await openTrial(page, {
    base: BASE,
    tier: scene.tier ?? 12,
    change: stateOf(scene),
    local: {
      ...NO_TUTORIAL,
      "o27.plus-loin.vu": "1",
      "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
    },
  });
  return page;
}

function wrong(id, seen, first) {
  if (seen === null) return [`${id} : pas de bouton de niveau`];
  const found = [];
  if (seen.out.length > 0) found.push(`${id} : dépasse (${seen.out.join(", ")})`);
  if (!seen.apart) found.push(`${id} : le prix touche le mot`);
  if (!seen.top) found.push(`${id} : autre chose couvre le bouton`);
  if (seen.sideways) found.push(`${id} : la page défile de côté`);
  if (seen.bottom > seen.high) found.push(`${id} : le bouton est hors de l'écran`);
  if (Math.abs(seen.left) > 1 || Math.abs(seen.right) > 1)
    found.push(
      `${id} : ${String(seen.left)} px à gauche, ${String(seen.right)} px à droite, pas 0`,
    );
  if (seen.height < 48) found.push(`${id} : ${String(seen.height)} px de haut, moins de 48`);
  if (Math.abs(seen.under - first.under) > 1)
    found.push(`${id} : ${String(seen.under)} px sous la tête, pas ${String(first.under)}`);
  return found;
}

async function oneScene(browser, size, scene, first) {
  const found = [];
  const groups = scene.of === undefined ? [scene.ids] : scene.ids.map((id) => [id]);
  let rest = first;
  for (const ids of groups) {
    const page = await start(browser, size, { ...scene, ...scene.of?.(ids[0]) });
    try {
      for (const id of ids) {
        await openBuilding(page, id);
        const seen = await page.evaluate(measure);
        rest ??= seen;
        found.push(...wrong(id, seen, rest));
        if (scene.pick !== undefined && !(await touch(page, byId(scene.pick))))
          found.push(`${id} : pas de case ${scene.pick}`);
        await shoot(page, OUT, size, `${scene.name}-${id}`);
        const act = await page.evaluate(pinned(!AT_REST.includes(scene.name)));
        if (act !== null && (act.bottom > act.limit + 1 || act.top < 0))
          found.push(
            `${id} : « Rechercher » passe sous la barre (${String(act.bottom)} > ${String(act.limit)})`,
          );
        if (["trop-cher", "une-autre-s-exprime"].includes(scene.name))
          found.push(...(await page.evaluate(whyHidden)).map((why) => `${id} : ${why}`));
        await closeSheet(page);
      }
    } finally {
      await page.close();
    }
  }
  const label = `${String(size.width)}x${String(size.height)}-${scene.name}`;
  console.log(found.length === 0 ? `ok    ${label}` : `ÉCHEC ${label}\n  ${found.join("\n  ")}`);
  return { failed: found.length > 0, rest };
}

const testId = `document.activeElement?.dataset?.testid ?? document.activeElement?.tagName`;

async function touches(browser, size) {
  const page = await start(browser, size, {});
  const found = [];
  const expect = async (what, expression, wanted) => {
    const seen = await page.evaluate(expression);
    if (seen !== wanted)
      found.push(`${what} : « ${String(seen)} » au lieu de « ${String(wanted)} »`);
  };
  try {
    await openBuilding(page, "reticulum");
    await page.tap(byId("sheet-action"));
    await sleep(400);
    await expect(
      "un toucher lance le chantier",
      `!!document.querySelector('${byId("sheet-building")}')`,
      true,
    );
    await expect(
      "la page reste ouverte",
      `!!document.querySelector('${byId("building-arrival")}')`,
      true,
    );
    await expect("le focus reste sur la tête", testId, "building-arrival");
    await expect(
      "« Annuler » se voit aussitôt",
      `!!document.querySelector('${byId("undo-construction")}')`,
      true,
    );
    await shoot(page, OUT, size, "toucher-1-lance");
    await page.tap(byId("undo-construction"));
    await sleep(400);
    await expect(
      "annulé, le bouton revient",
      `!!document.querySelector('${byId("sheet-action")}')
        && document.querySelector('${byId("sheet-building")}') === null`,
      true,
    );
    await page.tap(byId("legend-open"));
    await sleep(900);
    await shoot(page, OUT, size, "toucher-2-aide");
    await openBuilding(page, "mitochondrion");
    await page.tap(`.sheet ${byId("legend-open")}`);
    await sleep(900);
    await expect(
      "« Aller plus loin » est derrière le « ? »",
      `!!document.querySelector('${byId("sheet-legend")} ${byId("sheet-go-further")}')`,
      true,
    );
    await shoot(page, OUT, size, "toucher-3-aide-mitochondrie");
  } finally {
    await page.close();
  }
  const label = `${String(size.width)}x${String(size.height)}-touchers`;
  console.log(found.length === 0 ? `ok    ${label}` : `ÉCHEC ${label}\n  ${found.join("\n  ")}`);
  return found.length > 0;
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let failed = 0;
  for (const size of SIZES.filter((one) => WIDTH === null || one.width === WIDTH)) {
    let rest = null;
    for (const scene of SCENES.filter((one) => ONLY === null || one.name === ONLY)) {
      const first = rest;
      const result = await alone(PORT, (browser) => oneScene(browser, size, scene, first));
      rest = result.rest;
      failed += result.failed ? 1 : 0;
    }
    if (ONLY === null || ONLY === "touchers")
      failed += (await alone(PORT, (browser) => touches(browser, size))) ? 1 : 0;
  }
  console.log(
    failed === 0 ? "Un seul bouton, une seule place." : `${String(failed)} cas en échec.`,
  );
  process.exitCode = failed === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
