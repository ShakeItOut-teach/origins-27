const fs = require("node:fs");
const { sleep } = require("../video/navigateur.cjs");
const { stateOf } = require("./centrosome-etats.cjs");
const { FROZEN, alone, byId, cropped, drag, openBuilding } = require("./gestes.cjs");
const { key, openMap, shoot, textOf, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, openTrial } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const ONLY = process.argv[4] === undefined ? null : Number(process.argv[4]);
const NAMED = process.argv[5] ?? null;
const PORT = 9472;
const TIER = 12;
const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
];
const PARTY = "o27.partie-essai.v1";
const YOUNG = { hunter: 42, armored: 30, swift: 20 };
const ARMY = { ...YOUNG, toxic: 60, guardian: 24, scout: 18, rotifer: 36, tardigrade: 9 };

const lots = (list) => `${FROZEN}
  state.splicing = {
    nextAt: state.now + 60_000,
    lots: ${JSON.stringify(list)}.map(([troop, into, count]) => ({
      troop, into, count, remaining: count, at: state.now - 600_000,
      price: { sugar: 100_000_000, bricks: 60_000_000, proteins: 5_000_000 },
    })),
  };`;
const TWO = [
  ["hunter", "toxic", 25],
  ["armored", "tardigrade", 12],
];
const SIX = [...TWO, ...TWO, ...TWO];
const LONG = [
  ["hunter", "eurypterid", 98_700],
  ["armored", "trilobite", 1200],
  ["hunter", "toxic", 98_700],
];
const BIRTHS = `
  state.training = { troop: "swift", remaining: 8, nextAt: state.now + 60_000 };`;

const SCENES = [
  { name: "choix", into: "toxic", rank: 3 },
  { name: "ouverture", into: "toxic", rank: 2, troops: YOUNG, lone: true },
  { name: "lvl-max", rank: 5, touch: "splice-top", into: "eurypterid" },
  { name: "ressources-manquantes", rank: 3, amounts: [165_000, 150_000, 0], why: "birth-missing" },
  { name: "file-en-cours", rank: 3, change: lots(TWO) },
  { name: "file-depliee", rank: 3, change: lots(TWO), touch: "births-line" },
  { name: "longue-file", rank: 5, change: lots(LONG) },
  { name: "longue-file-depliee", rank: 5, change: lots(LONG), touch: "births-line" },
  { name: "file-pleine", rank: 3, change: lots(SIX), why: "splice-why-busy" },
  {
    name: "toutes-enfermees",
    ...{ rank: 3, troops: { swift: 5 }, change: lots(TWO), touch: "troop-role-frappe" },
    why: "splice-why-locked",
  },
  { name: "aucune", rank: 3, troops: { swift: 0 }, why: "splice-why-none" },
  { name: "aide", rank: 3, touch: "legend-open", tall: true },
  {
    name: "immense",
    ...{ rank: 5, amounts: [90_000_000, 80_000_000, 9_000_000] },
    troops: { hunter: 1_234_567, toxic: 98_765, armored: 45_678, rotifer: 9_876 },
    change: lots([
      ["hunter", "eurypterid", 123_456],
      ["armored", "trilobite", 98_765],
    ]),
  },
];

const measure = `(() => {
  const edge = (element) => element.getBoundingClientRect();
  const box = (selector) => {
    const element = document.querySelector(selector);
    if (element === null) return null;
    const { top, left, width, height } = edge(element);
    return [top, left, width, height].map((n) => Math.round(n * 2) / 2).join(" ");
  };
  const panel = document.querySelector('[data-testid="splices"]');
  const view = document.querySelector('[data-testid="troops-view"]');
  const tray = document.querySelector('[data-testid="troop-tray"]');
  const named = (one) => one.dataset.testid ?? (one.className || one.tagName);
  const said = [...panel.querySelectorAll("p, strong, span, small, button, li")]
    .filter((one) => one.closest(".births-lots, .slider-track, .troop-glyph, .stat-glyph") === null);
  const stage = document.querySelector(".splice-stage");
  const words = [...(stage?.querySelectorAll(".splice-words, .splice-worth") ?? [])];
  return {
    stage: box(".splice-stage, .birth-list"), roles: box(".army-roles"), levels: box(".army-levels"),
    queue: box(".births"), tray: box('[data-testid="troop-tray"]'), go: box(".troop-tray-go"),
    first: box(".troop-slider"),
    wide: said.filter((one) => one.clientWidth > 0 && one.scrollWidth > one.clientWidth + 1
      && getComputedStyle(one).display !== "inline").map(named),
    out: said.filter((one) => edge(one).width > 0
      && (edge(one).right > edge(panel).right + 1 || edge(one).left < edge(panel).left - 1)).map(named),
    cut: [...tray.querySelectorAll("button, p, label, .troop-refusal > *")].filter((one) =>
      edge(one).width > 0 && (edge(one).bottom > edge(tray).bottom || edge(one).top < edge(tray).top - 1)).map(named),
    small: [...panel.querySelectorAll("button")].filter((one) => edge(one).width > 0
      && (edge(one).height < 43.5 || edge(one).width < 43.5) && !one.classList.contains("link-button")).map(named),
    spills: words.some((one) => edge(one).bottom > edge(stage).bottom + 1 || edge(one).top < edge(stage).top),
    figure: Math.round(edge(document.querySelector(".is-target .troop-glyph") ?? panel).height),
    scrolls: view.scrollHeight > view.clientHeight + 1,
    sideways: document.documentElement.scrollWidth > innerWidth,
    marks: document.querySelectorAll("[data-alive]").length,
  };
})()`;

const PREY = '[data-testid="cut-target-prey"]';

const FIXED = ["stage", "roles", "levels", "queue", "tray", "go", "first"];

function problems(what, seen, first) {
  const found = [];
  for (const part of first === null ? [] : FIXED)
    if (seen[part] !== first[part])
      found.push(`${what} : ${part} passe de ${String(first[part])} à ${String(seen[part])}`);
  for (const [name, said] of [
    ["wide", "texte trop large"],
    ["out", "hors de la fiche"],
    ["cut", "coupé dans le panneau"],
    ["small", "trop petit à toucher"],
  ])
    if (seen[name].length > 0) found.push(`${what} : ${said} (${seen[name].join(", ")})`);
  if (seen.spills) found.push(`${what} : les mots sortent de la scène`);
  if (seen.figure < 48) found.push(`${what} : la grande troupe ne fait que ${seen.figure} px`);
  if (seen.sideways) found.push(`${what} : la fiche défile de côté`);
  return found;
}

async function start(browser, size, scene) {
  const page = await browser.page({ ...size, scale: 2, mobile: size.width < 768 });
  await openTrial(page, {
    base: BASE,
    tier: TIER,
    change: stateOf({
      ...{ troops: ARMY, change: FROZEN },
      ...scene,
      organelles: { spliceosome: scene.built ?? 12, nursery: 12 },
    }),
    local: {
      ...NO_TUTORIAL,
      "o27.plus-loin.vu": "1",
      "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories"]),
      ...(scene.lang === undefined ? {} : { "o27.langue": scene.lang }),
    },
  });
  return page;
}

const shown = (id) => `document.querySelector('${byId(id)}') !== null`;
const inFront = (id) => `(() => {
  const element = document.querySelector('${byId(id)}');
  if (element === null) return false;
  element.scrollIntoView({ block: "center" });
  const { left, top, width, height } = element.getBoundingClientRect();
  const seen = document.elementFromPoint(left + width / 2, top + height / 2);
  return seen !== null && (element.contains(seen) || seen.contains(element));
})()`;
const field = `document.querySelector('${byId("slider-field")}').value`;
const saved = (path) => `JSON.parse(localStorage.getItem("${PARTY}")).${path}`;
const target = `document.querySelector(".is-target")?.dataset.testid.slice(12) ?? null`;

async function everyTroop(page, first) {
  const found = [];
  const ids = (selector) =>
    page.evaluate(`[...document.querySelectorAll("${selector}")].map((one) => one.dataset.testid)`);
  for (const role of await ids(".army-role")) {
    await page.tap(byId(role));
    for (const troop of await ids(".army-level")) {
      await page.tap(byId(troop));
      await sleep(80);
      found.push(...problems(troop, await page.evaluate(measure), first));
      await page.tap(byId("splice-top"));
      await sleep(80);
      found.push(...problems(`${troop}, Lvl max`, await page.evaluate(measure), first));
      await page.tap(byId("splice-top"));
    }
  }
  return found;
}

async function numbers(page, size, first) {
  const found = [];
  const expect = async (what, expression, wanted) => {
    const seen = await page.evaluate(expression);
    if (seen !== wanted) found.push(`${what} : « ${String(seen)} » au lieu de « ${wanted} »`);
  };
  await page.tap(byId("troop-role-frappe"));
  await page.tap(byId("troop-pick-hunter"));
  await sleep(100);
  await expect("à l'ouverture, toutes les libres", field, "42");
  await drag(page, { range: `document.querySelector('${byId("slider-range")}')`, thumb: 28 }, 0.5);
  await expect("glissé à moitié", field, "21");
  const before = await page.evaluate(saved("resources.sugar"));
  await page.tap(".troop-tray-go");
  await sleep(200);
  await expect("la moitié part", saved("troops.hunter"), 21);
  await expect("« Annuler », et rien de plus", textOf("undo-splicing"), "Annuler");
  found.push(...problems("juste après l'ordre", await page.evaluate(measure), first));
  await shoot(page, OUT, size, "annulation-avant");
  await page.press(key("Tab", 9));
  await page.tap(byId("undo-splicing"));
  await sleep(200);
  await expect("annulé : elles reviennent", saved("troops.hunter"), 42);
  await expect("annulé : la file est vide", shown("splicing"), false);
  if ((await page.evaluate(saved("resources.sugar"))) < before) found.push("tout n'est pas rendu");
  await shoot(page, OUT, size, "annulation-apres");
  return found;
}

async function oneScene(browser, size, scene) {
  const page = await start(browser, size, scene);
  try {
    await openBuilding(page, "spliceosome");
    if (scene.touch !== undefined) await page.tap(`.sheet ${byId(scene.touch)}`);
    await sleep(500);
    await shoot(page, OUT, size, `${scene.name}${scene.lang === undefined ? "" : "-en"}`);
    const seen = await page.evaluate(measure);
    const found = [...problems(scene.name, seen, null), ...(await page.evaluate(cropped))];
    if (seen.scrolls && scene.tall !== true) found.push("la vue défile");
    if (scene.into !== undefined && (await page.evaluate(target)) !== scene.into)
      found.push(`la cible n'est pas ${scene.into}`);
    if (scene.lone && (await page.evaluate(shown("splice-top"))))
      found.push("« Lvl max » sans second niveau");
    if (scene.why !== undefined && !(await page.evaluate(shown(scene.why))))
      found.push(`le refus ${scene.why} n'est pas montré`);
    if (scene.name === "choix" && scene.lang === undefined) {
      found.push(...(await everyTroop(page, seen)));
      found.push(...(await numbers(page, size, seen)));
    }
    return found;
  } finally {
    await page.close();
  }
}

async function elsewhere(browser, size) {
  const page = await start(browser, size, { rank: 3, change: lots(TWO) });
  const found = [];
  try {
    await shoot(page, OUT, size, "plaque");
    if (!(await page.evaluate(shown("slot-spliceosome")))) found.push("absent de la plaque");
    await openBuilding(page, "nursery");
    await page.tap(byId("troop-role-frappe"));
    await page.tap(byId("troop-pick-hunter"));
    await sleep(300);
    await shoot(page, OUT, size, "enfermees-centrosome");
    if ((await page.evaluate(textOf("stage-locked"))) !== "25")
      found.push("le Centrosome ne dit pas les 25 enfermées");
    if (
      await page.evaluate(
        `(document.querySelector('${byId("stage-splice")}')?.offsetHeight ?? 0) > 0`,
      )
    ) {
      await page.tap(byId("stage-splice"));
      await sleep(1200);
      if ((await page.evaluate(target)) !== "toxic") found.push("le lien n'ouvre pas la troupe");
    }
    await touch(page, `[role="dialog"] ${byId("glyph-close")}`);
    if (await page.evaluate(shown("troops-view"))) found.push("la fiche ne se ferme pas");
    await openMap(page);
    await touch(page, PREY, 1);
    if (!(await page.evaluate(inFront("party-locked"))))
      found.push("l'envoi ne dit pas les enfermées");
    await shoot(page, OUT, size, "enfermees-envoi");
  } finally {
    await page.close();
  }
  return found;
}

async function together(browser, size) {
  const change = `${lots(TWO).replace(FROZEN, "")}${BIRTHS}`;
  const page = await start(browser, size, { rank: 3, troops: { hunter: 10 }, change });
  const found = [];
  try {
    await sleep(6000);
    const [swift, toxic] = [
      await page.evaluate(saved("troops.swift")),
      await page.evaluate(saved("troops.toxic")),
    ];
    if (swift === 0 || toxic === 0)
      found.push(`une file attend l'autre : ${swift} nées, ${toxic} transformées`);
  } finally {
    await page.close();
  }
  return found;
}

async function closedBefore(browser, size) {
  const page = await start(browser, size, { rank: 1, troops: YOUNG, built: 0 });
  try {
    const there = `[...document.querySelectorAll("[data-testid], [aria-label]")]
      .some((one) => /splic/i.test(one.dataset.testid + one.getAttribute("aria-label")))`;
    const found = (await page.evaluate(there)) ? ["il se voit avant la recherche (F-03)"] : [];
    await openBuilding(page, "nursery");
    if (await page.evaluate(shown("stage-splice"))) found.push("« Transformer » avant l'heure");
    return found;
  } finally {
    await page.close();
  }
}

function report(size, name, found) {
  const label = `${String(size.width)}x${String(size.height)}-${name}`;
  console.log(found.length === 0 ? `ok    ${label}` : `ÉCHEC ${label}\n  ${found.join("\n  ")}`);
  return found.length === 0 ? 0 : 1;
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let failed = 0;
  const wanted = (name) => NAMED === null || NAMED === name;
  for (const size of SIZES.filter(({ width }) => ONLY === null || ONLY === width))
    await alone(PORT, async (browser) => {
      for (const lang of [undefined, "en"])
        for (const scene of SCENES.filter(({ name }) => wanted(name))) {
          const found = await oneScene(browser, size, { ...scene, lang });
          failed += report(size, `${scene.name}${lang === undefined ? "" : "-en"}`, found);
        }
      for (const [name, step] of [
        ["avant-la-recherche", closedBefore],
        ["ailleurs", elsewhere],
        ["deux-files", together],
      ])
        if (wanted(name)) failed += report(size, name, await step(browser, size));
    });
  process.exitCode = failed === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
