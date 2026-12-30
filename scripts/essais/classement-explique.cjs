const fs = require("node:fs");
const { open, sleep } = require("../video/navigateur.cjs");
const { byId, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, contestOn, openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const LANG = process.argv[4] ?? "fr";
const ONLY = new RegExp(process.argv[5] ?? "");
const PORT = 9794 + (LANG === "en" ? 1 : 0);
const TIER = 12;
const DAY_MS = 86_400_000;

const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 412, height: 915 },
  { width: 1280, height: 800 },
];

const LOCAL = {
  ...NO_TUTORIAL,
  "o27.langue": LANG,
  "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
  "o27.plus-loin.vu": "1",
};

const RANKINGS = ["power", "cell", "troops", "loot", "defense", "duel"];
const CONTESTS = {
  "concours-cellules-filles": 9,
  "concours-pilleur": 12,
  "concours-puissance": 15,
  "concours-tueur": 18,
  "concours-tueur-debut": 17,
  "concours-dernier": 24,
  "concours-depart": 8,
  "concours-repos": 26,
};

const startOf = (day) => Date.now() - day * DAY_MS + 12_000_000;

const contestAt = (day, name) => {
  const week = contestOn(startOf(day), day);
  const base = name === "concours-depart" ? 1e15 : 1;
  const wins = {
    specimens: [2140, 1980, 1510, 1210, 640],
    humans: { "attack:o:11": 1730, "defense:o:31": 300 },
  };
  const beaten = name === "concours-tueur" ? { base: 0, wins } : { base };
  return JSON.stringify(week < 0 ? null : { week, ...beaten });
};

const change = (day, name) => `
  localStorage.removeItem("o27.essai.horloge");
  state.now = Date.now();
  state.worldSeed = 27;
  state.slot = 6;
  state.mutations = ["swiftCilia", "thickWall"];
  state.sorties = [];
  state.construction = null;
  state.queue = [];
  state.quests = null;
  state.seasonStart = ${String(startOf(day))};
  state.nextRaidAt = state.now + 40 * ${String(DAY_MS)};
  state.shieldUntil = state.now + 40 * ${String(DAY_MS)};
  state.zone = 1;
  for (const id of Object.keys(state.resources)) state.resources[id] = 9e10;
  for (const id of Object.keys(state.organelles)) state.organelles[id] = 12;
  for (const id of ["hunter", "toxic", "guardian", "rotifer"]) state.troops[id] = 160;
  state.troopRank = 3;
  state.counters.lootTaken = 184_250;
  state.counters.attacksRepelled = 7;
  state.contest = ${contestAt(day, name)};
  state.chests = [];`;

const SEEN = `(() => {
  const box = (one) => one.getBoundingClientRect();
  const legend = document.querySelector('${byId("legend")}');
  const view = document.querySelector('${byId("ranking-sheet")}, ${byId("contest-sheet")}');
  const title = document.querySelector('${byId("edge-title")}, ${byId("contest-theme")}');
  return {
    title: title?.textContent ?? "",
    titleAt: title === null ? -1 : Math.round(box(title).bottom),
    places: [...document.querySelectorAll('.rank-place, ${byId("contest-list")} li > span:first-child')]
      .map((one) => one.textContent),
    own: document.querySelector('${byId("contest-own")}') !== null,
    text: view?.textContent ?? "",
    legend: legend?.textContent ?? null,
    legendEnd: legend === null ? 0 : Math.round(box(legend).bottom),
    height: legend === null ? 0 : Math.round(box(legend).height),
    out: view === null ? [] : [...view.querySelectorAll("*")]
      .filter((one) => box(one).right > innerWidth + 0.5).map((one) => String(one.className)),
    sideways: document.documentElement.scrollWidth > innerWidth,
  };
})()`;

const problem = (bad, text) => (bad ? [text] : []);

async function look(page, size, name, needsLegend) {
  await page.evaluate("scrollTo(0, 0)");
  await sleep(300);
  const seen = await page.evaluate(SEEN);
  if (seen.legend !== null && seen.legendEnd > size.height - 70) {
    await page.evaluate(`scrollTo(0, ${String(seen.titleAt - 230)})`);
    await sleep(300);
  }
  await shoot(page, OUT, size, `${LANG}-${name}`);
  console.log(
    `      ${name} : « ${seen.title} » à ${String(seen.titleAt)} px, légende ${String(seen.height)} px`,
  );
  return [
    ...problem(seen.sideways || seen.out.length > 0, `${name} déborde : ${seen.out.join(", ")}`),
    ...problem(/minuit|midnight|\\{\w|undefined|NaN/i.test(seen.text), `${name} : texte faux`),
    ...problem(seen.titleAt < 0 || seen.titleAt > size.height, `${name} : le nom ne se voit pas`),
    ...problem(needsLegend && seen.legend === null, `${name} : le « ? » ne s'ouvre pas`),
    ...problem(
      /duel|depart/.test(name) && (seen.own || seen.places.some((one) => one !== "–")),
      `${name} : un rang sans point`,
    ),
  ];
}

async function rankings(page, size) {
  await touch(page, byId("tab-season"));
  await sleep(900);
  const found = [];
  for (const id of RANKINGS) {
    await touch(page, byId(`ranking-${id}`));
    await sleep(300);
    found.push(...(await look(page, size, `classement-${id}`, false)));
    if (await touch(page, byId("ranking-legend")))
      found.push(...(await look(page, size, `classement-${id}-aide`, true)));
    else found.push(`${id} : pas de « ? »`);
  }
  await touch(page, byId("ranking-power"));
  await touch(page, byId("legend-open"));
  return [...found, ...(await look(page, size, "ligue-aide", true))];
}

async function contest(page, size, name) {
  await touch(page, byId("tab-season"));
  await sleep(900);
  await touch(page, byId("rubric-contest"));
  await sleep(900);
  if (name === "concours-repos") {
    await shoot(page, OUT, size, `${LANG}-${name}`);
    const said = await page.evaluate(
      `document.querySelector('${byId("contest-rest")}')?.textContent ?? ""`,
    );
    console.log(`      ${said}`);
    return problem(said === "", "les jours de repos ne se disent pas");
  }
  const found = await look(page, size, name, false);
  if (await touch(page, byId("contest-legend")))
    found.push(...(await look(page, size, `${name}-aide`, true)));
  else found.push("pas de « ? »");
  await touch(page, byId("contest-legend"));
  await touch(page, byId("legend-open"));
  return [...found, ...(await look(page, size, `${name}-gains-aide`, true))];
}

const SCENES = [
  ["classements", 6, rankings],
  ...Object.keys(CONTESTS).map((name) => [name, CONTESTS[name], contest]),
];

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let bad = 0;
  for (const size of SIZES) {
    const browser = await open(PORT);
    try {
      for (const [name, day, scene] of SCENES.filter(([one]) => ONLY.test(one))) {
        const page = await browser.page({ ...size, mobile: size.width < 600 });
        const run = async () => {
          await openTrial(page, {
            base: BASE,
            tier: TIER,
            change: change(day, name),
            local: LOCAL,
          });
          return [...(await tierProblems(page, TIER)), ...(await scene(page, size, name))];
        };
        const problems = await run().catch((error) => [String(error)]);
        bad += problems.length;
        const verdict = problems.length === 0 ? "bon  " : "PANNE";
        console.log(`${verdict} ${LANG} ${String(size.width)} ${name}`);
        for (const text of problems) console.log(`      ${text}`);
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
  process.exitCode = bad === 0 ? 0 : 1;
}

void main();
