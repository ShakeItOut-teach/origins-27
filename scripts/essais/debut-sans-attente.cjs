const fs = require("node:fs");
const { sleep } = require("../video/navigateur.cjs");
const { SIZES, SLOW, alone, byId, openBuilding, openTool, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, closeWindows, load, openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const LANGS = process.argv[4]?.split(",") ?? ["fr", "en"];
const PREFIX = process.argv[5] ?? "apres";
const ONLY = process.argv[6]?.split(",") ?? null;
const PORT = 9627;
const SAVE = "o27.partie-essai.v1";
const PLACE = byId("cut-target-place");
const FINISH = byId("boost-construction");

const SAID = {
  fr: {
    boosts: "60 minutes de votre premier coffre servent tout de suite",
    auto: "elle garde 6 d’énergie et repart à 10",
    news: ["60 minutes d’accélérateurs", "reviennent bien plus vite", "vous garde 6 d’énergie"],
    tuto: "elles s’arrêtent à 6 d’énergie et repartent à 10",
    hour: "pas avant le jour 4",
  },
  en: {
    boosts: "60 minutes from your first chest work right away",
    auto: "it keeps 6 energy and leaves again at 10",
    news: ["60 minutes of boosters", "come back much sooner", "keeps 6 energy for you"],
    tuto: "they stop at 6 energy and leave again at 10",
    hour: "not before day 4",
  },
};

const CLOCK = `${SLOW}
  localStorage.setItem("o27.essai.horloge", JSON.stringify({ real: start, game: start, speed: 60 }));
  state.now = Date.now();
  state.heroes.chests = 0;
  state.heroes.arrival = 0;
  state.firstHour = null;
  state.placeReadyAt = {};
  state.sorties = [];`;

const BUILDING = `${CLOCK}
  Object.assign(state, { boostMs: 3_600_000, startBoostMs: 3_600_000, buildQueue: [] });
  state.organelles.nucleus = 1;
  state.counters.harvests = 12;
  state.energyAt = state.now;
  state.construction = { organelle: "mitochondrion", toLevel: 2, endsAt: state.now + 90_000, helped: true };
  state.organelles.mitochondrion = 1;`;

const LONG = `${BUILDING}
  state.construction.endsAt = state.now + 10_800_000;`;

const HARVESTING = `${CLOCK}
  Object.assign(state, { construction: null, autoHarvest: true, autoNext: "0:0", energy: 9 });
  Object.assign(state.resources, { sugar: 0, bricks: 0 });
  state.energyAt = state.now - 1_200_000 + 12_000;`;

const RESTED = `${CLOCK}
  Object.assign(state, { construction: null, autoHarvest: false, energy: 10, energyAt: state.now });`;

const PLAYING = `${RESTED}
  state.firstHour = { leftMs: 3_000_000, endsBy: state.now + 80_000_000 };
  state.energyAt = state.now + 120_000;`;

const saved = `JSON.parse(localStorage.getItem("${SAVE}"))`;
const problem = (bad, text) => (bad ? [text] : []);
const textOf = (page, selector) =>
  page.evaluate(
    `document.querySelector('${selector}')?.textContent.replaceAll("\\u00A0", " ") ?? ""`,
  );
const seen = (page, selector) => page.evaluate(`document.querySelector('${selector}') !== null`);
const sideways = (page) => page.evaluate("document.documentElement.scrollWidth > innerWidth");

async function finish(page, { photo }) {
  await openBuilding(page, "mitochondrion");
  await photo("1-chantier");
  const offered = await seen(page, FINISH);
  if (offered) await touch(page, FINISH);
  await sleep(900);
  await photo("2-fini");
  const state = await page.evaluate(saved);
  return [
    ...problem(!offered, "aucun bouton « Finir » sur le chantier"),
    ...problem(state.construction !== null, "le chantier n'est pas fini"),
    ...problem(state.organelles.mitochondrion !== 2, "le niveau n'a pas monté"),
    ...problem(!(state.startBoostMs < 3_600_000), "l'heure offerte n'a pas servi"),
    ...problem(await sideways(page), "la page dépasse en largeur"),
  ];
}

async function hour(page, { photo, said }) {
  await openBuilding(page, "mitochondrion");
  await photo("8-heure");
  const offered = await textOf(page, FINISH);
  await touch(page, `.sheet ${byId("legend-open")}`);
  await photo("8-heure-aide");
  const sheet = await textOf(page, byId("sheet-legend"));
  const wide = await sideways(page);
  await touch(page, byId("glyph-close"));
  await touch(page, byId("queue-open"));
  await photo("8-file");
  await touch(page, `${byId("queue-legend")} ${byId("legend-open")}`);
  await photo("8-file-aide");
  const queue = await textOf(page, byId("queue-legend"));
  return [
    ...problem(!offered.includes("1 h"), `bouton : « ${offered} »`),
    ...problem(!sheet.includes(said.hour), `« ? » de la fiche : « ${sheet} »`),
    ...problem(!queue.includes(said.hour), `« ? » de la file : « ${queue} »`),
    ...problem(wide || (await sideways(page)), "la page dépasse en largeur"),
  ];
}

const PLACES = `[...document.querySelectorAll('${PLACE}')].length`;

async function trips(page, { photo }) {
  await touch(page, byId("tab-map"));
  await sleep(1800);
  const times = [];
  for (let index = 0; index < (await page.evaluate(PLACES)); index += 1) {
    await touch(page, PLACE, index);
    const time = await textOf(page, `${byId("place-sheet")} .cost-time`);
    times.push(time);
    if (/^(1 min|3 min)/.test(time) && !times.slice(0, -1).includes(time)) await photo("3-trajet");
    await touch(page, byId("glyph-close"));
  }
  return [
    ...problem(!times.some((time) => /^1 min/.test(time)), `trajets : ${times.join(", ")}`),
    ...problem(
      times.some((time) => /^3 min/.test(time)),
      `trajets : ${times.join(", ")}`,
    ),
  ];
}

async function leaves(page, { photo }) {
  await touch(page, byId("tab-map"));
  await sleep(500);
  const before = await page.evaluate(saved);
  const lit = await seen(page, `${byId("auto-harvest")}[aria-pressed="true"]`);
  await photo("4-attente");
  await sleep(13_000);
  await photo("4-recolte-repartie");
  const after = await page.evaluate(saved);
  const [trip] = after.sorties;
  return [
    ...problem(before.sorties.length > 0, "elle est repartie avant l'énergie pleine"),
    ...problem(!lit, "le bouton n'est pas allumé pendant l'attente"),
    ...problem(trip === undefined, "la récolte n'est pas repartie"),
    ...problem(trip !== undefined && trip.auto !== true, "la sortie n'est pas automatique"),
    ...problem(after.energy !== 10 - (trip?.energy ?? 0), `énergie : ${String(after.energy)}`),
  ];
}

async function help(page, { photo, said }) {
  await touch(page, byId("help-open"));
  await sleep(800);
  const found = [];
  for (const [id, words] of [
    ["Boosts", said.boosts],
    ["Auto", said.auto],
  ]) {
    await touch(page, byId(`faq-${id}`));
    await page.evaluate(`document.querySelector('${byId(`faq-answer-${id}`)}')
      ?.scrollIntoView({ block: "center" })`);
    await sleep(400);
    await photo(`5-aide-${id}`);
    const text = await textOf(page, byId(`faq-answer-${id}`));
    found.push(...problem(!text.includes(words), `aide ${id} : « ${text} »`));
  }
  return found;
}

const tutorial =
  (shot) =>
  async (page, { photo, said }) => {
    await touch(page, byId("help-open"));
    await sleep(800);
    await touch(page, byId("help-go-AutoHarvest"));
    await sleep(1200);
    await touch(page, byId("tab-map"));
    await sleep(1500);
    await openTool(page, "auto-harvest");
    await sleep(1200);
    await touch(page, byId("auto-harvest-understood"));
    await touch(page, `${byId("auto-harvest-notice")} ${byId("glyph-close")}`);
    await sleep(1200);
    await photo(shot);
    const know = await textOf(page, byId("tuto-know"));
    return problem(!know.includes(said.tuto), `tuto : « ${know} »`);
  };

async function news(page, { photo, said }) {
  for (const id of ["account-open", "account-tab-settings", "menu-updates"])
    await touch(page, byId(id));
  await sleep(500);
  await photo("7-nouveautes");
  const text = await textOf(page, byId("updates"));
  return said.news.flatMap((words) =>
    problem(!text.includes(words), `nouveautés sans « ${words} »`),
  );
}

const SCENES = [
  ["finir", 1, BUILDING, finish],
  ["trajets", 4, RESTED, trips],
  ["relance", 4, HARVESTING, leaves],
  ["aide", 4, RESTED, help],
  ["tuto", 4, RESTED, tutorial("6-tuto")],
  ["tuto-heure", 4, PLAYING, tutorial("6-tuto-heure")],
  ["heure", 1, LONG, hour],
  ["nouveautes", 4, RESTED, news],
];
const TABS = { "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories"]) };

if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
alone(PORT, async (browser) => {
  let bad = 0;
  for (const size of SIZES.filter(({ width }) => width !== 412))
    for (const lang of LANGS)
      for (const [name, tier, change, act] of SCENES.filter(
        ([scene]) => ONLY?.includes(scene) ?? true,
      )) {
        const page = await browser.page({ ...size, mobile: size.width < 1100 });
        const local = { ...NO_TUTORIAL, ...TABS, "o27.langue": lang };
        const photo = (shot) => shoot(page, OUT, size, `${PREFIX}-${lang}-${shot}`);
        const run = async () => {
          await openTrial(page, { base: BASE, tier, change, local });
          await load(page, `${BASE}/`);
          await sleep(2500);
          await closeWindows(page);
          return [
            ...(await tierProblems(page, tier)),
            ...(await act(page, { photo, said: SAID[lang] })),
          ];
        };
        const problems = await run().catch((error) => [String(error)]);
        bad += problems.length;
        console.log(
          `${problems.length === 0 ? "bon  " : "PANNE"} ${lang} ${String(size.width)} ${name}`,
        );
        for (const text of problems) console.log(`      ${text}`);
        await page.close();
      }
  console.log(bad === 0 ? "tout est bon" : `${String(bad)} problèmes`);
  process.exitCode = bad === 0 ? 0 : 1;
});
