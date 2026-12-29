const fs = require("node:fs");
const { open, sleep } = require("../video/navigateur.cjs");
const { byId, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const LANG = process.argv[4] ?? "fr";
const PORT = 9780 + (LANG === "en" ? 1 : 0);
const TIER = 12;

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
  "o27.quete-coffre.v1": JSON.stringify({ on: true, opened: 5, told: true }),
};

const ALLY = { slot: 435, x: -69, y: 96, fromX: -76, fromY: 84 };

const quest = (id, target, progress, more = {}) => ({
  ...{ id, target, progress, challenge: false, claimed: false },
  ...more,
});

const ASKED = {
  allie: [
    quest("nearAlly", 6, 2, { toward: "ALLY" }),
    quest("sayHello", 1, 0),
    quest("sendEmoji", 1, 1),
    quest("giveAlliance", 3, 1),
    quest("beatPredator", 1, 0),
  ],
  autres: [
    quest("helpAllies", 10, 4),
    quest("takeGift", 1, 1),
    quest("openHeroChests", 3, 1),
    quest("boostBuild", 1, 0),
    quest("startEvolution", 1, 0),
  ],
  organite: [
    quest("upgradeStore", 1, 0),
    quest("tapSugar", 8_000_000, 3_000_000),
    quest("farExpedition", 1, 0),
    quest("winHunts", 2, 2),
    quest("trainCells", 5, 2),
  ],
};

const finished = (items) => items.map((one) => ({ ...one, progress: one.target }));

const PAGES = {
  ...ASKED,
  "allie-faites": finished(ASKED.allie),
  "autres-faites": finished(ASKED.autres),
  "organite-fait": finished(ASKED.organite),
};

const change = (items) => `
  localStorage.removeItem("o27.essai.horloge");
  state.now = Date.now();
  state.worldSeed = 27;
  state.slot = 6;
  state.alliance = {
    ...{ banner: "lum", freeUntil: state.now - 1000, points: 0, credits: 0, day: 12 },
    ...{ donations: 0, donationCredits: 0, helped: 0, gift: false, recommended: "network", syncedAt: state.now },
    tech: { network: 0, reserves: 0, worksites: 0, pack: 0, looting: 0, currents: 0, membrane: 0, reinforcements: 0, sharedUpkeep: 0, donations: 0, helping: 0 },
  };
  state.sorties = [];
  state.construction = null;
  state.counters.harvests = 40;
  state.mutations = ["swiftCilia", "thickWall"];
  state.seasonStart = state.now - 11 * 86_400_000 - 36_000_000;
  for (const id of Object.keys(state.organelles)) state.organelles[id] = 7;
  Object.assign(state.organelles, { nursery: 6, symbiosome: 5, vacuole: 16 });
  state.heroes.chests = 0;
  state.heroes.arrival = 0;
  state.heroes.owned = { "heros-limule": { level: 3, stars: 1, experience: 0 } };
  state.quests = { day: 12, items: ${JSON.stringify([
    ...items,
    quest("challengeHunts", 6, 1, { challenge: true }),
  ]).replace('"ALLY"', JSON.stringify(ALLY))} };`;

const SEEN = `(() => {
  const see = document.querySelector('${byId("quest-ally")}');
  see?.scrollIntoView({ block: "center" });
  const box = see?.getBoundingClientRect();
  const names = [...document.querySelectorAll(".hero-task-text strong")];
  return {
    named: names.map((one) => one.textContent),
    cut: names.filter((one) => one.scrollWidth > one.clientWidth + 1).length,
    see: box === undefined ? null : { height: box.height, right: box.right },
    wide: innerWidth,
    sideways: document.documentElement.scrollWidth > innerWidth,
  };
})()`;

const LAST = `[...document.querySelectorAll(".hero-task")].at(-2)?.scrollIntoView({ block: "center" })`;

const EMOJI = `(() => {
  const all = [...document.querySelectorAll(".hero-task")];
  const one = all.find((task) => /[ée]moji/i.test(task.textContent));
  one?.scrollIntoView({ block: "center" });
  return one !== undefined;
})()`;

const SHOWN = `(() => {
  const sheet = document.querySelector('${byId("rival-sheet")}');
  return sheet?.textContent.includes(${JSON.stringify(String(ALLY.slot + 1))}) === true;
})()`;

const NEWS = `(() => {
  const list = [...document.querySelectorAll('${byId("updates")} li')].map((one) => one.textContent);
  document.querySelector('${byId("updates")}')?.scrollIntoView({ block: "start" });
  return list;
})()`;

const FREE = {
  fr: /^Améliorez l’organite de votre choix$/,
  en: /^Upgrade any organelle$/,
};

const TOLD = {
  fr: [
    /le chantier terminé la valide/i,
    /Des quêtes du jour se font avec votre alliance/,
    /De nouvelles quêtes du jour/,
  ],
  en: [
    /finishing the worksite completes it/i,
    /Some daily quests are done with your alliance/,
    /New daily quests/,
  ],
};

async function news(page, size) {
  for (const id of ["account-open", "account-tab-settings", "menu-updates"])
    if (!(await touch(page, byId(id)))) return [`${id} introuvable`];
  const list = await page.evaluate(NEWS);
  await sleep(300);
  await shoot(page, OUT, size, `${LANG}-quetes-nouveautes`);
  const told = TOLD[LANG].every((words) => list.some((note) => words.test(note)));
  return problem(!told, `une des notes manque : ${list.join(" / ").slice(0, 300)}`);
}

const problem = (bad, text) => (bad ? [text] : []);

async function look(page, size, name) {
  await sleep(4500);
  const seen = await page.evaluate(SEEN);
  await sleep(300);
  await shoot(page, OUT, size, `${LANG}-quetes-${name}`);
  await page.evaluate(LAST);
  await sleep(300);
  await shoot(page, OUT, size, `${LANG}-quetes-${name}-bas`);
  if (await page.evaluate(EMOJI)) {
    await sleep(300);
    await shoot(page, OUT, size, `${LANG}-quetes-${name}-emoji`);
  }
  await page.evaluate(SEEN);
  await sleep(300);
  const found = [
    ...problem(seen.named.length < 6, `${String(seen.named.length)} quêtes lues`),
    ...problem(
      seen.named.some((text) => /[{}]/.test(text)),
      `texte à trou : ${seen.named.join(" / ")}`,
    ),
    ...problem(seen.cut > 0 || seen.sideways, "un texte déborde"),
  ];
  if (name === "organite" && !seen.named.some((text) => FREE[LANG].test(text)))
    found.push("la quête d'un organite au choix manque");
  if (name === "autres") return [...found, ...(await news(page, size))];
  if (name !== "allie") return found;
  if (seen.see === null) return [...found, "pas de bouton vers l'allié"];
  found.push(...problem(seen.see.height < 43.5, "le bouton fait moins de 44 px"));
  found.push(...problem(seen.see.right > seen.wide, "le bouton sort de l'écran"));
  await page.tap(byId("quest-ally"));
  await sleep(2000);
  const on = await page.evaluate(SHOWN);
  await shoot(page, OUT, size, `${LANG}-quetes-${name}-carte`);
  return [...found, ...problem(!on, "le bouton ne montre pas l'allié")];
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let bad = 0;
  for (const size of SIZES) {
    const browser = await open(PORT);
    try {
      for (const [name, items] of Object.entries(PAGES)) {
        const page = await browser.page({ ...size, mobile: size.width < 600 });
        const run = async () => {
          await openTrial(page, {
            base: BASE,
            tier: TIER,
            change: change(items),
            local: LOCAL,
          });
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
