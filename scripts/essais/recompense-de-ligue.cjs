const fs = require("node:fs");
const { open, sleep } = require("../video/navigateur.cjs");
const { byId, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, load, openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const LANG = process.argv[4] ?? "fr";
const PORT = 9790 + (LANG === "en" ? 1 : 0);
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
  ...{ kind, at: 1, level, sugar: 205_500 * MICRO, bricks: 78_090 * MICRO },
  ...{ proteins: 30 * MICRO, energy: 0, boosts: 0 },
  ...more,
});

const CHESTS = {
  "coffre-premier": [chest("league", 0, { heroChests: 5 })],
  "coffre-cinquieme": [chest("league", 0, { heroChests: 1 })],
  "coffre-sans": [chest("league", 1)],
  "coffres-ensemble": [
    chest("league", 0, { heroChests: 5 }),
    chest("quest", 0, { energy: 3, boosts: 2 }),
    chest("league", 0, { heroChests: 3 }),
    chest("league", 1),
  ],
};

const RANKS = {
  "rang-1": { day: 6, rank: 1 },
  "rang-5": { day: 6, rank: 5 },
  "rang-6": { day: 6, rank: 6 },
  "ligue-basse": { day: 6, rank: 400 },
  "jour-26-rang-1": { day: 26, rank: 1 },
  "jour-26-rang-6": { day: 26, rank: 6 },
  "dernier-jour": { day: 27, rank: 1 },
};

const change = (day, chests = []) => `
  localStorage.removeItem("o27.essai.horloge");
  state.now = Date.now();
  state.worldSeed = 27;
  state.slot = 6;
  state.alliance = {
    ...{ banner: "lum", freeUntil: state.now - 1000, points: 0, credits: 0, day: ${String(day)} },
    ...{ donations: 0, donationCredits: 0, helped: 0, gift: true, recommended: "network", syncedAt: state.now },
    tech: { network: 0, reserves: 0, worksites: 0, pack: 0, looting: 0, currents: 0, membrane: 0, reinforcements: 0, sharedUpkeep: 0, donations: 0, helping: 0 },
  };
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
  state.troops.hunter = Number(localStorage.getItem("o27.essai-ligue.v1") ?? 0);
  state.chests = ${JSON.stringify(chests)};`;

const SEEN = `(() => {
  const box = (one) => one.getBoundingClientRect();
  const rows = [...document.querySelectorAll('${byId("ranking-list")} > li')];
  const number = (text) => Number((text ?? "").replace(/[^\\d]/g, ""));
  const league = document.querySelector('${byId("league")}');
  const chests = rows.map((row) => row.querySelector(".rank-chests")?.getAttribute("aria-label") ?? null);
  const gains = [...document.querySelectorAll('${byId("league-gains")} .fact')];
  return {
    rank: Number(document.querySelector('${byId("ranking-me")}')?.dataset.rank ?? 0),
    mine: number(document.querySelector('${byId("ranking-me")} .rank-score')?.firstChild.textContent),
    scores: rows.map((row) => ({
      rank: Number(row.dataset.rank),
      score: number(row.querySelector(".rank-score").firstChild.textContent),
    })),
    chests: chests.filter((one) => one !== null),
    gains: gains.map((one) => one.getAttribute("aria-label")),
    card: league === null ? 0 : Math.round(box(league).height),
    heights: [...new Set(rows.map((row) => Math.round(box(row).height)))],
    out: league === null ? [] : [...league.querySelectorAll("*")]
      .filter((one) => box(one).right > box(league).right + 0.5).map((one) => one.className),
    sideways: document.documentElement.scrollWidth > innerWidth,
  };
})()`;

const LONG_NAME = `document.querySelectorAll(".rank-name")[1].lastChild.textContent = "Microbe des Abysses"`;

const problem = (bad, text) => (bad ? [text] : []);

async function rankingAt(page, hunters) {
  await page.evaluate(`localStorage.setItem("o27.essai-ligue.v1", "${String(hunters)}")`);
  await load(page, `${BASE}/`);
  await sleep(1500);
  await touch(page, byId("tab-season"));
  await sleep(800);
  return page.evaluate(SEEN);
}

async function reachRank(page, rank) {
  const none = await rankingAt(page, 0);
  const some = await rankingAt(page, 1000);
  const each = (some.mine - none.mine) / 1000;
  const top = none.scores.filter((row) => row.rank <= 6).map((row) => row.score);
  if (rank > 6) return none;
  const goal =
    rank === 1 ? top[0] * 1.02 : (top[rank - 2] + (top[rank - 1] ?? top[rank - 2] * 0.996)) / 2;
  return rankingAt(page, Math.round((goal - none.mine) / each));
}

async function ranked(page, size, name) {
  const { day, rank } = RANKS[name];
  const seen = await reachRank(page, rank);
  const last = day === 27;
  await page.evaluate("scrollTo(0, 0)");
  await shoot(page, OUT, size, `${LANG}-${name}`);
  await page.evaluate(LONG_NAME);
  await page.evaluate(
    `document.querySelector('${byId("ranking-list")}').scrollIntoView({ block: "center" })`,
  );
  await shoot(page, OUT, size, `${LANG}-${name}-lignes`);
  console.log(
    `      fiche ${String(seen.card)} px, lignes ${seen.heights.join("/")} px, ${seen.gains.join(" | ")}`,
  );
  const found = [
    ...problem(
      rank <= 6 && seen.rank !== rank,
      `rang ${String(seen.rank)} au lieu de ${String(rank)}`,
    ),
    ...problem(seen.chests.length !== (last ? 0 : 5), `coffres lus : ${seen.chests.join(" | ")}`),
    ...problem(
      seen.gains.length !== (last ? 0 : rank <= 5 ? 4 : 3),
      `gains : ${seen.gains.join(" | ")}`,
    ),
    ...problem(seen.sideways || seen.out.length > 0, `déborde : ${seen.out.join(", ")}`),
  ];
  if (last) return found;
  await touch(page, byId("legend-open"));
  await page.evaluate("scrollTo(0, 0)");
  await shoot(page, OUT, size, `${LANG}-${name}-aide`);
  await touch(page, byId("ranking-cell"));
  await touch(page, byId("legend-open"));
  await page.evaluate("scrollTo(0, 0)");
  await shoot(page, OUT, size, `${LANG}-${name}-cellule`);
  const cell = await page.evaluate(SEEN);
  return [...found, ...problem(cell.chests.length > 0, "des coffres hors de la page Puissance")];
}

const OPENED = `(() => {
  const said = document.querySelector('${byId("chest-said")}')?.textContent ?? "";
  return { said, sideways: document.documentElement.scrollWidth > innerWidth };
})()`;

async function chests(page, size, name) {
  for (const id of ["tab-cell", "slot-vacuole"])
    if (!(await touch(page, byId(id)))) return [`${id} introuvable`];
  await sleep(1000);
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
  const found = [
    ...problem(
      Number(told) !== heroes,
      `${told} coffres de héros dits au lieu de ${String(heroes)}`,
    ),
    ...problem(seen.sideways, "la page déborde"),
  ];
  if (CHESTS[name].length > 1) {
    await touch(page, `[role="dialog"] ${byId("legend-open")}`);
    const named = await page.evaluate(`document.querySelector('[data-legend="chest"]') !== null`);
    found.push(...problem(!named, "le « ? » du bilan ne nomme pas le coffre"));
    await shoot(page, OUT, size, `${LANG}-${name}-aide`);
  }
  return found;
}

const NEWS = `(() => {
  const notes = [...document.querySelectorAll('${byId("updates")} li')];
  const note = notes.find((one) => /votre ligue|your league/.test(one.textContent));
  note?.scrollIntoView({ block: "center" });
  return note?.textContent ?? "";
})()`;

async function appears(page, id) {
  for (let turn = 0; turn < 40; turn += 1) {
    if (await page.evaluate(`document.querySelector('${byId(id)}') !== null`)) return true;
    await sleep(250);
  }
  return false;
}

async function guide(page, size) {
  await touch(page, byId("help-go-Rank"));
  await sleep(1500);
  await touch(page, byId("tab-season"));
  if (!(await appears(page, "tuto-know"))) return "";
  await sleep(600);
  await shoot(page, OUT, size, `${LANG}-tuto`);
  const said = await page.evaluate(`document.querySelector('${byId("tuto-know")}').textContent`);
  await touch(page, byId("tuto-got-it"));
  return said;
}

async function texts(page, size) {
  if (!(await touch(page, byId("help-open")))) return ["l'aide ne s'ouvre pas"];
  if (!(await appears(page, "faq-Rank"))) return ["la question du classement manque"];
  await touch(page, byId("faq-Rank"));
  const answer = await page.evaluate(
    `document.querySelector('${byId("faq-answer-Rank")}')?.textContent ?? ""`,
  );
  await shoot(page, OUT, size, `${LANG}-aide-question`);
  const told = await guide(page, size);
  for (const id of ["account-open", "account-tab-settings", "menu-updates"])
    if (!(await appears(page, id)) || !(await touch(page, byId(id)))) return [`${id} introuvable`];
  await appears(page, "updates");
  const note = await page.evaluate(NEWS);
  await shoot(page, OUT, size, `${LANG}-nouveautes`);
  const said = [answer, note];
  for (const one of [...said, told]) console.log(`      ${one}`);
  return [
    ...problem(!/ 5 /.test(told) || /[{}]/.test(told), `le tuto dit : ${told}`),
    ...problem(
      said.some(
        (one) => !/2 (heures de production|hours of production)/.test(one) || /[{}]/.test(one),
      ),
      "un texte manque ou garde un trou",
    ),
  ];
}

const BENCH = `(async () => {
  const from = async (file, part) => {
    const text = await (await fetch(file)).text();
    return import(text.match(new RegExp('"([^"]*' + part + '[^"]*)"'))[1]);
  };
  const [{ AllianceSheet }, { humanCard }, core, react, dom] = await Promise.all([
    import("/src/ui/AllianceSheet.tsx"),
    import("/src/game/human.fixture.ts"),
    from("/src/game/store.ts", "/core/src/index[.]ts"),
    from("/src/main.tsx", "/react[.]js"),
    from("/src/main.tsx", "/react-dom_client[.]js"),
  ]);
  const state = core.deserializeState(localStorage.getItem("o27.partie-essai.v1"));
  const banner = state.alliance.banner;
  const slots = Array.from({ length: 500 }, (_, slot) => slot).filter(
    (slot) => slot !== state.slot && core.bannerOf(state.worldSeed, slot) === banner,
  );
  const cards = slots.slice(0, 5).map((slot) => humanCard(slot, banner));
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;inset:0;z-index:9999;overflow:auto;background:var(--night)";
  document.body.append(box);
  const no = () => undefined;
  const props = {
    ...{ lang: "${LANG}", state: core.withCrowd(state, { cards }), part: "help" },
    ...{ news: null, chat: null, onOrder: no, onClose: no, onNews: no, onFriend: no },
  };
  dom.default.createRoot(box).render(react.default.createElement(AllianceSheet, props));
  await new Promise((done) => setTimeout(done, 600));
})()`;

const scoresOf = (list) => `(() => {
  const list = document.querySelector('${byId(list)}');
  list?.scrollIntoView({ block: "center" });
  const middle = (one) => {
    const range = document.createRange();
    range.selectNodeContents(one);
    const { top, bottom } = range.getBoundingClientRect();
    return (top + bottom) / 2;
  };
  return [...(list?.querySelectorAll(".rank-row") ?? [])].map((row) => {
    const score = row.querySelector(".rank-score");
    return {
      tight: getComputedStyle(score).display === "grid",
      shift: Math.round((middle(score) - middle(row.firstElementChild)) * 10) / 10,
    };
  });
})()`;

async function neighbours(page, size) {
  await touch(page, byId("tab-season"));
  if (!(await appears(page, "ranking-list"))) return ["le classement ne s'ouvre pas"];
  await touch(page, byId("rubric-contest"));
  if (!(await appears(page, "contest-list"))) return ["le concours ne s'ouvre pas"];
  const found = [];
  const look = async (list, name) => {
    const rows = await page.evaluate(scoresOf(list));
    await shoot(page, OUT, size, `${LANG}-${name}`);
    const shifts = [...new Set(rows.map(({ shift }) => shift))];
    console.log(`      ${name} : ${String(rows.length)} lignes, écart ${shifts.join("/")} px`);
    const tight = rows.length === 0 || rows.some((row) => row.tight || Math.abs(row.shift) > 1);
    found.push(...problem(tight, `${name} : le score n'est plus sur sa ligne`));
  };
  await look("contest-list", "concours");
  await page.evaluate(BENCH);
  await look("bench-list", "banc");
  return found;
}

const SCENES = [
  ...Object.keys(RANKS).map((name) => [name, RANKS[name].day, [], ranked]),
  ...Object.keys(CHESTS).map((name) => [name, 6, CHESTS[name], chests]),
  ["textes", 6, [], texts],
  ["voisins", 6, [], neighbours],
];

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  const only = process.argv[5] ?? "";
  let bad = 0;
  for (const size of SIZES) {
    const browser = await open(PORT);
    try {
      for (const [name, day, waiting, look] of SCENES.filter(([one]) =>
        new RegExp(only).test(one),
      )) {
        const page = await browser.page({ ...size, mobile: size.width < 600 });
        const run = async () => {
          const start = { base: BASE, tier: TIER, change: change(day, waiting), local: LOCAL };
          await openTrial(page, start);
          return [...(await tierProblems(page, TIER)), ...(await look(page, size, name))];
        };
        const problems = await run().catch((error) => [String(error)]);
        bad += problems.length;
        console.log(
          `${problems.length === 0 ? "bon  " : "PANNE"} ${LANG} ${String(size.width)} ${name}`,
        );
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
