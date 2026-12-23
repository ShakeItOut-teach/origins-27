const { sleep } = require("../video/navigateur.cjs");

const prepare = ({ tier, change }) => `(() => {
  if (sessionStorage.getItem("essai-pret") === "1") {
    const raw = localStorage.getItem("o27.partie-essai.v1");
    if (raw) {
      const state = JSON.parse(raw);
      state.tier = ${String(tier)};
      ${change}
      localStorage.setItem("o27.partie-essai.v1", JSON.stringify(state));
    }
    return;
  }
  if (sessionStorage.getItem("essai")) return;
  localStorage.clear();
  localStorage.setItem("o27.langue", "fr");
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

async function openTrial(page, { base, tier, change = "", local = {} }) {
  await page.before(prepare({ tier, change }));
  await page.goto(`${base}/?vitesse=60`);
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
  await page.goto(`${base}/`);
  await sleep(3000);
  await closeWindows(page);
}

async function tierProblems(page, tier) {
  const seen = await page.evaluate(`document.querySelector("main.page")?.dataset.tier`);
  return seen === String(tier) ? [] : [`palier ${String(seen)} au lieu de ${String(tier)}`];
}

module.exports = { closeWindows, openTrial, tierProblems };
