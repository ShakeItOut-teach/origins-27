const fs = require("node:fs");
const { sleep } = require("../video/navigateur.cjs");
const { PAGE, makeStates, stub } = require("./amis-serveur.cjs");
const { SIZES, SLOW, alone, byId, count, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, closeWindows, load, openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const LANGS = process.argv[4]?.split(",") ?? ["fr", "en"];
const SERVED = process.argv[5] ?? null;
const PORT = 9627;
const TIER = 4;
const FULL = 10;
const SAVE = "o27.partie-essai.v1";
const SCENE = "essai-scene";
const PLACE = byId("cut-target-place");
const SAID = {
  fr: /60 minutes jouées par saison, pas forcément d’affilée, dans vos 24 premières heures\. Ensuite/,
  en: /60 minutes of play each season, paused while away, in your first 24 hours\. Then/,
};
const NOTE = {
  fr: /ne compte plus que le temps où vous jouez/,
  en: /now only counts the time you play/,
};
const KNOW = {
  fr: "Une récolte coûte de l’énergie, qui revient toute seule.",
  en: "A harvest costs energy, which comes back by itself.",
};
const GUARD = {
  fr: [
    "énergie remplie dès qu’elle est vide",
    "retours avec du temps restant",
    "jouée en entier",
    "perdue, délai passé",
  ],
  en: [
    "energy refilled as soon as it is empty",
    "returns with time left",
    "played in full",
    "lost, deadline passed",
  ],
};
const COUNTED = [
  { geste: "hourRefill", nombre: 214 },
  { geste: "hourBack", nombre: 58 },
  { geste: "hourUsed", nombre: 31 },
  { geste: "hourLost", nombre: 12 },
];
const PREY = { id: "h:-5:1", energy: { fr: "0,5", en: "0.5" } };
const side = (total) => ({ troops: [], lines: [], total, lossPercent: 0 });
const HUNT = {
  ...{
    kind: "hunt",
    won: true,
    who: PREY.id,
    sugar: 0,
    bricks: 0,
    proteins: 5_000_000,
    lost: 0,
    troops: 0,
  },
  battle: {
    ...{ mine: "attacker", attackerWon: true, kind: null },
    attacker: {
      ...side(400),
      troops: [{ troop: "hunter", count: 40, each: 10, strong: false, lost: 0 }],
    },
    defender: { ...side(25), lossPercent: null },
  },
};

const CHANGE = `${SLOW}
  localStorage.setItem("o27.essai.horloge", JSON.stringify({ real: start, game: start, speed: 60 }));
  const scene = JSON.parse(sessionStorage.getItem("${SCENE}") ?? "{}");
  state.now = Date.now();
  state.energy = 2 * (scene.energy ?? 3);
  state.energyAt = state.now + (scene.windowMs ?? 120_000);
  state.firstHour = scene.windowMs < 0 ? null : { leftMs: scene.leftMs ?? 3_000_000, endsBy: state.now + 80_000_000 };
  state.sorties = [];
  state.placeReadyAt = {};
  state.autoHarvest = false;
  if (scene.hunt !== undefined) {
    Object.assign(state, { tier: 6, worldSeed: 27, slot: 4 });
    Object.assign(state.troops, { hunter: 60 });
    Object.assign(state.organelles, { nursery: 6 });
    state.reports = [{ ...scene.hunt, at: state.now - 60_000 }];
  }`;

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

const ALL_DONE = JSON.parse(NO_TUTORIAL["o27.tutos.v1"]).done;

async function play(page, scene, tutorial = null) {
  const done = ALL_DONE.filter((id) => id !== tutorial);
  await page.evaluate(`(() => {
    sessionStorage.setItem("${SCENE}", ${JSON.stringify(JSON.stringify(scene))});
    localStorage.setItem("o27.tutos.v1", ${JSON.stringify(JSON.stringify({ done, skipped: [] }))});
  })()`);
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

const FILLED = `new Promise((done) => {
  const value = '${byId("counter-energy")} .counter-value';
  const look = () =>
    Number.parseInt(document.querySelector(value).textContent, 10) === ${String(FULL)}
      ? setTimeout(() => done(true), 60)
      : setTimeout(look, 30);
  look();
})`;

async function end(page, { photo, size }) {
  await play(page, { energy: 4, windowMs: 6000, leftMs: 0 });
  const before = await page.evaluate(GAUGE);
  await photo("5-juste-avant-la-fin");
  await page.evaluate(FILLED);
  const full = await page.evaluate(GAUGE);
  await photo("6-fin-de-l-heure");
  await play(page, { energy: 6, windowMs: -5000 });
  const later = await page.evaluate(GAUGE);
  await photo("7-ensuite");
  return [
    ...problem(before.value !== 4, `fin : ${String(before.value)} avant`),
    ...problem(full.value !== FULL, `fin : ${String(full.value)} après`),
    ...problem(full.grains === 0, "fin : aucun grain ne vole vers la jauge"),
    ...problem(later.value !== 6, `ensuite : ${String(later.value)}`),
    ...problem(size.width >= 600 && later.next === null, "ensuite : l'attente ne revient pas"),
  ];
}

const KEPT = 3_300_000;
const TWO_HOURS_LATER = `(() => {
  const clock = Date.now;
  Date.now = () => clock() + 120_000;
})()`;

async function pause(page, { photo }) {
  await play(page, { energy: 5, leftMs: KEPT });
  await page.evaluate(TWO_HOURS_LATER);
  await sleep(1200);
  await closeWindows(page);
  const gauge = await page.evaluate(GAUGE);
  const paused = await page.evaluate(saved);
  await photo("13-pause");
  await page.evaluate(`document.dispatchEvent(new Event("visibilitychange"))`);
  await sleep(1200);
  await photo("14-retour");
  const back = await page.evaluate(saved);
  const left = (back.firstHour?.leftMs ?? 0) + back.energyAt - back.now;
  return [
    ...problem(paused.energyAt > paused.now, "pause : la fenêtre court encore"),
    ...problem((paused.firstHour?.leftMs ?? 0) === 0, "pause : il ne reste plus d'heure"),
    ...problem(gauge.value !== FULL, `pause : ${String(gauge.value)} d'énergie`),
    ...problem(back.energyAt <= back.now, "retour : la fenêtre ne se rouvre pas"),
    ...problem(left > KEPT || left < KEPT - 60_000, `retour : ${String(left)} ms restantes`),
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
  await photo("8-aide");
  const text = await page.evaluate(
    `document.querySelector('${byId("faq-answer-Energy")}')?.textContent ?? ""`,
  );
  return [
    ...problem(!SAID[lang].test(text.replaceAll("\u00A0", " ")), `aide : « ${text} »`),
    ...problem((await page.evaluate(count(byId("help-sheet")))) !== 1, "l'aide n'est pas ouverte"),
  ];
}

const textOf = (page, id) =>
  page.evaluate(
    `document.querySelector('${byId(id)}')?.textContent.replaceAll("\u00A0", " ") ?? ""`,
  );

async function news(page, { photo, lang }) {
  await play(page, {});
  for (const id of ["account-open", "account-tab-settings", "menu-updates"])
    await touch(page, byId(id));
  await sleep(500);
  await photo("9-nouveautes");
  const text = await textOf(page, "updates");
  return problem(!NOTE[lang].test(text), `nouveautés : « ${text.slice(0, 300)} »`);
}

async function tutorial(page, { photo, lang }) {
  await play(page, {}, "Expedition");
  await touch(page, byId("help-open"));
  await sleep(800);
  await touch(page, byId("help-go-Expedition"));
  await sleep(1200);
  await touch(page, byId("tab-map"));
  await sleep(1500);
  if (!(await touch(page, PLACE))) return ["tuto : aucun lieu à récolter"];
  await sleep(900);
  await touch(page, byId("place-send"));
  await sleep(1500);
  await photo("10-tuto-a-savoir");
  const text = await textOf(page, "tuto-know");
  return problem(!text.includes(KNOW[lang]), `tuto : « ${text} »`);
}

async function again(page, { photo, lang }) {
  await play(page, { hunt: HUNT });
  await touch(page, byId("tab-stories"));
  await touch(page, byId("journal-battle"));
  await page.evaluate(`document.querySelector('${byId("journal-again")}')
    ?.scrollIntoView({ block: "center" })`);
  await sleep(900);
  await photo("11-refaire");
  const cost = await textOf(page, "journal-again-energy");
  const gauge = await page.evaluate(GAUGE);
  return [
    ...problem(cost !== PREY.energy[lang], `refaire : prix « ${cost} »`),
    ...problem(gauge.value !== 3, `refaire : ${String(gauge.value)} d'énergie`),
  ];
}

const STATS = `(() => {
  const asked = window.fetch.bind(window);
  window.fetch = (input, init) =>
    /jeu\\/stats$/.test(String(input?.url ?? input))
      ? Promise.resolve(new Response(JSON.stringify({ stats: { gestes: ${JSON.stringify(COUNTED)} } })))
      : asked(input, init);
})();`;

async function guard(page, { photo, lang, visit }) {
  await page.call("Network.enable");
  await page.call("Network.setBlockedURLs", { urls: ["*supabase.co*", "*origins27.com*"] });
  await page.before(stub({ lang, visit, page: PAGE, word: null, local: NO_TUTORIAL }));
  await page.before(STATS);
  await load(page, `${SERVED}/`);
  await sleep(2500);
  for (const id of ["account-open", "account-tab-settings", "menu-stats"])
    await touch(page, byId(id));
  await page.evaluate(`document.querySelector('${byId("stats-gestures")}')
    ?.scrollIntoView({ block: "center" })`);
  await sleep(500);
  await photo("12-gardien");
  const text = await textOf(page, "stats-gestures");
  return GUARD[lang].flatMap((said) =>
    problem(!text.includes(said), `gardien : pas de « ${said} »`),
  );
}

const SCENES = {
  remplir: refill,
  fin: end,
  pause,
  aide: help,
  nouveautes: news,
  tuto: tutorial,
  refaire: again,
};

if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
alone(PORT, async (browser) => {
  let bad = 0;
  const states = SERVED === null ? null : await makeStates();
  const visit = states?.build(9);
  await states?.close();
  const report = (problems, name) => {
    bad += problems.length;
    console.log(`${problems.length === 0 ? "bon  " : "PANNE"} ${name}`);
    for (const text of problems) console.log(`      ${text}`);
  };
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
        report(problems, `${lang} ${String(size.width)} ${name}`);
      }
      await page.close();
      if (SERVED === null) continue;
      const guarded = await browser.page({ ...size, mobile: size.width < 1100 });
      const taken = (shot) => shoot(guarded, OUT, size, `${lang}-${shot}`);
      const problems = await guard(guarded, { photo: taken, lang, visit }).catch((error) => [
        String(error),
      ]);
      report(problems, `${lang} ${String(size.width)} gardien`);
      await guarded.close();
    }
  if (SERVED === null)
    console.log("gardien : pas joué, il faut l'adresse d'un serveur VITE_SERVER=on");
  console.log(bad === 0 ? "tout est bon" : `${String(bad)} problèmes`);
  process.exitCode = bad === 0 ? 0 : 1;
});
