const fs = require("node:fs");
const { sleep } = require("../video/navigateur.cjs");
const { stateOf } = require("./centrosome-etats.cjs");
const { FROZEN, alone, byId, cropped, drag, keyboard, openBuilding } = require("./gestes.cjs");
const { key, openMap, shoot, textOf, touch } = require("./gestes.cjs");
const { BLOCKS, NO_TUTORIAL, loadWithout, openTrial } = require("./partie.cjs");
const { ARMY, BIRTHS, CLOSED, SCENES, TWO, YOUNG, lots } = require("./spliceosome-etats.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const ONLY = process.argv[4] === undefined ? null : Number(process.argv[4]);
const NAMED = process.argv[5] ?? null;
const PORT = 9472;
const TIER = 12;
const SIZES = [
  { width: 320, height: 568, keyboard: 253 },
  { width: 375, height: 812, keyboard: 291 },
  { width: 1280, height: 800, keyboard: 0 },
];
const PARTY = "o27.partie-essai.v1";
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
    first: box(".troop-slider"), bottom: innerHeight - edge(tray).bottom,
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

async function toTheQueue(page) {
  await page.tap(byId("splice-way-locked"));
  await sleep(300);
  const found = [];
  if ((await page.evaluate("document.activeElement?.id")) !== "births-list")
    found.push("« Voir la file » ne donne pas le focus à la liste");
  if (await page.evaluate(shown("splice-way-locked")))
    found.push("« Voir la file » reste, file ouverte");
  if (!(await page.evaluate(shown("splice-why-locked"))))
    found.push("la phrase du refus disparaît");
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
    if (
      scene.locked !== undefined &&
      (await page.evaluate(textOf("splice-locked"))) !== scene.locked[scene.lang ?? "fr"]
    )
      found.push(`les ${scene.locked.fr} enfermées ne sont pas écrites`);
    if (scene.why === "splice-why-locked") found.push(...(await toTheQueue(page)));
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
    await page.tap(byId("troop-role-defend"));
    await page.tap(byId("troop-pick-armored"));
    await sleep(100);
    if (
      await page.evaluate(
        `(document.querySelector('${byId("stage-splice")}')?.offsetHeight ?? 0) > 0`,
      )
    ) {
      await page.tap(byId("stage-splice"));
      await sleep(1200);
      if ((await page.evaluate(target)) !== "guardian") found.push("le lien n'ouvre pas la troupe");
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

const still = `(() => {
  const box = (one) => one.getBoundingClientRect();
  const board = box(document.querySelector(".page-closed .lens"));
  const slots = [...document.querySelectorAll(".slot.is-still")];
  const name = (one) => one.dataset.testid.slice(13);
  const found = [];
  for (const one of slots) {
    const [round, label] = [box(one), box(one.querySelector(".slot-level"))];
    if (round.left < board.left || round.right > board.right || round.top < board.top)
      found.push(name(one) + " sort de la planche");
    for (const other of slots.filter((two) => two !== one)) {
      const { left, top, width } = box(other);
      const [x, y] = [left + width / 2, top + width / 2];
      const near = [Math.max(label.left, Math.min(x, label.right)), Math.max(label.top, Math.min(y, label.bottom))];
      if (Math.hypot(near[0] - x, near[1] - y) < width / 2)
        found.push("le niveau de " + name(one) + " couvre " + name(other));
    }
  }
  if (slots.length !== 12) found.push(slots.length + " médaillons au lieu de 12");
  if (document.documentElement.scrollWidth > innerWidth) found.push("la page défile de côté");
  return found;
})()`;

async function closedSeason(browser, size) {
  const page = await start(browser, size, { rank: 5, change: CLOSED });
  try {
    await shoot(page, OUT, size, "saison-fermee");
    return await page.evaluate(still);
  } finally {
    await page.close();
  }
}

async function withoutPage(browser, size) {
  const found = [];
  for (const how of Object.keys(BLOCKS)) {
    const page = await start(browser, size, { rank: 3 });
    try {
      await loadWithout(page, BASE, { how, part: "SplicePanel" });
      await openBuilding(page, "spliceosome");
      await shoot(page, OUT, size, how);
      if (await page.evaluate(shown("troop-tray"))) found.push(`${how} : la page est venue`);
    } finally {
      await page.close();
    }
  }
  return found;
}

async function unbuilt(browser, size) {
  const page = await start(browser, size, { rank: 3, built: 0 });
  try {
    await openBuilding(page, "spliceosome");
    await shoot(page, OUT, size, "niveau-0");
    const found = (await page.evaluate(shown("splices"))) ? ["la page avant le bâtiment"] : [];
    if (!(await page.evaluate(shown("sheet")))) found.push("aucune fiche");
    return found;
  } finally {
    await page.close();
  }
}

async function allLocked(browser, size) {
  const change = lots([["hunter", "toxic", 25]]);
  const page = await start(browser, size, { rank: 3, troops: {}, change });
  try {
    await openMap(page);
    await touch(page, PREY, 1);
    await shoot(page, OUT, size, "envoi-toutes-enfermees");
    const said = await page.evaluate(
      `document.querySelector('[role="dialog"]')?.textContent ?? ""`,
    );
    return /Spliceosome/.test(said) ? [] : [`l'envoi ne dit pas où elles sont : ${said}`];
  } finally {
    await page.close();
  }
}

async function typing(browser, size) {
  if (size.keyboard === 0) return [];
  const page = await start(browser, size, { rank: 3 });
  try {
    await openBuilding(page, "spliceosome");
    await page.tap(byId("slider-field"));
    await page.call("Input.insertText", { text: "3" });
    await keyboard(page, size.keyboard);
    const seen = await page.evaluate(measure);
    await shoot(page, OUT, size, "clavier");
    const found = problems("clavier", { ...seen, figure: 48 }, null);
    if (Math.abs(seen.bottom - size.keyboard) > 1)
      found.push("le panneau n'est pas sur le clavier");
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
        ["saison-fermee", closedSeason],
        ["sans-la-page", withoutPage],
        ["niveau-0", unbuilt],
        ["envoi-toutes-enfermees", allLocked],
        ["clavier", typing],
      ])
        if (wanted(name)) failed += report(size, name, await step(browser, size));
    });
  process.exitCode = failed === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
