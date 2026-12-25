const fs = require("node:fs");
const { sleep } = require("../video/navigateur.cjs");
const { CALM, SCENES, stateOf } = require("./centrosome-etats.cjs");
const {
  alone,
  byId,
  closeSheet,
  cropped,
  drag,
  key,
  keyboard,
  openBuilding,
  shoot,
} = require("./gestes.cjs");
const { NO_TUTORIAL, load, openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const ONLY = process.argv[4] === undefined ? null : Number(process.argv[4]);
const NAMED = process.argv[5] ?? null;
const PORT = 9456;
const TIER = 12;
const LAST = "o27.derniere-naissance.v1";
const LOW = { width: 375, height: 553, keyboard: 260 };
const SHORT = { width: 667, height: 330, keyboard: 0 };
const SIZES = [
  { width: 320, height: 568, keyboard: 253 },
  { width: 375, height: 812, keyboard: 291 },
  { width: 1280, height: 800, keyboard: 0 },
];

const measure = `(() => {
  const box = (selector) => {
    const element = document.querySelector(selector);
    if (element === null) return null;
    const { top, left, width, height } = element.getBoundingClientRect();
    return [top, left, width, height].map((n) => Math.round(n * 2) / 2).join(" ");
  };
  const troops = document.querySelector('[data-testid="troops"]');
  const view = document.querySelector('[data-testid="troops-view"]');
  const tray = document.querySelector('[data-testid="troop-tray"]');
  const edge = (element) => element.getBoundingClientRect();
  const births = document.querySelector(".birth-list");
  const words = document.createRange();
  const wait = document.querySelector('[data-testid="need-day"]');
  if (wait !== null) words.selectNodeContents(wait);
  const said = [...troops.querySelectorAll("p, h3, span, small, strong, button, li")]
    .filter((one) => one.closest(".births-lots, .slider-track, .troop-glyph") === null);
  const wide = said.filter((one) => one.scrollWidth > one.clientWidth + 1 && one.clientWidth > 0
    && getComputedStyle(one).display !== "inline");
  const out = said.filter((one) => edge(one).width > 0
    && (edge(one).right > edge(troops).right || edge(one).left < edge(troops).left));
  const inTray = [...tray.querySelectorAll("button, p, label, .troop-refusal, .troop-refusal > *")]
    .filter((one) => edge(one).width > 0
      && (edge(one).bottom > edge(tray).bottom || edge(one).top < edge(tray).top - 1));
  const over = [...troops.querySelectorAll(".troop-tray-price > *, .troop-refusal > *")]
    .filter((one, at, all) => all[at + 1]?.parentElement === one.parentElement
      && edge(one).right > edge(all[at + 1]).left + 1);
  return {
    stage: box(".troop-stage, .birth-list"),
    roles: box(".army-roles"),
    levels: box(".army-levels"),
    queue: box(".births"),
    tray: box('[data-testid="troop-tray"]'),
    go: box(".troop-tray-go"),
    first: box(".troop-slider, .troop-tray > :first-child"),
    bottom: innerHeight - edge(tray).bottom,
    over: edge(tray).top < edge(document.querySelector(".sheet > .sheet-head")).bottom - 1,
    wide: wide.map((one) => one.className || one.tagName),
    out: out.map((one) => one.className || one.tagName),
    cut: [...inTray, ...over].map((one) => one.className || one.tagName),
    spills: getComputedStyle(view).visibility === "visible" && [...document.querySelectorAll(".troop-stage > *")].some((one) =>
      edge(one).bottom > edge(one.parentElement).bottom + 1 || edge(one).top < edge(one.parentElement).top - 1),
    waits: wait !== null && edge(wait).height > 0,
    lines: new Set([...words.getClientRects()].map((one) => Math.round(one.top))).size,
    touches: wait !== null && (edge(words).bottom >= edge(document.querySelector(".troop-tray-actions")).top
      || edge(words).top <= edge(document.querySelector(".troop-slider")).bottom),
    lost: births !== null && edge(births.firstElementChild).top < edge(births).top - 1,
    scrolls: view.scrollHeight > view.clientHeight + 1,
    sideways: document.documentElement.scrollWidth > innerWidth || view.scrollWidth > view.clientWidth,
    ends: document.querySelectorAll('[data-testid="undo-training"], .births-left').length,
  };
})()`;

const FIXED = ["stage", "roles", "levels", "queue", "tray", "go", "first"];

function problems(what, seen, first) {
  const found = [];
  for (const part of first === null ? [] : FIXED.filter((one) => first[one] !== undefined))
    if (seen[part] !== first[part])
      found.push(`${what} : ${part} passe de ${String(first[part])} à ${String(seen[part])}`);
  if (seen.wide.length > 0) found.push(`${what} : texte trop large (${seen.wide.join(", ")})`);
  if (seen.out.length > 0) found.push(`${what} : hors de la fiche (${seen.out.join(", ")})`);
  if (seen.cut.length > 0) found.push(`${what} : coupé dans le panneau (${seen.cut.join(", ")})`);
  if (seen.spills) found.push(`${what} : la troupe sort de sa place`);
  if (seen.lines > 1) found.push(`${what} : la phrase d'attente prend ${seen.lines} lignes`);
  if (seen.touches) found.push(`${what} : la phrase d'attente touche le chemin ou un bouton`);
  if (seen.lost) found.push(`${what} : le premier lot est hors de la liste`);
  if (seen.sideways) found.push(`${what} : la fiche défile de côté`);
  return found;
}

const LONG_HEADS = ["rien", "affame", "attente", "reserve-petite", "a-batir", "chantier"];
const TALL_ON_SMALL = ["affame", "reserve-petite", "a-batir", "chantier"];
const isTall = (scene, size) =>
  scene.name === "aide" || (size.width < 360 && TALL_ON_SMALL.includes(scene.name));
const STILL =
  "Rien ne bouge, sauf la grande troupe : elle descend quand la tête dit une raison ou qu'un chantier avance (ADR 0196, point 9).";

async function start(browser, size, scene, again = true) {
  const page = await browser.page({ ...size, scale: 2, mobile: size.width < 768 });
  const opened = openTrial(page, {
    base: BASE,
    tier: scene.tier ?? TIER,
    change: stateOf(scene),
    local: {
      ...NO_TUTORIAL,
      "o27.plus-loin.vu": "1",
      "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories"]),
      ...(scene.lang === undefined ? {} : { "o27.langue": scene.lang }),
      ...(scene.terms === undefined ? {} : { "o27.termes": scene.terms }),
      ...(scene.last === undefined ? {} : { [LAST]: JSON.stringify(scene.last) }),
    },
  });
  try {
    await opened;
  } catch (error) {
    await page.close();
    if (!again) throw error;
    return start(browser, size, scene, false);
  }
  await openBuilding(page, "nursery");
  return page;
}

const SLIDER = { range: `document.querySelector('${byId("slider-range")}')`, thumb: 28 };
const picked = `document.querySelector('.army-level[aria-pressed="true"]')?.dataset.testid.replace("troop-pick-", "")`;
const count = `document.querySelector('${byId("slider-field")}').value`;
const go = `document.querySelector('.troop-tray-go').firstChild.textContent`;
const growing = `document.querySelector('${byId("stage-growing")}')?.textContent ?? null`;
const shown = (id) => `document.querySelector('${byId(id)}') !== null`;
const pick = (page, troop) => page.tap(byId(`troop-pick-${troop}`));
const ENTER = { ...key("Enter", 13), text: "\r" };

async function type(page, text) {
  await page.tap(byId("slider-field"));
  await page.call("Input.insertText", { text });
  await sleep(150);
}

async function everyTroop(page, first) {
  const found = [];
  const roles = await page.evaluate(
    `[...document.querySelectorAll(".army-role")].map((one) => one.dataset.testid)`,
  );
  for (const role of roles) {
    await page.tap(byId(role));
    await sleep(100);
    const troops = await page.evaluate(
      `[...document.querySelectorAll(".army-level")].map((one) => one.dataset.testid.slice(11))`,
    );
    for (const troop of troops) {
      await pick(page, troop);
      await sleep(100);
      if ((await page.evaluate(picked)) !== troop) found.push(`${troop} : n'a pas été choisie`);
      found.push(...problems(troop, await page.evaluate(measure), first));
    }
  }
  return found;
}

function asking(page, found) {
  return async (what, expression, wanted) => {
    const seen = await page.evaluate(expression);
    if (seen !== wanted) found.push(`${what} : « ${String(seen)} » au lieu de « ${wanted} »`);
  };
}

async function numbers(page, size, first) {
  const found = [];
  const expect = asking(page, found);
  const max = Number(await page.evaluate(`${SLIDER.range}.max`));
  await expect("à l'ouverture, le plus grand nombre", count, String(max));
  await drag(page, SLIDER, 0.5);
  const slid = Number(await page.evaluate(count));
  if (Math.abs(slid - max / 2) > 1) found.push(`glisser à moitié : ${String(slid)} sur ${max}`);
  found.push(...problems("glissé", await page.evaluate(measure), first));
  await shoot(page, OUT, size, "moitie");
  await page.press(key("ArrowRight", 39));
  await expect("flèche droite", count, String(slid + 1));
  await page.press(key("Home", 36));
  await expect("Début", count, "1");
  await page.press(key("End", 35));
  await expect("Fin", count, String(max));
  await type(page, "99999");
  const payable = Number(await page.evaluate(count));
  if (payable < max || payable > Math.ceil((max + 1) / 0.9)) found.push(`trop grand : ${payable}`);
  await type(page, "3");
  await expect("taper 3", go, "Naître × 3");
  return found;
}

async function liftTray(page, size, name) {
  await keyboard(page, size.keyboard);
  const lifted = await page.evaluate(measure);
  const found = problems(name, lifted, null);
  if (Math.abs(lifted.bottom - size.keyboard) > 1)
    found.push("le panneau n'est pas sur le clavier");
  if (lifted.over) found.push("la tête et le panneau se couvrent");
  await shoot(page, OUT, size, name);
  return found;
}

async function underKeyboard(browser, size) {
  let failed = 0;
  for (const [name, amounts] of [
    ["clavier-possible", undefined],
    ["clavier-au-plus", [900, 500, 200]],
  ]) {
    const page = await start(browser, size, { last: CALM, amounts });
    try {
      await type(page, "3");
      failed += report(size, name, await liftTray(page, size, name));
    } finally {
      await page.close();
    }
  }
  return failed;
}

async function births(page, size, first) {
  const found = [];
  const expect = asking(page, found);
  const owned = `JSON.parse(localStorage.getItem("o27.partie-essai.v1")).resources.sugar`;
  const before = await page.evaluate(owned);
  if (size.keyboard > 0) {
    found.push(...(await liftTray(page, size, "clavier")));
  }
  await page.press(ENTER);
  await sleep(200);
  if (size.keyboard > 0) await keyboard(page, 0);
  await expect("la naissance se voit aussitôt", growing, "+3");
  await expect(
    "« Annuler » aussitôt",
    `document.querySelector('${byId("undo-training")}')?.textContent`,
    "Annuler",
  );
  found.push(...problems("juste après l'ordre", await page.evaluate(measure), first));
  await shoot(page, OUT, size, "annuler");
  await page.tap(byId("undo-training"));
  await sleep(200);
  await expect("annulé, plus rien ne naît", growing, null);
  if (before > (await page.evaluate(owned))) found.push("« Annuler » ne rend pas tout");
  await page.tap(".troop-tray-go");
  await sleep(100);
  const again = await page.evaluate(growing);
  if (again === null) found.push("refaire la même troupe : un toucher ne suffit pas");
  await page.tap(".troop-tray-one");
  await sleep(100);
  if ((await page.evaluate(growing)) === again) found.push("« +1 » n'ajoute rien");
  await closeSheet(page);
  await openBuilding(page, "nursery");
  await expect("rouvrir garde la troupe", picked, CALM);
  await page.press(key("Escape", 27));
  await sleep(500);
  await expect("Échap ferme", `document.querySelector('${byId("sheet")}')`, null);
  return found;
}

async function sceneProblems(page, size, scene) {
  const found = await tierProblems(page, scene.tier ?? TIER);
  if (scene.touch !== undefined) {
    await page.tap(`.sheet ${byId(scene.touch)}`);
    await sleep(400);
  } else if (scene.last !== undefined && (await page.evaluate(picked)) !== scene.last)
    found.push("la dernière créée n'est pas choisie");
  if (scene.path !== undefined && !(await page.evaluate(shown(scene.path))))
    found.push(`le refus ${scene.path} n'est pas montré`);
  if (scene.closed && !(await page.evaluate(`document.querySelector(".troop-tray-go").disabled`)))
    found.push("un niveau fermé laisse « Naître » allumé");
  await shoot(page, OUT, size, scene.name);
  const seen = await page.evaluate(measure);
  for (const lot of await page.evaluate(cropped)) found.push(lot);
  if (scene.waits && !seen.waits) found.push("la phrase de l'organite fermé ne se voit pas");
  if (seen.scrolls && !isTall(scene, size)) found.push("la vue défile");
  return { found, seen };
}

function report(size, name, found) {
  const label = `${String(size.width)}x${String(size.height)}-${name}`;
  console.log(found.length === 0 ? `ok    ${label}` : `ÉCHEC ${label}\n  ${found.join("\n  ")}`);
  return found.length === 0 ? 0 : 1;
}

async function oneSize(browser, size) {
  let failed = 0;
  let first = null;
  for (const scene of SCENES.filter(
    (one) => NAMED === null || ["repos", NAMED].includes(one.name),
  )) {
    const page = await start(browser, size, scene);
    try {
      const { found, seen } = await sceneProblems(page, size, scene);
      first ??= seen;
      const still = (scene.tier === undefined || scene.closed) && !isTall(scene, size);
      const wanted = LONG_HEADS.includes(scene.name) ? { ...first, stage: undefined } : first;
      found.push(...problems(scene.name, seen, still ? wanted : null));
      if (scene.name === "repos" || scene.each === true)
        found.push(...(await everyTroop(page, first)));
      if (scene.name === "repos") {
        await page.tap(byId("troop-role-frappe"));
        await pick(page, CALM);
        found.push(...(await numbers(page, size, first)));
        found.push(...(await births(page, size, first)));
      }
      failed += report(size, scene.name, found);
    } finally {
      await page.close();
    }
  }
  return failed;
}

const BLOCKS = {
  panne: (page) => page.call("Network.setBlockedURLs", { urls: ["*CentrosomePanel*"] }),
  chargement: (page) =>
    page.call("Fetch.enable", { patterns: [{ urlPattern: "*CentrosomePanel*" }] }),
};

async function whileLoading(browser, size) {
  let failed = 0;
  for (const [name, stop] of Object.entries(BLOCKS)) {
    const page = await start(browser, size, { last: CALM });
    try {
      await page.call("Network.enable");
      await page.call("Network.setCacheDisabled", { cacheDisabled: true });
      await page.call("Network.setBypassServiceWorker", { bypass: true });
      await stop(page);
      await load(page, `${BASE}/`);
      await sleep(2500);
      await openBuilding(page, "nursery");
      await shoot(page, OUT, size, name);
      const come = await page.evaluate(shown("troop-tray"));
      failed += report(size, name, come ? ["la page est venue malgré tout"] : []);
    } finally {
      await page.close();
    }
  }
  return failed;
}

async function onShortScreen(browser) {
  const page = await start(browser, SHORT, { last: CALM });
  const found = [];
  try {
    await shoot(page, OUT, SHORT, "repos");
    for (const id of ["troop-role-defend", "troop-pick-tardigrade", "train-tardigrade"]) {
      await page.evaluate(
        `document.querySelector('${byId(id)}').scrollIntoView({ block: "center" })`,
      );
      await sleep(150);
      const free = await page.evaluate(`(() => {
        const element = document.querySelector('${byId(id)}');
        const { x, y, width, height } = element.getBoundingClientRect();
        return document.elementFromPoint(x + width / 2, y + height / 2)?.closest("button") === element;
      })()`);
      if (!free) found.push(`${id} : hors d'atteinte`);
      await page.tap(byId(id));
      await sleep(150);
    }
    await shoot(page, OUT, SHORT, "naitre");
  } finally {
    await page.close();
  }
  return report(SHORT, "écran court", found);
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let failed = 0;
  const run = async (step, size) => {
    failed += await alone(PORT, (browser) => step(browser, size));
  };
  const asked = (size) => ONLY === null || size.width === ONLY;
  for (const size of SIZES.filter(asked)) {
    await run(oneSize, size);
    if (NAMED === null || NAMED in BLOCKS) await run(whileLoading, size);
  }
  if (NAMED === null)
    for (const size of [SIZES[0], LOW].filter(asked)) await run(underKeyboard, size);
  if (asked(SHORT)) await run(onShortScreen, SHORT);
  console.log(failed === 0 ? STILL : `${String(failed)} cas en échec.`);
  process.exitCode = failed === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
