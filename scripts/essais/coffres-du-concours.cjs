const fs = require("node:fs");
const { open, sleep } = require("../video/navigateur.cjs");
const { byId, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, load, openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const LANG = process.argv[4] ?? "fr";
const PORT = 9760 + (LANG === "en" ? 1 : 0);
const TIER = 12;
const MICRO = 1_000_000;

const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 1280, height: 800 },
];

const LOCAL = {
  ...NO_TUTORIAL,
  "o27.langue": LANG,
  "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
  "o27.plus-loin.vu": "1",
};

const chest = (kind, level, more = {}) => ({
  ...{ kind, at: 1, level, sugar: 325_000 * MICRO, bricks: 123_500 * MICRO },
  ...{ proteins: 300 * MICRO, energy: 0, boosts: 10 },
  ...more,
});

const FORMER = { sugar: 1500 * MICRO, bricks: 1000 * MICRO };

const CHESTS = {
  "coffre-premier": [chest("contest", 1, { heroChests: 10 })],
  "coffre-neuvieme": [chest("contest", 9, { heroChests: 1, boosts: 4 })],
  "coffre-dixieme": [chest("contest", 10, { boosts: 4 })],
  "coffre-ancien": [chest("contest", 1, FORMER)],
  "coffres-ensemble": [
    chest("contest", 1, { heroChests: 10 }),
    chest("league", 0, { heroChests: 5, boosts: 0 }),
    chest("contest", 1, FORMER),
  ],
};

const RANKS = {
  "rang-1": { day: 6, rank: 1 },
  "rang-9": { day: 6, rank: 9 },
  "rang-10": { day: 6, rank: 10 },
  "hors-des-places": { day: 6, rank: 51 },
  "jour-26-rang-1": { day: 26, rank: 1 },
};

const change = (day, chests = []) => `
  localStorage.removeItem("o27.essai.horloge");
  state.now = Date.now();
  state.worldSeed = 27;
  state.slot = 6;
  state.alliance = null;
  state.mutations = ["swiftCilia", "thickWall"];
  state.sorties = [];
  state.construction = null;
  state.queue = [];
  state.quests = null;
  state.seasonStart = ${String(Date.now() - (day - 1) * 86_400_000 - 36_000_000)};
  state.nextRaidAt = state.now + 40 * 86_400_000;
  state.shieldUntil = state.now + 40 * 86_400_000;
  for (const id of Object.keys(state.resources)) state.resources[id] = 9e11;
  for (const id of Object.keys(state.organelles)) state.organelles[id] = 7;
  state.heroes.chests = 0;
  state.heroes.arrival = 0;
  state.troops.hunter = 400_000;
  state.contest = {
    week: ${String(Math.floor((day - 1) / 7))},
    base: Number(localStorage.getItem("o27.essai-concours.v1") ?? 0),
  };
  state.chests = ${JSON.stringify(chests)};`;

const baseFor = (rank) => `(async () => {
  const text = await (await fetch("/src/game/store.ts")).text();
  const core = await import(text.match(/"([^"]*[/]core[/]src[/]index[.]ts[^"]*)"/)[1]);
  const state = core.deserializeState(localStorage.getItem("o27.partie-essai.v1"));
  const { mine, rows } = core.contestBoard(state);
  const others = rows.filter((row) => !row.me).map((row) => row.score);
  const ahead = others[${String(rank)} - 2] ?? others[0] * 1.1;
  const goal = Math.floor((ahead + (others[${String(rank)} - 1] ?? ahead * 0.9)) / 2);
  return Math.max(0, mine.score - (${String(rank)} > 50 ? 1 : goal));
})()`;

const SEEN = `(() => {
  const box = (one) => one.getBoundingClientRect();
  const page = document.querySelector('${byId("contest-sheet")}');
  const bands = [...page.querySelectorAll('${byId("contest-rewards")} > li')];
  const shown = (row) => [...row.querySelectorAll("[aria-label]")].map((one) => one.getAttribute("aria-label"));
  return {
    mine: page.querySelector('${byId("contest-mine")}')?.textContent ?? "",
    text: page.textContent,
    bands: bands.map((row) => [row.querySelector("strong")?.textContent, ...shown(row)].join(" | ")),
    own: page.querySelector('${byId("contest-own")}')?.textContent ?? "",
    legend: page.querySelector('${byId("legend-open")}') !== null,
    heights: [...new Set(bands.map((row) => Math.round(box(row).height)))],
    small: [...page.querySelectorAll("button")].filter((one) => box(one).height < 43.5).length,
    out: [...page.querySelectorAll("*")]
      .filter((one) => box(one).right > innerWidth + 0.5).map((one) => one.className),
    sideways: document.documentElement.scrollWidth > innerWidth,
  };
})()`;

const problem = (bad, text) => (bad ? [text] : []);

const GAINS = `(() => {
  const head = document.querySelector('${byId("contest-rewards")}').parentElement.querySelector(".contest-head:has(.sheet-title)");
  head.scrollIntoView({ block: "start" });
  scrollBy(0, -190);
})()`;

async function appears(page, id) {
  for (let turn = 0; turn < 40; turn += 1) {
    if (await page.evaluate(`document.querySelector('${byId(id)}') !== null`)) return true;
    await sleep(250);
  }
  return false;
}

async function openContest(page) {
  await touch(page, byId("tab-season"));
  if (!(await appears(page, "rubric-contest"))) return false;
  await touch(page, byId("rubric-contest"));
  return appears(page, "contest-list");
}

async function ranked(page, size, name) {
  const { rank, day } = RANKS[name];
  const pays = day <= 21;
  const base = await page.evaluate(baseFor(rank));
  await page.evaluate(`localStorage.setItem("o27.essai-concours.v1", "${String(base)}")`);
  await load(page, `${BASE}/`);
  await sleep(1500);
  if (!(await openContest(page))) return ["le concours ne s'ouvre pas"];
  const seen = await page.evaluate(SEEN);
  await page.evaluate("scrollTo(0, 0)");
  await shoot(page, OUT, size, `${LANG}-${name}`);
  if (pays) {
    await page.evaluate(GAINS);
    await shoot(page, OUT, size, `${LANG}-${name}-gains`);
  }
  console.log(`      ${seen.mine} ; lignes ${seen.heights.join("/")} px`);
  for (const band of [seen.own, ...seen.bands]) console.log(`      ${band}`);
  const found = [
    ...problem(
      rank <= 50 && !new RegExp(`(rang|rank) ${String(rank)}$`).test(seen.mine),
      `au lieu du rang ${String(rank)} : ${seen.mine}`,
    ),
    ...problem(
      pays && rank <= 50
        ? !new RegExp(`(rang|rank)\\s${String(rank)}(?!\\d)`).test(seen.own)
        : seen.own !== "",
      `le gain à soi dit : ${seen.own}`,
    ),
    ...problem(
      seen.legend !== pays || seen.bands.length !== (pays ? 6 : 0),
      "gains en trop ou absents",
    ),
    ...problem(seen.small > 0, `${String(seen.small)} boutons trop petits`),
    ...problem(/[{}]/.test(seen.text), "un texte garde un trou"),
    ...problem(seen.sideways || seen.out.length > 0, `déborde : ${seen.out.join(", ")}`),
  ];
  if (!pays) return found;
  if (!(await touch(page, byId("legend-open")))) return [...found, "pas de « ? »"];
  await page.evaluate(
    `document.querySelector('${byId("legend")}').scrollIntoView({ block: "center" })`,
  );
  const help = await page.evaluate(SEEN);
  await shoot(page, OUT, size, `${LANG}-${name}-aide`);
  return [...found, ...problem(help.sideways || /[{}]/.test(help.text), "la légende déborde")];
}

const OPENED = `(() => {
  const said = document.querySelector('${byId("chest-said")}')?.textContent ?? "";
  return { said, sideways: document.documentElement.scrollWidth > innerWidth };
})()`;

async function chests(page, size, name) {
  for (const id of ["tab-cell", "slot-vacuole"])
    if (!(await touch(page, byId(id)))) return [`${id} introuvable`];
  await sleep(1000);
  await shoot(page, OUT, size, `${LANG}-${name}-stock`);
  if (!(await touch(page, byId("stock-open-chest")))) return ["aucun coffre à ouvrir"];
  await sleep(1200);
  await shoot(page, OUT, size, `${LANG}-${name}-ferme`);
  await touch(page, byId(CHESTS[name].length > 1 ? "chest-open-all" : "chest-box"));
  await sleep(2500);
  const seen = await page.evaluate(OPENED);
  await shoot(page, OUT, size, `${LANG}-${name}`);
  console.log(`      ${seen.said}`);
  const heroes = CHESTS[name].reduce((sum, one) => sum + (one.heroChests ?? 0), 0);
  const told = /\+(\d+)\s(?:coffres? de héros|hero chests?)/.exec(seen.said)?.[1] ?? "0";
  return [
    ...problem(
      Number(told) !== heroes,
      `${told} coffres de héros dits au lieu de ${String(heroes)}`,
    ),
    ...problem(seen.sideways, "la page déborde"),
  ];
}

async function guide(page, size) {
  await touch(page, byId("help-go-Contest"));
  await sleep(1500);
  await openContest(page);
  if (!(await appears(page, "tuto-know"))) return "";
  await sleep(600);
  await shoot(page, OUT, size, `${LANG}-tuto`);
  const said = await page.evaluate(`document.querySelector('${byId("tuto-know")}').textContent`);
  await touch(page, byId("tuto-got-it"));
  return said;
}

const CHESTS_TOLD = /(coffres de héros|hero chests)/i;

const NEWS = `(() => {
  const list = [...document.querySelectorAll('${byId("updates")} li')];
  const note = list.find((one) => ${String(CHESTS_TOLD)}.test(one.textContent));
  note?.scrollIntoView({ block: "center" });
  return note?.textContent ?? "";
})()`;

async function texts(page, size) {
  if (!(await touch(page, byId("help-open")))) return ["l'aide ne s'ouvre pas"];
  if (!(await appears(page, "faq-Contest"))) return ["la question du concours manque"];
  await touch(page, byId("faq-Contest"));
  const answer = await page.evaluate(
    `document.querySelector('${byId("faq-answer-Contest")}')?.textContent ?? ""`,
  );
  await shoot(page, OUT, size, `${LANG}-aide-question`);
  const told = await guide(page, size);
  for (const id of ["account-open", "account-tab-settings", "menu-updates"])
    if (!(await appears(page, id)) || !(await touch(page, byId(id)))) return [`${id} introuvable`];
  await appears(page, "updates");
  const note = await page.evaluate(NEWS);
  await shoot(page, OUT, size, `${LANG}-nouveautes`);
  const said = [answer, told, note];
  for (const one of said) console.log(`      ${one}`);
  return said.flatMap((one) =>
    problem(!CHESTS_TOLD.test(one) || /[{}]/.test(one), `texte : ${one}`),
  );
}

const SCENES = [
  ...Object.keys(RANKS).map((name) => [name, RANKS[name].day, [], ranked]),
  ...Object.keys(CHESTS).map((name) => [name, 6, CHESTS[name], chests]),
  ["textes", 6, [], texts],
];

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  const only = new RegExp(process.argv[5] ?? "");
  const sizes = new RegExp(process.argv[6] ?? "");
  let bad = 0;
  for (const size of SIZES.filter(({ width }) => sizes.test(String(width)))) {
    const browser = await open(PORT);
    try {
      for (const [name, day, waiting, look] of SCENES.filter(([one]) => only.test(one))) {
        const page = await browser.page({ ...size, mobile: size.width < 600 });
        const run = async () => {
          const start = { base: BASE, tier: TIER, change: change(day, waiting), local: LOCAL };
          await openTrial(page, start);
          return [...(await tierProblems(page, TIER)), ...(await look(page, size, name))];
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
