const fs = require("node:fs");
const { sleep } = require("../video/navigateur.cjs");
const { SIZES, SLOW, alone, byId, count, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, closeWindows, load, openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const LANGS = process.argv[4]?.split(",") ?? ["fr", "en"];
const PORT = 9627;
const TIER = 4;
const FULL = 10;
const SAVE = "o27.partie-essai.v1";
const SCENE = "essai-scene";
const PLACE = byId("cut-target-place");
const SAID = { fr: /60 premières minutes/, en: /first 60 minutes/ };

const CHANGE = `${SLOW}
  localStorage.setItem("o27.essai.horloge", JSON.stringify({ real: start, game: start, speed: 60 }));
  const scene = JSON.parse(sessionStorage.getItem("${SCENE}") ?? "{}");
  state.now = Date.now();
  state.energy = scene.energy ?? 3;
  state.energyAt = state.now + (scene.leftMs ?? 3_000_000);
  state.sorties = [];
  state.placeReadyAt = {};
  state.autoHarvest = false;`;

const LOCAL = { "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories"]) };

const saved = `JSON.parse(localStorage.getItem("${SAVE}"))`;
const problem = (bad, text) => (bad ? [text] : []);

const GAUGE = `(() => {
  const gauge = document.querySelector('${byId("counter-energy")}');
  const next = document.querySelector('${byId("energy-next")}');
  return {
    value: Number.parseInt(gauge.querySelector(".counter-value").textContent, 10),
    grains: document.querySelectorAll('.flights [data-icon="energy"], .flights .is-energy, .flights > *').length,
    next: next === null || getComputedStyle(next).display === "none" ? null : next.textContent,
    sideways: document.documentElement.scrollWidth > innerWidth,
  };
})()`;

async function play(page, scene) {
  await page.evaluate(
    `sessionStorage.setItem("${SCENE}", ${JSON.stringify(JSON.stringify(scene))})`,
  );
  await load(page, `${BASE}/`);
  await sleep(2500);
  await closeWindows(page);
}

async function refill(page, { photo }) {
  await play(page, {});
  await touch(page, byId("tab-map"));
  await sleep(1800);
  const before = await page.evaluate(GAUGE);
  await photo("1-avant");
  if (!(await touch(page, PLACE))) return ["aucun lieu à récolter"];
  await sleep(900);
  await photo("2-fiche");
  await page.evaluate(`document.querySelector('${byId("place-send")}').click()`);
  await sleep(50);
  const during = await page.evaluate(GAUGE);
  await photo("3-pendant");
  await sleep(1800);
  const after = await page.evaluate(GAUGE);
  await photo("4-apres");
  const state = await page.evaluate(saved);
  return [
    ...problem(before.value !== 3, `avant : ${String(before.value)}`),
    ...problem(before.next !== null, `avant : attente affichée « ${String(before.next)} »`),
    ...problem(during.grains === 0, "aucun grain ne vole vers la jauge"),
    ...problem(after.value !== FULL, `après : ${String(after.value)}`),
    ...problem(after.sideways, "la page dépasse en largeur"),
    ...problem(state.sorties.length !== 1, `${String(state.sorties.length)} sorties`),
    ...problem(state.energyAt <= state.now, "l'heure s'est arrêtée au remplissage"),
  ];
}

async function end(page, { photo, size }) {
  await play(page, { energy: 4, leftMs: 6000 });
  const before = await page.evaluate(GAUGE);
  await sleep(6500);
  const full = await page.evaluate(GAUGE);
  await photo("5-fin-de-l-heure");
  await play(page, { energy: 6, leftMs: -5000 });
  const later = await page.evaluate(GAUGE);
  await photo("6-ensuite");
  return [
    ...problem(before.value !== 4, `fin : ${String(before.value)} avant`),
    ...problem(full.value !== FULL, `fin : ${String(full.value)} après`),
    ...problem(later.value !== 6, `ensuite : ${String(later.value)}`),
    ...problem(size.width >= 600 && later.next === null, "ensuite : l'attente ne revient pas"),
  ];
}

async function help(page, { photo, lang }) {
  await play(page, {});
  await touch(page, byId("help-open"));
  await sleep(800);
  await touch(page, byId("faq-Energy"));
  await page.evaluate(`document.querySelector('${byId("faq-answer-Energy")}')
    ?.scrollIntoView({ block: "center" })`);
  await sleep(500);
  await photo("7-aide");
  const text = await page.evaluate(
    `document.querySelector('${byId("faq-answer-Energy")}')?.textContent ?? ""`,
  );
  return [
    ...problem(!SAID[lang].test(text.replaceAll("\u00A0", " ")), `aide : « ${text} »`),
    ...problem((await page.evaluate(count(byId("help-sheet")))) !== 1, "l'aide n'est pas ouverte"),
  ];
}

const SCENES = { remplir: refill, fin: end, aide: help };

if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
alone(PORT, async (browser) => {
  let bad = 0;
  for (const size of SIZES.filter(({ width }) => width !== 412))
    for (const lang of LANGS) {
      const page = await browser.page({ ...size, mobile: size.width < 1100 });
      const local = { ...NO_TUTORIAL, ...LOCAL, "o27.langue": lang };
      await openTrial(page, { base: BASE, tier: TIER, change: CHANGE, local });
      const photo = (shot) => shoot(page, OUT, size, `${lang}-${shot}`);
      for (const [name, act] of Object.entries(SCENES)) {
        const run = async () => [
          ...(await tierProblems(page, TIER)),
          ...(await act(page, { photo, lang, size })),
        ];
        const problems = await run().catch((error) => [String(error)]);
        bad += problems.length;
        console.log(
          `${problems.length === 0 ? "bon  " : "PANNE"} ${lang} ${String(size.width)} ${name}`,
        );
        for (const text of problems) console.log(`      ${text}`);
      }
      await page.close();
    }
  console.log(bad === 0 ? "tout est bon" : `${String(bad)} problèmes`);
  process.exitCode = bad === 0 ? 0 : 1;
});
