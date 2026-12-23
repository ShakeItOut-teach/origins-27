const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const PORT = Number(process.argv[4] ?? 9388);

const CASES = [
  { width: 375, height: 667 },
  { width: 412, height: 900 },
  { width: 412, height: 900, still: true },
  { width: 1280, height: 800 },
];

const SAVE = "o27.partie-essai.v1";
const TOLD = "o27.onglets-annonces.v1";

const prepare = `(() => {
  const step = sessionStorage.getItem("essai");
  if (step === null) {
    localStorage.clear();
    localStorage.setItem("o27.langue", "fr");
    sessionStorage.setItem("essai", "naissance");
    return;
  }
  if (step !== "pret") return;
  const raw = localStorage.getItem("${SAVE}");
  if (raw === null) return;
  const state = JSON.parse(raw);
  if (state.tier !== 4) {
    state.tier = 4;
    state.heroes.arrival -= 1;
    localStorage.setItem("${SAVE}", JSON.stringify(state));
  }
})();`;

const seen = `(() => ({
  notice: document.querySelector('[data-testid="tab-new"]')?.textContent ?? null,
  more: document.querySelector('[data-testid="tab-more"]') !== null,
  account: document.querySelector('[data-testid="account"]') !== null,
  covered: document.querySelector(".veil, [data-tuto-know], .arrival-veil") !== null,
}))()`;

const closeAll = `(() => {
  const cover = document.querySelector(".veil, [data-tuto-know]");
  const buttons = [...(cover?.querySelectorAll("button") ?? [])];
  const button =
    buttons.find((one) => one.matches('[data-testid="glyph-close"]')) ??
    buttons.find((one) => /Continuer|Compris|Fermer/.test(one.textContent)) ??
    buttons.at(-1);
  button?.click();
  return cover?.outerHTML.slice(0, 300) ?? null;
})()`;

const tabsAt = `JSON.stringify([...document.querySelectorAll('[role="tab"]')].map((tab) => {
  const { x, y } = tab.getBoundingClientRect();
  return [x, y];
}))`;

async function uncover(page) {
  let last = null;
  for (let turn = 0; turn < 20; turn++) {
    if (!(await page.evaluate(seen)).covered) return;
    last = await page.evaluate(closeAll);
    await sleep(300);
  }
  throw new Error(`une fenêtre reste ouverte : ${String(last)}`);
}

async function load(page) {
  await page.goto(`${BASE}/?vitesse=60`);
  await page.evaluate(`new Promise((done) => {
    const look = () =>
      document.querySelector('[data-testid="tabbar"], [data-testid="arrival"]') === null
        ? setTimeout(look, 50)
        : done(true);
    look();
  })`);
}

async function begin(page) {
  await page.before(prepare);
  await load(page);
  await sleep(1200);
  for (const id of ["arrival-descend", "arrival-skip", "opening-start"]) {
    await page.tap(`[data-testid="${id}"]`);
    await sleep(500);
  }
  await page.evaluate(`(() => {
    sessionStorage.setItem("essai", "pret");
    localStorage.setItem("o27.onglets.v1", '["heroes","cell","map","stories"]');
  })()`);
  await load(page);
}

async function untilGone(page, limit) {
  const start = Date.now();
  while (Date.now() - start < limit) {
    await uncover(page);
    if ((await page.evaluate(seen)).notice === null) return Date.now() - start;
    await sleep(100);
  }
  return null;
}

async function oneCase(browser, { width, height, still = false }) {
  const name = `${String(width)}x${String(height)}${still ? "-sans-mouvement" : ""}`;
  const page = await browser.page({ width, height, scale: 2, mobile: width < 1100 });
  const failures = [];
  const check = (ok, text) => {
    if (!ok) failures.push(text);
  };
  const keep = async (suffix) => {
    if (OUT !== null)
      fs.writeFileSync(path.join(OUT, `${name}-${suffix}.jpg`), await page.shot(88));
  };
  if (still)
    await page.call("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: "reduce" }],
    });
  await begin(page);
  await page
    .evaluate(
      `new Promise((done, stop) => {
      setTimeout(stop, 5000);
      const look = () => (document.querySelector(".veil") ? done(true) : setTimeout(look, 50));
      look();
    })`,
    )
    .catch(() => failures.push("le bilan du retour ne s'est pas ouvert"));
  await uncover(page);
  const place = await page.evaluate(tabsAt);
  check((await page.evaluate(seen)).notice === "Nouveau\u00a0: Plus", "l'annonce ne paraît pas");
  await keep("avec");

  await page.tap('[data-testid="account-open"]');
  await sleep(8000);
  const under = await page.evaluate(seen);
  check(under.account, "la fenêtre du compte ne s'est pas ouverte");
  check(under.notice !== null, "le temps s'écoule sous une fenêtre");
  await uncover(page);

  const lasted = await untilGone(page, 9000);
  check(lasted !== null, "l'annonce reste");
  await sleep(300);
  const after = await page.evaluate(seen);
  check(after.notice === null && after.more, "l'onglet a quitté la barre avec son annonce");
  check((await page.evaluate(tabsAt)) === place, "les onglets bougent quand elle part");
  await keep("sans");

  await page.tap('[data-testid="tab-cell"]');
  await sleep(700);
  check((await page.evaluate(seen)).notice === null, "elle revient en changeant d'onglet");
  await load(page);
  await sleep(1500);
  check((await page.evaluate(seen)).notice === null, "elle revient au rechargement");

  await page.evaluate(`localStorage.removeItem("${TOLD}")`);
  await load(page);
  await uncover(page);
  check((await page.evaluate(seen)).notice !== null, "l'annonce ne paraît pas, deuxième fois");
  await page.tap('[data-testid="tab-more"]');
  await sleep(300);
  check((await page.evaluate(seen)).notice === null, "ouvrir l'onglet ne la retire pas");

  await page.close();
  const time = lasted === null ? "" : ` (partie ${(lasted / 1000).toFixed(1)} s après la fenêtre)`;
  console.log(
    failures.length === 0
      ? `ok    ${name}${time}`
      : `ÉCHEC ${name}${time} : ${failures.join(" ; ")}`,
  );
  return failures.length === 0;
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  const browser = await open(PORT);
  let failed = 0;
  try {
    for (const one of CASES) if (!(await oneCase(browser, one))) failed += 1;
    const last = await browser.page({ width: 375, height: 667 });
    await last.call("Browser.close").catch(() => undefined);
  } finally {
    await browser.close();
  }
  console.log(failed === 0 ? "L'annonce s'en va." : `${String(failed)} cas en échec.`);
  process.exitCode = failed === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
