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

const closeWindows = `(() => {
  const open = document.querySelector("dialog[open], .veil, [role=dialog]");
  if (!open) return false;
  const button =
    [...open.querySelectorAll("button")].find((one) => /Continuer|Continue/.test(one.textContent)) ??
    open.querySelector('[data-testid="glyph-close"], .glyph-close, .close') ??
    open.querySelector(".dialog-backdrop");
  button?.click();
  return true;
})()`;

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
  for (let round = 0; round < 5; round++) {
    if (!(await page.evaluate(closeWindows))) break;
    await sleep(400);
  }
}

async function tierProblems(page, tier) {
  const seen = await page.evaluate(`document.querySelector("main.page")?.dataset.tier`);
  return seen === String(tier) ? [] : [`palier ${String(seen)} au lieu de ${String(tier)}`];
}

module.exports = { openTrial, tierProblems };
