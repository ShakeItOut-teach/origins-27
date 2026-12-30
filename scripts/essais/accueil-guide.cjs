const { sleep } = require("../video/navigateur.cjs");
const {
  FROZEN,
  SIZES,
  alone,
  byId,
  key,
  openMap,
  openTool,
  shoot,
  touch,
} = require("./gestes.cjs");
const { BLOCKS, NO_TUTORIAL, load, openTrial } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const ONLY = process.argv[4] ?? "";
const WIDTH = process.argv[5] === undefined ? null : Number(process.argv[5]);
const NAMES = process.argv[6]?.split(",") ?? null;
const PORT = 9476;
const FOLLOW = byId("guide-welcome-follow");
const REFUSE = byId("guide-welcome-no");
const FIGURE = ".guide-welcome-figure";
const PART = "GuideWelcomeSheet";
const LYING = { width: 800, height: 280 };

const once = (lang) => `(() => {
  if (sessionStorage.getItem("essai")) return;
  localStorage.clear();
  localStorage.setItem("o27.langue", "${lang}");
  sessionStorage.setItem("essai", "1");
})()`;

async function birth(page, lang = "fr") {
  await page.before(once(lang));
  await load(page, `${BASE}/?vitesse=60`);
  await sleep(2000);
  for (const id of ["arrival-descend", "arrival-skip", "opening-start"]) {
    await page.tap(byId(id));
    await sleep(600);
  }
  await sleep(1500);
}

const WINDOW = `(() => {
  const frame = document.querySelector('${byId("guide-welcome")}');
  if (frame === null) return null;
  const lines = (element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return new Set([...range.getClientRects()].map((one) => Math.round(one.y))).size;
  };
  const box = frame.getBoundingClientRect();
  return {
    lines: [...frame.querySelectorAll(".guide-welcome-text")].map(lines),
    small: [...frame.querySelectorAll("button")].filter((one) => one.getBoundingClientRect().height < 44).length,
    cut: [...frame.querySelectorAll("button")].filter((one) => one.scrollWidth > one.clientWidth).length,
    away: [...frame.querySelectorAll("button")].filter((one) => {
      one.scrollIntoView({ block: "nearest" });
      const { top, bottom } = one.getBoundingClientRect();
      return top < 0 || bottom > innerHeight;
    }).length,
    inside: box.top >= 0 && box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight,
    focus: document.activeElement?.dataset.testid,
    sideways: document.documentElement.scrollWidth > innerWidth,
  };
})()`;

const GAME = `(() => ({
  shown: document.querySelector('${byId("guide-welcome")}') !== null,
  ring: document.querySelector("[data-tuto-ring]") !== null,
  broken: document.querySelector('${byId("on-demand-failed")}') !== null,
  chests: JSON.parse(localStorage.getItem("o27.partie-essai.v1"))?.heroes.arrival,
}))()`;

const check = (name, seen, wanted) =>
  Object.entries(wanted)
    .filter(([what, value]) => JSON.stringify(seen?.[what]) !== JSON.stringify(value))
    .map(
      ([what, value]) =>
        `${name} : ${what} vaut ${JSON.stringify(seen?.[what])} au lieu de ${JSON.stringify(value)}`,
    );

async function windowAt(browser, size, lang) {
  const page = await browser.page({ ...size, mobile: size.width < 1100 });
  await birth(page, lang);
  const seen = await page.evaluate(WINDOW);
  await shoot(page, OUT, size, `fenetre-${lang}`);
  await page.close();
  const name = `fenêtre ${lang} ${String(size.width)}`;
  const lines = seen?.lines ?? [];
  const wanted = {
    small: 0,
    cut: 0,
    away: 0,
    inside: true,
    focus: "guide-welcome-follow",
    sideways: false,
  };
  return [
    ...check(name, seen, wanted),
    ...(lines.length === 2 && lines.every((one) => one <= 2)
      ? []
      : [`${name} : ${String(lines)} lignes`]),
  ];
}

const PATHS = {
  suivre: {
    act: (page) => touch(page, FOLLOW),
    wanted: { shown: false, ring: true, chests: 10 },
  },
  refuser: {
    act: (page) => touch(page, REFUSE),
    wanted: { shown: false, ring: false, chests: 10 },
  },
  echap: {
    act: (page) => page.press(key("Escape", 27)),
    wanted: { shown: false, ring: true, chests: 10 },
  },
  "a-cote": {
    act: async (page) => {
      for (const type of ["mousePressed", "mouseReleased"])
        await page.call("Input.dispatchMouseEvent", {
          type,
          x: 8,
          y: 8,
          button: "left",
          clickCount: 1,
        });
    },
    wanted: { shown: true, ring: false, chests: 10 },
    again: { shown: true },
  },
};

async function pathAt(browser, name) {
  const { act, wanted, again = wanted } = PATHS[name];
  const page = await browser.page({ width: 412, height: 900, mobile: true });
  await birth(page);
  await act(page);
  await sleep(2500);
  const seen = await page.evaluate(GAME);
  await load(page, `${BASE}/`);
  await sleep(3500);
  const back = await page.evaluate(GAME);
  await page.close();
  return [...check(name, seen, wanted), ...check(`${name}, page rouverte`, back, again)];
}

async function brokenPart(browser) {
  const page = await browser.page({ width: 412, height: 900, mobile: true });
  await page.call("Network.enable");
  await page.call("Network.setCacheDisabled", { cacheDisabled: true });
  await BLOCKS.panne(page, PART);
  await birth(page);
  await sleep(2000);
  const failed = await page.evaluate(GAME);
  await page.press(key("Escape", 27));
  await sleep(2500);
  const after = await page.evaluate(GAME);
  await page.close();
  return [
    ...check("fenêtre absente", failed, { shown: false, broken: true, ring: false }),
    ...check("panne fermée", after, { shown: false, broken: false, ring: true, chests: 10 }),
  ];
}

async function still(browser) {
  const page = await browser.page({ width: 412, height: 900, mobile: true });
  await page.call("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  await birth(page);
  const figure = await page.evaluate(
    `getComputedStyle(document.querySelector('${FIGURE}')).animationName`,
  );
  await touch(page, FOLLOW);
  await sleep(2000);
  const guide = await page.evaluate(
    `getComputedStyle(document.querySelector("[data-tuto-ring]"), "::after").animationName`,
  );
  await page.close();
  return check("moins de mouvement", { figure, guide }, { figure: "none", guide: "none" });
}

const GAME_DAY = `${FROZEN}
  state.now = Date.now();
  Object.assign(state, { worldSeed: 27, slot: 4, alliance: null, zone: 0, energy: 20, sorties: [] });
  Object.assign(state.troops, { hunter: 60, armored: 60, swift: 60 });
  Object.assign(state.organelles, { nursery: 6, symbiosome: 1, receptor: 3, reticulum: 2, ribosome: 3, plasmid: 6, vacuole: 6 });
  Object.assign(state.resources, { sugar: 3e9, bricks: 3e9, proteins: 3e8 });
  state.heroes.arrival = Math.max(0, state.heroes.arrival - 1);
  state.seasonStart = state.now - 6 * 86400000;`;
const LATE_DAY = `${GAME_DAY}
  state.seasonStart = state.now - 17 * 86400000 - 5 * 3600000;
  Object.assign(state.organelles, {
    nucleus: 12, mitochondrion: 11, vacuole: 11, cilia: 10, ribosome: 11, nursery: 10,
    wall: 10, receptor: 8, plasmid: 10, reticulum: 9, symbiosome: 9,
  });
  Object.assign(state.resources, { sugar: 9e9, bricks: 9e9, proteins: 9e8 });
  state.alliance = {
    banner: "nox", freeUntil: state.now - 1000, points: 460, credits: 740, day: 18, donations: 5,
    donationCredits: 300, helped: 0, gift: true, recommended: "network", syncedAt: state.now, 
    tech: {
      ...{ network: 900, reserves: 0, worksites: 0, pack: 0, looting: 0, currents: 0 },
      ...{ membrane: 0, reinforcements: 0, sharedUpkeep: 0, donations: 0, helping: 0 },
    },
  };
  state.quests = {
    day: 18,
    items: ["winHunts", "build", "spyRival"].map((id) => ({ id, target: 2, progress: 2, challenge: false, claimed: false })),
  };`;
const LOCAL = {
  ...NO_TUTORIAL,
  "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
  "o27.carte.v1": JSON.stringify({ zone: 0, world: true }),
};

const click = (page, selector) =>
  page.evaluate(
    `[...document.querySelectorAll('${selector}')].find((one) => !("away" in one.dataset))?.click()`,
  );
const tabs =
  (...ids) =>
  async (page) => {
    for (const id of ids) await touch(page, byId(id));
  };
const slot = (id) => async (page) => {
  await touch(page, byId("tab-cell"));
  await click(page, byId(`slot-${id}`));
  await sleep(1500);
};
const target = (id) => async (page) => {
  await openMap(page);
  await click(page, byId(`cut-target-${id}`));
  await sleep(1200);
};
const node =
  (rubric, prefix, more = "") =>
  async (page) => {
    await tabs("tab-evolve", rubric)(page);
    await click(page, `button.research-tree-node${more}[data-testid^="${prefix}"]`);
    await sleep(1200);
  };
const ids = (...all) => all.map(byId);

const PICK_GENES = `(async () => {
  for (const row of new Set([...document.querySelectorAll("button.gene-grid-cell.look-open")].map((one) => one.parentElement))) {
    row.querySelector("button.gene-grid-cell.look-open").click();
    await new Promise((done) => setTimeout(done, 150));
  }
})()`;

const PLACES = {
  cellule: [tabs("tab-cell"), ids("cell")],
  organites: [tabs("tab-cell"), ids("slot-nucleus", "slot-ribosome", "slot-symbiosome")],
  noyau: [slot("nucleus"), [byId("sheet-action"), 'button[data-testid^="need-"]']],
  centrosome: [slot("nursery"), ['button[data-testid^="train-"]']],
  genes: [
    tabs("tab-evolve", "rubric-genes"),
    ["button.gene-grid-cell", ...ids("mutation-take", "rubric-genes")],
  ],
  confirmer: [
    async (page) => {
      await tabs("tab-evolve", "rubric-genes")(page);
      await page.evaluate(PICK_GENES);
      await sleep(500);
      await touch(page, byId("mutation-take"));
    },
    ids("mutation-confirm"),
  ],
  evolutions: [
    tabs("tab-evolve", "rubric-cell"),
    [
      'button[data-testid^="evolution-"]',
      'button.is-blocked[data-testid^="evolution-"]',
      '[data-testid^="express-"]',
      byId("tab-evolve"),
    ],
  ],
  verrou: [
    node("rubric-cell", "evolution-", ".is-blocked"),
    ['.tree-detail button[data-testid^="need-"]'],
  ],
  filles: [node("rubric-troops", "drill-"), ['[data-testid^="drill-buy-"]']],
  carte: [
    openMap,
    ids(
      "cut-target-place",
      "cut-target-prey",
      "cut-you",
      "cut-rise",
      "cut-legend-open",
      "auto-harvest",
      "rail-events",
    ),
  ],
  outils: [
    async (page) => {
      await openMap(page);
      await touch(page, byId("cut-legend-open"));
    },
    ids("map-to-table"),
  ],
  calendrier: [tabs("tab-map", "rail-events"), ids("season-next", "events-open")],
  recolte: [target("place"), ids("place-send")],
  chasse: [target("prey"), ids("prey-send")],
  tableau: [
    async (page) => {
      await openMap(page);
      await openTool(page, "map-to-table");
    },
    ids("cut-row-prey", "cut-table-back"),
  ],
  rivaux: [
    tabs("tab-stories", "rubric-rivals"),
    ["button.rival:not(.is-out)", byId("rubric-defense")],
  ],
  attaque: [
    async (page) => {
      await tabs("tab-stories", "rubric-rivals")(page);
      await touch(page, ".rival:not(.is-out):not(.is-closed)");
    },
    ids("rival-raid", "rival-spy"),
  ],
  nuit: [tabs("tab-stories", "rubric-defense"), ids("night-set")],
  coffres: [slot("symbiosome"), ids("hero-open-many")],
  compte: [tabs("tab-cell", "account-open"), ids("account-tab-friends")],
  onglets: [tabs("tab-cell"), ids("tab-cell", "tab-map", "tab-alliance", "account-open")],
};

const LATE_PLACES = {
  quete: [slot("symbiosome"), ['[data-testid^="claim-"]']],
  rang: [tabs("tab-evolve", "rubric-troops"), ids("rank-research-go")],
  aide: [tabs("tab-alliance", "rubric-help"), ids("alliance-help-all")],
  dons: [tabs("tab-alliance", "rubric-techs"), ['[data-testid^="donate-"]']],
  depot: [
    async (page) => {
      await openMap(page);
      await openTool(page, "map-to-table");
      await touch(page, byId("cut-row-deposit"));
      await sleep(900);
    },
    ids("deposit-send"),
  ],
  crise: [tabs("tab-map", "rail-alerts"), ids("crisis-strip", "rail-alerts")],
};

const LABELS = `(() => {
  const found = [];
  const words = document.createTreeWalker(document.querySelector("#root") ?? document.body, NodeFilter.SHOW_TEXT);
  while (words.nextNode()) {
    const range = document.createRange();
    range.selectNodeContents(words.currentNode);
    const box = range.getBoundingClientRect();
    if (box.width > 2 && words.currentNode.parentElement.closest("button") !== null)
      found.push([words.currentNode, words.currentNode.textContent, box.left]);
  }
  return found;
})()`;

const point = (selector) => `(() => {
  for (const one of document.querySelectorAll("[data-tuto-ring]")) one.removeAttribute("data-tuto-ring");
  const shown = document.querySelector(${JSON.stringify(selector)});
  if (shown === null) return false;
  shown.scrollIntoView({ block: shown.closest("[role=dialog]") === null ? "center" : "nearest", inline: "nearest" });
  globalThis.essaiLabels = ${LABELS};
  shown.setAttribute("data-tuto-ring", getComputedStyle(shown).position === "static" ? "anchor" : "");
  return true;
})()`;

const MEASURE = `(() => {
  const shown = document.querySelector("[data-tuto-ring]");
  const guide = getComputedStyle(shown, "::after");
  const box = shown.getBoundingClientRect();
  const size = parseFloat(guide.width);
  const angle = ((parseFloat(guide.rotate) || 0) - 35) * Math.PI / 180;
  const rest = [
    box.left + shown.clientLeft + parseFloat(guide.left) + size / 2,
    box.top + shown.clientTop + parseFloat(guide.top) + size / 2,
  ];
  const turn = angle + 35 * Math.PI / 180;
  const away = [5 * Math.cos(turn) - 7 * Math.sin(turn), 5 * Math.sin(turn) + 7 * Math.cos(turn)];
  const body = [rest, [rest[0] + away[0], rest[1] + away[1]]].flatMap((at) => [[6.6, 6.5], [9, 8], [12, 8], [14.5, 6.5], [19, 3], [22, 3.5], [25, 3.5], [28, 2.5]].map(([y, r]) => {
    const down = (y - 16) * size / 32;
    return [at[0] - down * Math.sin(angle), at[1] + down * Math.cos(angle), r * size / 32];
  }));
  const covers = (one, slack = 1) => body.some(([x, y, r]) =>
    Math.hypot(Math.max(one.left + 3 * slack - x, 0, x - one.right + 3 * slack), Math.max(one.top + 4 * slack - y, 0, y - one.bottom + 4 * slack)) < r - 2 * slack);
  const found = [];
  const words = document.createTreeWalker(shown, NodeFilter.SHOW_TEXT);
  while (words.nextNode()) {
    const range = document.createRange();
    range.selectNodeContents(words.currentNode);
    if (words.currentNode.textContent.trim() !== "" && [...range.getClientRects()].some((one) => one.width > 2 && covers(one)))
      found.push("couvre « " + words.currentNode.textContent.trim() + " »");
  }
  const near = shown.closest(".tree-detail")?.querySelectorAll(".tree-detail-head > *, .legend-button") ?? [];
  for (const mark of [...near, ...shown.querySelectorAll(".map-ring-side, .wait-badge, .research-tree-lock")])
    if (covers(mark.getBoundingClientRect())) found.push("couvre " + mark.getAttribute("class"));
  for (const mark of shown.querySelectorAll(".level-figure"))
    if (covers(mark.getBoundingClientRect(), 0)) found.push("touche le prix « " + mark.textContent.trim() + " »");
  const free = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  for (let up = shown.parentElement; up !== null && up !== document.body; up = up.parentElement) {
    const style = getComputedStyle(up);
    const edge = up.getBoundingClientRect();
    if (style.overflowY !== "visible") {
      free.top = Math.max(free.top, edge.top);
      free.bottom = Math.min(free.bottom, edge.bottom);
    }
    if (style.overflowX !== "visible" && !up.matches(".page")) {
      free.left = Math.max(free.left, edge.left);
      free.right = Math.min(free.right, edge.right);
    }
  }
  const whole = box.left >= free.left - 1 && box.right <= free.right + 1 && box.top >= free.top - 1 && box.bottom <= free.bottom + 1;
  const over = Math.max(...body.map(([x, y, r]) => Math.max(free.left - x + r, x + r - free.right, free.top - y + r, y + r - free.bottom)));
  if (whole && over > 7) found.push("coupé de " + String(Math.round(over)) + " px");
  if (document.documentElement.scrollWidth > innerWidth) found.push("la page glisse de côté");
  for (let up = shown.parentElement; up !== null && up !== document.body; up = up.parentElement)
    if (up.scrollWidth > up.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(up).overflowX))
      found.push("glisse de côté : " + up.className);
  for (const [node, text, left] of globalThis.essaiLabels) {
    if (!node.isConnected || node.textContent !== text) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const moved = Math.round(range.getBoundingClientRect().left - left);
    if (moved !== 0) found.push("« " + text.trim() + " » bouge de " + String(moved) + " px");
  }
  return found;
})()`;

async function placesAt(browser, size, { places, change, lang }) {
  const wanted = Object.entries(places).filter(([name]) => NAMES === null || NAMES.includes(name));
  if (wanted.length === 0) return [];
  const page = await browser.page({ ...size, mobile: size.width < 1100 });
  const local = { ...LOCAL, "o27.langue": lang };
  await openTrial(page, { base: BASE, tier: 12, change, local });
  const problems = [];
  for (const [name, [go, selectors]] of wanted) {
    await go(page);
    for (const [index, selector] of selectors.entries()) {
      const label = `guide-${name}-${String(index + 1)}${lang === "fr" ? "" : "-en"}`;
      const found = (await page.evaluate(point(selector))) ? null : ["élément absent"];
      await sleep(350);
      for (const problem of found ?? (await page.evaluate(MEASURE)))
        problems.push(`${label} ${String(size.width)} ${selector} : ${problem}`);
      await shoot(page, OUT, size, label);
    }
    await page.evaluate(point("#aucun"));
    await page.press(key("Escape", 27));
    await sleep(600);
  }
  await page.close();
  return problems;
}

const VISITS = [
  { places: PLACES, change: GAME_DAY, lang: "fr" },
  { places: LATE_PLACES, change: LATE_DAY, lang: "fr" },
  { places: LATE_PLACES, change: LATE_DAY, lang: "en" },
];

const PARTS = {
  fenetre: async (browser) => {
    const problems = [];
    for (const size of [...SIZES, LYING])
      for (const lang of ["fr", "en"]) problems.push(...(await windowAt(browser, size, lang)));
    return problems;
  },
  parcours: async (browser) => {
    const problems = [];
    for (const name of Object.keys(PATHS)) problems.push(...(await pathAt(browser, name)));
    return [...problems, ...(await still(browser)), ...(await brokenPart(browser))];
  },
  guide: async (browser) => {
    const problems = [];
    for (const size of SIZES)
      for (const visit of VISITS)
        if (WIDTH === null || WIDTH === size.width)
          problems.push(...(await placesAt(browser, size, visit)));
    return problems;
  },
};

alone(PORT, async (browser) => {
  let failed = 0;
  for (const [name, run] of Object.entries(PARTS)) {
    if (ONLY !== "" && ONLY !== name) continue;
    const problems = await run(browser);
    failed += problems.length;
    console.log([`${name} : ${problems.length === 0 ? "bon" : ""}`, ...problems].join("\n  "));
  }
  process.exitCode = failed === 0 ? 0 : 1;
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
