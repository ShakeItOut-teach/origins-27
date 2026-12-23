const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");
const { closeWindows, openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const PORT = Number(process.argv[4] ?? 9388);

const CASES = [
  { width: 375, height: 667 },
  { width: 412, height: 900 },
  { width: 412, height: 900, still: true },
  { width: 1280, height: 800 },
];

const TOLD = "o27.onglets-annonces.v1";

const seen = `(() => ({
  notice: document.querySelector('[data-testid="tab-new"]')?.textContent ?? null,
  more: document.querySelector('[data-testid="tab-more"]') !== null,
  account: document.querySelector('[data-testid="account"]') !== null,
}))()`;

const tabsAt = `JSON.stringify([...document.querySelectorAll('[role="tab"]')].map((tab) => {
  const { x, y } = tab.getBoundingClientRect();
  return [x, y];
}))`;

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

async function untilGone(page, limit) {
  const start = Date.now();
  while (Date.now() - start < limit) {
    await closeWindows(page);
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
  await openTrial(page, {
    base: BASE,
    tier: 4,
    change: "state.heroes.arrival = Math.max(0, state.heroes.arrival - 1);",
    local: { "o27.onglets.v1": '["heroes","cell","map","stories"]' },
  });
  failures.push(...(await tierProblems(page, 4)));
  const place = await page.evaluate(tabsAt);
  check((await page.evaluate(seen)).notice === "Nouveau\u00a0: Plus", "l'annonce ne paraît pas");
  await keep("avec");

  await page.tap('[data-testid="account-open"]');
  await sleep(8000);
  const under = await page.evaluate(seen);
  check(under.account, "la fenêtre du compte ne s'est pas ouverte");
  check(under.notice !== null, "le temps s'écoule sous une fenêtre");
  await closeWindows(page);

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
  await closeWindows(page);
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
