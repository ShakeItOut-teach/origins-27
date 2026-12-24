const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");
const { load, openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const ONLY = process.argv[4] === undefined ? null : Number(process.argv[4]);
const PORT = 9456;
const TIER = 12;
const LAST = "o27.derniere-naissance.v1";
const MICRO = 1_000_000;

const SIZES = [
  { width: 320, height: 568, keyboard: 253 },
  { width: 375, height: 667, keyboard: 260 },
  { width: 412, height: 900, keyboard: 330 },
  { width: 1280, height: 800, keyboard: 0 },
];
const TALL = { width: 375, height: 812, keyboard: 0 };
const SHORT = { width: 667, height: 330, keyboard: 0 };

const ARMY = { hunter: 300, armored: 180, swift: 125, rotifer: 36, copepod: 9 };

const FROZEN = `
  localStorage.setItem("o27.essai.horloge", JSON.stringify({
    real: Date.now() + 600_000, game: Date.now(), speed: 60,
  }));`;

const AFTER_NIGHTS = `${FROZEN}
  state.seasonStart = state.now - 12 * 86_400_000;`;

const FULL_QUEUE = `${FROZEN}
  const paid = { sugar: 0, bricks: 0, proteins: 0 };
  state.training = { troop: "copepod", remaining: 40, nextAt: state.now + 60_000 };
  state.trainingQueue = ["conodont", "copepod", "conodont", "copepod", "conodont"]
    .map((troop) => ({ troop, count: 20, paid }));`;

const stateOf = ({
  amounts = [60_000, 30_000, 2_400],
  troops = ARMY,
  level = 9,
  rank = 5,
  organelles = {},
  change = "",
}) => `
  state.now = Date.now();
  state.troopRank = ${String(rank)};
  Object.assign(state.organelles, {
    mitochondrion: 9, vacuole: 27, cilia: 8, ribosome: 9, nursery: ${String(level)}, wall: 6,
    golgi: 6, nucleus: 9, lysosome: 5, receptor: 5, reticulum: 9,
  }, ${JSON.stringify(organelles)});
  for (const troop of Object.keys(state.troops)) state.troops[troop] = 0;
  Object.assign(state.troops, ${JSON.stringify(troops)});
  state.resources = {
    sugar: ${String(amounts[0] * MICRO)},
    bricks: ${String(amounts[1] * MICRO)},
    proteins: ${String(amounts[2] * MICRO)},
  };
  ${change}`;

const measure = `(() => {
  const box = (element) => {
    const { top, left, width, height } = element.getBoundingClientRect();
    return [top, left, width, height].map((n) => Math.round(n * 2) / 2).join(" ");
  };
  const tray = document.querySelector('[data-testid="troop-tray"]');
  const inside = tray.getBoundingClientRect();
  const out = [...tray.querySelectorAll("*")].filter((element) => {
    if (element.closest("svg, .troop-slider-track, .troop-glyph") !== null) return false;
    const seen = element.getBoundingClientRect();
    if (seen.width === 0) return false;
    return seen.right > inside.right - 8 || seen.left < inside.left || seen.bottom > inside.bottom;
  });
  const summary = document.querySelector('[data-testid="troops-summary"]');
  const above = document.querySelector(".sheet > .sheet-head").getBoundingClientRect();
  const line = summary.getBoundingClientRect();
  const refusal = tray.querySelector(".troop-refusal");
  const cut = refusal !== null && [...refusal.children].some((one) => {
    const seen = one.getBoundingClientRect();
    const room = refusal.getBoundingClientRect();
    return seen.top < room.top - 6 || seen.bottom > room.bottom + 6;
  });
  const track = tray.querySelector(".troop-slider-track");
  const most = tray.querySelector(".troop-slider-max");
  const apart = track === null
    || track.getBoundingClientRect().right <= most.getBoundingClientRect().left;
  return {
    track: track && box(track),
    most: most && box(most),
    apart,
    tiles: [...document.querySelectorAll('[data-testid="troop-tiles"] .troop-tile')].map(box).join(" | "),
    tray: box(tray),
    go: box(tray.querySelector('[data-testid^="train-"]')),
    bottom: innerHeight - inside.bottom,
    out: out.map((element) => element.className || element.tagName),
    cut,
    head: summary.scrollWidth > summary.clientWidth + 1,
    covered: line.top < above.bottom - 1 || line.bottom > inside.top + 1,
    sideways: document.documentElement.scrollWidth > innerWidth,
    lines: document.querySelector(".troops-scroll").scrollWidth > document.querySelector(".troops-scroll").clientWidth,
  };
})()`;

async function openSheet(page) {
  await page.tap('[data-testid="tab-cell"]');
  await sleep(900);
  await page.evaluate(`document.querySelector('[data-testid="slot-nursery"]').click()`);
  await sleep(1600);
}

async function start(browser, size, scene) {
  const page = await browser.page({ ...size, scale: 2, mobile: size.width < 768 });
  await openTrial(page, {
    base: BASE,
    tier: TIER,
    change: stateOf(scene),
    local: {
      "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories"]),
      ...(scene.lang === undefined ? {} : { "o27.langue": scene.lang }),
      ...(scene.last === undefined ? {} : { [LAST]: JSON.stringify(scene.last) }),
    },
  });
  await openSheet(page);
  return page;
}

async function shoot(page, size, name) {
  if (OUT === null) return;
  await page.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: 2, y: 2 });
  await sleep(200);
  const file = `${name}-${String(size.width)}x${String(size.height)}.jpg`;
  fs.writeFileSync(path.join(OUT, file), await page.shot(90));
}

const picked = `document.querySelector('.troop-tile[aria-pressed="true"]')?.dataset.testid`;
const count = `document.querySelector('[data-testid="slider-field"]').value`;
const go = `document.querySelector('[data-testid^="train-"]').textContent`;

const reachable = (selector) => `(() => {
  const element = document.querySelector('${selector}');
  const { x, y, width, height } = element.getBoundingClientRect();
  return document.elementFromPoint(x + width / 2, y + height / 2)?.closest("button") === element;
})()`;
const free = (troop) => reachable(`[data-testid="troop-pick-${troop}"]`);

const PATHS = {
  manque: "birth-path-hunt",
  affame: "birth-path-eaten",
  attente: "birth-path-wait",
  "file-pleine": "birth-full",
  "reserve-petite": "birth-path-store",
  "a-batir": "birth-path-build",
};

const choose = (page, troop) => page.tap(`[data-testid="troop-pick-${troop}"]`);

const troopsShown = (page) =>
  page.evaluate(
    `[...document.querySelectorAll('[data-testid="troop-tiles"] .troop-tile')]
      .map((tile) => tile.dataset.testid.replace("troop-pick-", ""))`,
  );

async function everyTroop(page) {
  const names = await troopsShown(page);
  const seen = [];
  for (const troop of names) {
    await choose(page, troop);
    await sleep(120);
    const chosen = (await page.evaluate(picked)) === `troop-pick-${troop}`;
    seen.push({ troop, chosen, ...(await page.evaluate(measure)) });
  }
  return seen;
}

function moved(first, all) {
  const found = [];
  for (const one of all) {
    if (one.chosen === false) found.push(`${one.troop} : n'a pas été choisie`);
    for (const part of ["tiles", "tray", "go", "track", "most"])
      if (one[part] !== null && one[part] !== first[part])
        found.push(`${one.troop} : ${part} passe de ${first[part]} à ${one[part]}`);
    if (one.out.length > 0) found.push(`${one.troop} : dépasse du panneau (${one.out.join(", ")})`);
    if (!one.apart) found.push(`${one.troop} : « Max » couvre la piste`);
    if (one.cut) found.push(`${one.troop} : le refus est coupé`);
    if (one.head) found.push(`${one.troop} : la ligne du haut dépasse`);
    if (one.covered) found.push(`${one.troop} : la ligne du haut est cachée`);
    if (one.sideways || one.lines) found.push(`${one.troop} : la fiche défile de côté`);
  }
  return found;
}

const SCENES = [
  { name: "repos", last: "rotifer" },
  { name: "entree", last: "rotifer" },
  { name: "manque", last: "rotifer", amounts: [6_000, 3_000, 6] },
  { name: "rien", last: "rotifer", amounts: [0, 0, 0] },
  { name: "affame", last: "rotifer", amounts: [0, 500, 500], troops: { rotifer: 5_000 } },
  {
    name: "attente",
    last: "rotifer",
    amounts: [40, 9_000, 900],
    troops: { rotifer: 1 },
    change: FROZEN,
  },
  { name: "file-pleine", last: "rotifer", change: FULL_QUEUE },
  {
    name: "reserve-petite",
    last: "eurypterid",
    organelles: { vacuole: 0 },
    amounts: [60, 60, 90],
    change: AFTER_NIGHTS,
  },
  { name: "a-batir", last: "rotifer", organelles: { ribosome: 0 }, amounts: [60_000, 0, 2_400] },
  {
    name: "immense",
    last: "rotifer",
    amounts: [90_000_000, 40_000_000, 9_000_000],
    troops: { hunter: 98_765, rotifer: 1_234_567, copepod: 9_876, trilobite: 45_678 },
  },
];

async function drag(page, share) {
  const [x, y, width] = await page.evaluate(`(() => {
    const box = document.querySelector('[data-testid="slider-range"]').getBoundingClientRect();
    return [box.x, box.y + box.height / 2, box.width];
  })()`);
  const at = (part) => ({ x: x + 14 + (width - 28) * part, y, button: "left", clickCount: 1 });
  const from = await page.evaluate(`(() => {
    const range = document.querySelector('[data-testid="slider-range"]');
    return Number(range.value) / Number(range.max);
  })()`);
  await page.call("Input.dispatchMouseEvent", { type: "mousePressed", ...at(from) });
  for (let step = 1; step <= 8; step++)
    await page.call("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      ...at(from + ((share - from) * step) / 8),
      buttons: 1,
    });
  await page.call("Input.dispatchMouseEvent", { type: "mouseReleased", ...at(share) });
  await sleep(150);
}

async function type(page, text) {
  await page.tap('[data-testid="slider-field"]');
  await page.call("Input.insertText", { text });
  await sleep(150);
}

const key = (name, code) => ({ key: name, code: name, windowsVirtualKeyCode: code });

async function keyboard(page, height) {
  await page.evaluate(`(() => {
    const view = window.visualViewport;
    Object.defineProperty(view, "height", { configurable: true, get: () => innerHeight - ${String(height)} });
    view.dispatchEvent(new Event("resize"));
    document.querySelector("#essai-clavier")?.remove();
    if (${String(height)} === 0) return;
    const keys = document.createElement("div");
    keys.id = "essai-clavier";
    keys.style.cssText = "position:fixed;inset:auto 0 0;height:${String(height)}px;background:#2b2d31";
    document.querySelector("dialog, .dialog, [role=dialog]").append(keys);
  })()`);
  await sleep(250);
}

async function using(page, size) {
  const found = [];
  const expect = async (what, expression, wanted) => {
    const seen = await page.evaluate(expression);
    if (seen !== wanted) found.push(`${what} : « ${String(seen)} » au lieu de « ${wanted} »`);
  };
  await page.evaluate(`document.querySelector(".troops-scroll").scrollTop = 0`);
  await choose(page, "copepod");
  await sleep(120);
  const rest = await page.evaluate(measure);
  await drag(page, 0.5);
  const max = Number(
    await page.evaluate(`document.querySelector('[data-testid="slider-range"]').max`),
  );
  const slid = Number(await page.evaluate(count));
  if (Math.abs(slid - max / 2) > 1)
    found.push(`glisser à moitié donne ${String(slid)} sur ${String(max)}`);
  await shoot(page, size, "choisie");
  const after = await page.evaluate(measure);
  found.push(...moved(rest, [{ troop: "copepod glissé", ...after }]));
  await page.press(key("ArrowRight", 39));
  await expect("flèche droite", count, String(slid + 1));
  await page.press(key("ArrowLeft", 37));
  await expect("flèche gauche", count, String(slid));
  await page.press(key("PageUp", 33));
  if (Number(await page.evaluate(count)) <= slid) found.push("Page haut n'avance pas");
  await page.press(key("End", 35));
  await expect("Fin", count, String(max));
  await page.press(key("Home", 36));
  await expect("Début", count, "1");
  await type(page, "99999");
  const payable = Number(await page.evaluate(count));
  if (payable < max || payable > Math.ceil((max + 1) / 0.9))
    found.push(`trop grand : ${String(payable)}, pour un « Max » de ${String(max)}`);
  await expect("trop grand, encore payable", go, `Naître × ${String(payable)}`);
  await type(page, "3");
  await expect("taper 3", go, "Naître × 3");
  if (size.keyboard > 0) {
    await keyboard(page, size.keyboard);
    const lifted = await page.evaluate(measure);
    if (Math.abs(lifted.bottom - size.keyboard) > 1)
      found.push(`le panneau n'est pas posé sur le clavier (${String(lifted.bottom)})`);
    found.push(...moved(lifted, [{ troop: "clavier", ...lifted }]));
    await shoot(page, size, "clavier");
    if (await page.evaluate(free("rotifer"))) {
      await choose(page, "rotifer");
      await expect(
        "choisir, clavier ouvert, garde le champ",
        `document.activeElement.dataset.testid`,
        "slider-field",
      );
      await choose(page, "copepod");
    }
    await type(page, "3");
  }
  await page.press({ ...key("Enter", 13), text: "\r" });
  await sleep(300);
  if (size.keyboard > 0) await keyboard(page, 0);
  await expect(
    "Entrée fait naître",
    `document.querySelector('[data-testid="birth-0"]') !== null`,
    true,
  );
  await expect("après la naissance", count, "1");
  await expect(
    "+3 sur la case",
    `/^\\+[23]$/.test(
      document.querySelector('[data-testid="troop-pick-copepod"] .troop-tile-growing')?.textContent,
    )`,
    true,
  );
  if (size.width < 768) await page.call("Emulation.setTouchEmulationEnabled", { enabled: true });
  await shoot(page, size, "naissances");
  await page.call("Emulation.setTouchEmulationEnabled", { enabled: false });
  const born = await page.evaluate(measure);
  found.push(...moved(rest, [{ troop: "copepod, naissance en cours", ...born }]));
  found.push(...moved(rest, await everyTroop(page)));
  await choose(page, "copepod");
  await page.tap('.sheet [data-testid="glyph-close"]');
  await sleep(600);
  await openSheet(page);
  await expect("rouvrir", picked, "troop-pick-copepod");
  await page.press(key("Escape", 27));
  await sleep(500);
  await expect("Échap ferme", `document.querySelector('[data-testid="sheet"]')`, null);
  return found;
}

async function enterOnSlider(page) {
  await page.evaluate(`document.querySelector(".troops-scroll").scrollTop = 0`);
  await choose(page, "copepod");
  await drag(page, 0.3);
  const asked = Number(await page.evaluate(count));
  await page.evaluate(`(() => {
    window.essaiSent = 0;
    window.addEventListener("submit", () => { window.essaiSent += 1; }, true);
  })()`);
  await page.press({ ...key("Enter", 13), text: "\r" });
  await sleep(300);
  const sent = await page.evaluate("window.essaiSent");
  const growing = Number(
    await page.evaluate(
      `document.querySelector('[data-testid="troop-pick-copepod"] .troop-tile-growing')
        ?.textContent.replace(/\\D/g, "")`,
    ),
  );
  const found = [];
  if (sent !== 1) found.push(`Entrée sur le curseur envoie ${String(sent)} fois`);
  if (growing !== asked && growing !== asked - 1)
    found.push(`Entrée sur le curseur, réglé à ${String(asked)} : ${String(growing)} vont naître`);
  return found;
}

async function lastLine(page) {
  await page.evaluate(`(() => {
    const zone = document.querySelector(".troops-scroll");
    zone.scrollTop = zone.scrollHeight;
  })()`);
  await sleep(150);
  return page.evaluate(`(() => {
    const line = document.querySelector('[data-testid^="upgrade-"]').getBoundingClientRect();
    const tray = document.querySelector('[data-testid="troop-tray"]').getBoundingClientRect();
    return line.bottom <= tray.top + 0.5
      ? []
      : ["la fin de la liste reste sous le panneau"];
  })()`);
}

async function oneSize(browser, size) {
  let failed = 0;
  let first = null;
  const say = (name, failures) => {
    const label = `${String(size.width)}x${String(size.height)}-${name}`;
    if (failures.length > 0) failed += 1;
    console.log(
      failures.length === 0 ? `ok    ${label}` : `ÉCHEC ${label}\n  ${failures.join("\n  ")}`,
    );
  };
  for (const scene of SCENES) {
    const page = await start(browser, size, scene);
    try {
      const failures = await tierProblems(page, TIER);
      if ((await page.evaluate(picked)) !== `troop-pick-${scene.last}`)
        failures.push("la dernière créée n'est pas choisie");
      const path = PATHS[scene.name];
      if (
        path !== undefined &&
        !(await page.evaluate(`!!document.querySelector('[data-testid="${path}"]')`))
      )
        failures.push(`le refus ${path} n'est pas montré`);
      await shoot(page, size, scene.name);
      const seen = await everyTroop(page);
      first ??= seen[0];
      const rest = scene.troops === undefined ? first : { ...first, tiles: seen[0].tiles };
      if (scene.name === "immense") {
        await page.tap('[data-testid="slider-max"]');
        await sleep(120);
        seen.push({ troop: "au maximum", ...(await page.evaluate(measure)) });
        await shoot(page, size, "immense-max");
      }
      failures.push(...moved(rest, seen));
      failures.push(...(await lastLine(page)));
      say(scene.name, failures);
      if (scene.name === "repos") say("usage", await using(page, size));
      if (scene.name === "entree") say("entrée sur le curseur", await enterOnSlider(page));
    } finally {
      await page.close();
    }
  }
  return failed;
}

async function unfold(page, id) {
  await page.evaluate(`document.querySelector('[data-testid="${id}"]')?.scrollIntoView()`);
  await page.tap(`[data-testid="${id}"]`);
  await sleep(400);
  const open = await page.evaluate(
    `document.querySelector('[data-testid="${id}"]')?.getAttribute("aria-expanded")`,
  );
  return open === "true" ? [] : [`${id} ne s'ouvre pas`];
}

async function longNames(browser, size) {
  let failed = 0;
  for (const lang of ["fr", "en"]) {
    const page = await start(browser, size, {
      lang,
      rank: 2,
      last: "armored",
      troops: { toxic: 2 },
    });
    try {
      for (const troop of ["armored", "toxic"]) {
        await choose(page, troop);
        await sleep(200);
        const name = await page.evaluate(`(() => {
          const name = document.querySelector(".troop-slider-name");
          const chosen = ${picked} === "troop-pick-${troop}";
          return { text: name.textContent, whole: chosen && name.scrollWidth <= name.clientWidth };
        })()`);
        await shoot(page, size, `nom-long-${troop}-${lang}`);
        const label = `${String(size.width)}x${String(size.height)}-nom long ${name.text}`;
        console.log(name.whole ? `ok    ${label}` : `ÉCHEC ${label} : coupé dans le panneau`);
        if (!name.whole) failed += 1;
      }
    } finally {
      await page.close();
    }
  }
  return failed;
}

async function more(page, size) {
  const found = await unfold(page, "upgrade-fold");
  await shoot(page, size, "ameliorer");
  await page.evaluate(`document.querySelector(".troops-scroll").scrollTo(0, 0)`);
  await page.tap(".troops-help");
  await sleep(400);
  await shoot(page, size, "aide");
  return found;
}

async function inQueue(browser, size) {
  const page = await start(browser, size, { last: "rotifer", level: 5 });
  const found = [];
  const seen = (id) => `(() => {
    const element = document.querySelector('[data-testid="${id}"]');
    if (element === null) return "absent";
    const tray = document.querySelector('[data-testid="troop-tray"]').getBoundingClientRect();
    const { top, bottom } = element.getBoundingClientRect();
    const zone = document.querySelector(".troops-scroll").getBoundingClientRect();
    return bottom <= tray.top && top >= zone.top ? "vu" : "caché";
  })()`;
  try {
    const rest = await page.evaluate(measure);
    for (const [id, wanted] of [
      ["sheet-building", "Améliorer"],
      ["sheet-queued", "Mettre en file"],
    ]) {
      found.push(...(await unfold(page, "upgrade-fold")));
      const label = await page.evaluate(
        `document.querySelector('[data-testid="sheet-action"]')?.textContent`,
      );
      if (label !== wanted) found.push(`le bouton dit « ${String(label)} », pas « ${wanted} »`);
      await shoot(page, size, id === "sheet-queued" ? "mettre-en-file" : "ameliorer-long");
      await page.evaluate(
        `document.querySelector('[data-testid="sheet-action"]')?.scrollIntoView({ block: "nearest" })`,
      );
      await page.tap('[data-testid="sheet-action"]');
      await sleep(900);
      await openSheet(page);
      found.push(...(await lastLine(page)));
      await shoot(page, size, id === "sheet-queued" ? "en-file" : "chantier");
      const where = await page.evaluate(seen(id));
      if (where !== "vu") found.push(`${id} : ${where}`);
    }
    const { tray, go } = await page.evaluate(measure);
    if (tray !== rest.tray || go !== rest.go) found.push("le panneau a bougé");
  } finally {
    await page.close();
  }
  const label = `${String(size.width)}x${String(size.height)}-en file`;
  console.log(found.length === 0 ? `ok    ${label}` : `ÉCHEC ${label}\n  ${found.join("\n  ")}`);
  return found.length === 0 ? 0 : 1;
}

async function pictures(browser, size) {
  const found = [];
  const scenes = [
    { name: "premiere-visite", troops: { hunter: 0 }, rank: 1, level: 1, amounts: [900, 500, 80] },
    { name: "anciennes", last: "rotifer", fold: "old-fold" },
    { name: "fermees", last: "rotifer", rank: 3, fold: "closed-fold" },
  ];
  for (const scene of scenes) {
    const page = await start(browser, size, scene);
    try {
      if (scene.fold !== undefined) {
        const rest = await page.evaluate(measure);
        found.push(...(await unfold(page, scene.fold)));
        const open = await page.evaluate(measure);
        found.push(...moved({ ...rest, tiles: open.tiles }, [{ troop: scene.name, ...open }]));
      }
      await shoot(page, size, scene.name);
      if (scene.name === "premiere-visite") found.push(...(await more(page, size)));
    } finally {
      await page.close();
    }
  }
  const block = {
    panne: (page) => page.call("Network.setBlockedURLs", { urls: ["*CentrosomePanel*"] }),
    chargement: (page) =>
      page.call("Fetch.enable", { patterns: [{ urlPattern: "*CentrosomePanel*" }] }),
  };
  for (const [name, stop] of Object.entries(block)) {
    const page = await start(browser, size, { last: "rotifer" });
    try {
      await page.call("Network.enable");
      await page.call("Network.setCacheDisabled", { cacheDisabled: true });
      await stop(page);
      await load(page, `${BASE}/`);
      await sleep(2500);
      await openSheet(page);
      await shoot(page, size, name);
    } finally {
      await page.close();
    }
  }
  const label = `${String(size.width)}x${String(size.height)}-images`;
  console.log(found.length === 0 ? `ok    ${label}` : `ÉCHEC ${label}\n  ${found.join("\n  ")}`);
  return found.length === 0 ? 0 : 1;
}

async function onShortScreen(browser) {
  const page = await start(browser, SHORT, { last: "rotifer" });
  const found = [];
  const bring = async (selector) => {
    await page.evaluate(
      `document.querySelector('${selector}').scrollIntoView({ block: "center" })`,
    );
    await sleep(150);
    if (!(await page.evaluate(reachable(selector)))) found.push(`${selector} : hors d'atteinte`);
  };
  try {
    await shoot(page, SHORT, "repos");
    for (const troop of await troopsShown(page)) {
      await bring(`[data-testid="troop-pick-${troop}"]`);
      await choose(page, troop);
      await sleep(120);
      if ((await page.evaluate(picked)) !== `troop-pick-${troop}`)
        found.push(`${troop} : n'a pas été choisie`);
    }
    await bring('[data-testid^="upgrade-"]');
    await shoot(page, SHORT, "lignes");
    await bring('[data-testid^="train-"]');
    await shoot(page, SHORT, "naitre");
  } finally {
    await page.close();
  }
  console.log(
    found.length === 0 ? "ok    écran court" : `ÉCHEC écran court\n  ${found.join("\n  ")}`,
  );
  return found.length === 0 ? 0 : 1;
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  const browser = await open(PORT);
  let failed = 0;
  try {
    for (const size of SIZES.filter((one) => ONLY === null || one.width === ONLY)) {
      failed += await oneSize(browser, size);
      failed += await inQueue(browser, size);
      failed += await pictures(browser, size);
      failed += await longNames(browser, size);
    }
    if (ONLY === null || ONLY === TALL.width) failed += await longNames(browser, TALL);
    if (ONLY === null || ONLY === SHORT.width) failed += await onShortScreen(browser);
  } finally {
    await browser.close();
  }
  console.log(failed === 0 ? "Rien ne bouge." : `${String(failed)} cas en échec.`);
  process.exitCode = failed === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
