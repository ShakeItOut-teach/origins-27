const fs = require("node:fs");
const path = require("node:path");
const { sleep } = require("../video/navigateur.cjs");

const TUTORIALS = fs
  .readFileSync(path.join(__dirname, "../../packages/data/src/ids.ts"), "utf8")
  .match(/TUTORIAL_IDS = \[([^\]]*)\]/)[1]
  .match(/\w+/g);

const CONTEST = fs.readFileSync(path.join(__dirname, "../../packages/data/src/contest.ts"), "utf8");
const numbers = (text) => text.match(/\d+/g).map(Number);
const GRIDS = [...CONTEST.matchAll(/openings: \[([\d, ]+)\],\s+restFrom: (\d+)/g)].map(
  ([, openings, restFrom]) => ({ openings: numbers(openings), restFrom: Number(restFrom) }),
);
const EARLIER_UNTIL = Date.UTC(...numbers(CONTEST.match(/before: Date\.UTC\(([\d, ]+)\)/)[1]));

function contestOn(seasonStart, day) {
  const { openings, restFrom } = GRIDS[seasonStart < EARLIER_UNTIL ? 1 : 0];
  return day >= restFrom ? -1 : openings.filter((opening) => opening <= day).length - 1;
}

const NO_TUTORIAL = {
  "o27.tutos.v1": JSON.stringify({ done: TUTORIALS, skipped: [] }),
};

const prepare = ({ tier, change, lang }) => `(() => {
  if (sessionStorage.getItem("essai-pret") === "1") {
    const raw = localStorage.getItem("o27.partie-essai.v1");
    if (raw) {
      const state = JSON.parse(raw);
      state.tier = ${String(tier)};
      ${change}
      if (state.construction)
        state.construction.durationMs ??= Math.max(0, 2 * (state.construction.endsAt - state.now));
      localStorage.setItem("o27.partie-essai.v1", JSON.stringify(state));
    }
    return;
  }
  if (sessionStorage.getItem("essai")) return;
  localStorage.clear();
  localStorage.setItem("o27.langue", "${lang}");
  sessionStorage.setItem("essai", "1");
})();`;

const closeOne = `(() => {
  const open = document.querySelector("dialog[open], .veil, [role=dialog], [data-tuto-know]");
  if (!open) return null;
  const button =
    [...open.querySelectorAll("button")].find((one) => /Continuer|Continue/.test(one.textContent)) ??
    open.querySelector('[data-testid="glyph-close"], .glyph-close, .close, [data-testid="tuto-got-it"]') ??
    open.querySelector(".dialog-backdrop");
  button?.click();
  return open.outerHTML.slice(0, 300);
})()`;

async function closeWindows(page) {
  let last = null;
  for (let round = 0; round < 20; round++) {
    last = await page.evaluate(closeOne);
    if (last === null) return;
    await sleep(400);
  }
  throw new Error(`une fenêtre reste ouverte : ${last}`);
}

const gameShown = `new Promise((done) => {
  const look = () =>
    document.querySelector('main.page:not([data-tier="loading"])') === null
      ? setTimeout(look, 50)
      : done(true);
  look();
})`;

async function load(page, url) {
  let timer;
  const late = new Promise((_, stop) => {
    timer = setTimeout(() => stop(new Error(`le jeu ne s'affiche pas : ${url}`)), 20_000);
  });
  try {
    await Promise.race([page.goto(url).then(() => page.evaluate(gameShown)), late]);
  } finally {
    clearTimeout(timer);
  }
}

async function openTrial(page, { base, tier, change = "", local = {} }) {
  await page.before(prepare({ tier, change, lang: local["o27.langue"] ?? "fr" }));
  await load(page, `${base}/?vitesse=60`);
  await sleep(2500);
  for (const id of ["arrival-descend", "arrival-skip", "opening-start"]) {
    await page.tap(`[data-testid="${id}"]`);
    await sleep(500);
  }
  await sleep(600);
  await page.evaluate(`(() => {
    sessionStorage.setItem("essai-pret", "1");
    for (const [key, value] of Object.entries(${JSON.stringify(local)})) {
      localStorage.setItem(key, value);
    }
  })()`);
  await load(page, `${base}/`);
  await sleep(3000);
  await closeWindows(page);
}

const BLOCKS = {
  panne: (page, part) => page.call("Network.setBlockedURLs", { urls: [`*${part}*`] }),
  chargement: (page, part) =>
    page.call("Fetch.enable", { patterns: [{ urlPattern: `*${part}*` }] }),
};

async function loadWithout(page, base, { how, part }) {
  await page.call("Network.enable");
  await page.call("Network.setCacheDisabled", { cacheDisabled: true });
  await page.call("Network.setBypassServiceWorker", { bypass: true });
  await BLOCKS[how](page, part);
  await load(page, `${base}/`);
  await sleep(2500);
}

async function tierProblems(page, tier) {
  const seen = await page.evaluate(`document.querySelector("main.page")?.dataset.tier`);
  return seen === String(tier) ? [] : [`palier ${String(seen)} au lieu de ${String(tier)}`];
}

module.exports = {
  BLOCKS,
  NO_TUTORIAL,
  closeWindows,
  contestOn,
  load,
  loadWithout,
  openTrial,
  tierProblems,
};
