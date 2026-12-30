const fs = require("node:fs");
const { sleep } = require("../video/navigateur.cjs");
const {
  FROZEN,
  SIZES,
  alone,
  byId,
  closeSheet,
  count,
  openMap,
  shoot,
  touch,
} = require("./gestes.cjs");
const { NO_TUTORIAL, closeWindows, load, openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const LANGS = process.argv[4]?.split(",") ?? ["fr", "en"];
const ONLY = process.argv[5] === undefined ? null : Number(process.argv[5]);
const PART = process.argv[6] ?? "";
const PORT = 9660 + (ONLY ?? 0);
const TIER = 12;
const SCENE = "essai-scene";
const SAVE = "o27.partie-essai.v1";

const CHANGE = `${FROZEN}
  const scene = JSON.parse(sessionStorage.getItem("${SCENE}") ?? "{}");
  state.now = Date.now();
  Object.assign(state, {
    worldSeed: 27, slot: 4, alliance: null, zone: 2, sorties: [], move: null, training: null,
    firstHour: null, firstRaidDone: true, energy: scene.parts ?? 14, energyAt: state.now,
    seasonStart: state.now - 16 * 86_400_000, nextRaidAt: state.now + 864_000_000,
  });
  Object.assign(state.resources, { sugar: 324_600e6, bricks: 318_900e6, proteins: 98_940e6 });
  Object.assign(state.organelles, { nursery: 6, symbiosome: 1, receptor: 5, vacuole: 20 });
  if (scene.full > 0) {
    Object.assign(state.resources, { sugar: 45_120e6, bricks: 4_821e6, proteins: 4_821e6 });
    if (scene.full > 1) state.resources.bricks = 45_230e6;
    state.organelles.vacuole = 10;
  }
  Object.assign(state.troops, { hunter: 36, swift: 12, guardian: 5, scout: 6, toxic: 9 });
  state.heroes.arrival = Math.max(0, state.heroes.arrival - 1);`;

const WORDS = {
  fr: { comma: ",", energy: "Énergie", missing: "Pas assez d’énergie" },
  en: { comma: ".", energy: "Energy", missing: "Not enough energy" },
};
const problem = (bad, text) => (bad ? [text] : []);
const target = (kind) => `${byId(`cut-target-${kind}`)}:not([data-side="ally"])`;

const GAUGE = `(() => {
  const gauge = document.querySelector('${byId("counter-energy")}');
  const next = document.querySelector('${byId("energy-next")}');
  const box = gauge.getBoundingClientRect();
  const others = [...document.querySelectorAll(".counters > .counter")].filter((one) => one !== gauge);
  const crosses = others.some((one) => {
    const other = one.getBoundingClientRect();
    return other.left < box.right - 0.5 && other.right > box.left + 0.5 &&
      other.top < box.bottom - 0.5 && other.bottom > box.top + 0.5;
  });
  return {
    value: gauge.querySelector(".counter-value").textContent.trim(),
    header: document.querySelector(".counters").offsetHeight,
    full: document.querySelectorAll(".counters .counter-full").length,
    next: next?.textContent.replaceAll("\\u00A0", " ") ?? null,
    lines: gauge.querySelector(".counter-value").getClientRects().length,
    out: box.left < 0 || box.right > innerWidth || crosses,
    sideways: document.documentElement.scrollWidth > innerWidth,
  };
})()`;

const SHEET = `(() => {
  const icon = document.querySelector('.send-facts [data-icon="energy"]');
  const fact = icon?.closest(".send-fact");
  const sheet = document.querySelector(".send-sheet");
  return {
    price: fact?.textContent ?? null,
    voice: fact?.outerHTML.match(/aria-label="([^"]*)"/)?.[1].replaceAll("\\u00A0", " ") ?? null,
    why: sheet?.querySelector(".send-why")?.textContent.replaceAll("\\u00A0", " ") ?? null,
    out: sheet === null || sheet.scrollWidth > sheet.clientWidth + 1,
  };
})()`;

async function play(page, parts, full = 0) {
  await page.evaluate(`(() => {
    sessionStorage.setItem("${SCENE}", ${JSON.stringify(JSON.stringify({ parts, full }))});
  })()`);
  await load(page, `${BASE}/`);
  await sleep(2500);
  await closeWindows(page);
  await openMap(page);
}

async function counter(page, { parts, full = 0, shown, lang, name, photo }) {
  await play(page, parts, full);
  const seen = await page.evaluate(GAUGE);
  await photo(name);
  const half = `+0${WORDS[lang].comma}5 · 10 min`;
  return [
    ...problem(seen.value !== `${shown}/10`, `compteur : « ${seen.value} »`),
    ...problem(parts < 20 && seen.next !== half, `la suite : « ${String(seen.next)} »`),
    ...problem(seen.full !== full, `réserves pleines : ${String(seen.full)}`),
    ...problem(seen.lines > 1, "le compteur passe à la ligne"),
    ...problem(seen.out, "le compteur sort de l'écran ou touche son voisin"),
    ...problem(seen.sideways, "la page défile de côté"),
  ];
}

async function steady(page, { full, lang, name, photo }) {
  const heights = [];
  const found = [];
  for (const [parts, shown] of [
    [14, "7"],
    [13, `6${WORDS[lang].comma}5`],
  ]) {
    const shot = `${name}-${parts === 14 ? "entier" : "demie"}`;
    found.push(...(await counter(page, { parts, full, shown, lang, name: shot, photo })));
    heights.push((await page.evaluate(GAUGE)).header);
  }
  const [whole, half] = heights;
  return [
    ...found,
    ...problem(whole !== half, `l'en-tête change de hauteur : ${String(whole)}, ${String(half)}`),
  ];
}

async function sending(page, { kind, parts, price, short, lang, name, photo }) {
  await play(page, parts);
  for (let step = 0; step < 6 && (await page.evaluate(count(target(kind)))) === 0; step++)
    await touch(page, byId("zoom-out"));
  if (!(await touch(page, target(kind)))) return ["la fiche ne s'ouvre pas d'ici"];
  await sleep(900);
  const seen = await page.evaluate(SHEET);
  await photo(name);
  const { energy, missing } = WORDS[lang];
  const said = seen.voice?.startsWith(energy) === true && seen.voice.endsWith(price);
  return [
    ...problem(!short && seen.price !== price, `prix : « ${String(seen.price)} »`),
    ...problem(!short && !said, `voix : « ${String(seen.voice)} »`),
    ...problem(short && seen.why?.includes(missing) !== true, `refus : « ${String(seen.why)} »`),
    ...problem(!short && seen.why !== null, `refusé : « ${String(seen.why)} »`),
    ...problem(seen.out, "la fiche déborde"),
  ];
}

async function leaves(page, { lang, photo }) {
  await play(page, 13);
  await touch(page, target("prey"));
  await touch(page, byId("prey-send"));
  await sleep(900);
  const seen = await page.evaluate(GAUGE);
  await photo("9-chasse-partie");
  const [hunt] = await page.evaluate(`JSON.parse(localStorage.getItem("${SAVE}")).sorties`);
  return [
    ...problem(seen.value !== "6/10", `après l'envoi : « ${seen.value} » (${lang})`),
    ...problem(hunt?.energy !== 1, `la sortie garde ${String(hunt?.energy)}`),
  ];
}

async function news(page, { lang, photo }) {
  await play(page, 14);
  await closeSheet(page);
  for (const id of ["account-open", "account-tab-settings", "menu-updates"])
    await touch(page, byId(id));
  await sleep(500);
  await photo("10-nouveautes");
  const text = await page.evaluate(
    `document.querySelector('${byId("updates")}')?.textContent ?? ""`,
  );
  return problem(!text.includes(`0${WORDS[lang].comma}5`), "nouveautés : le prix n'y est pas");
}

const scenes = (comma) => [
  { run: steady, name: "1-sans-reserve-pleine", full: 0 },
  { run: steady, name: "2-une-reserve-pleine", full: 1 },
  { run: steady, name: "2-deux-reserves-pleines", full: 2 },
  { run: counter, name: "3-compteur-au-dela", parts: 25, shown: `12${comma}5` },
  { run: sending, name: "4-chasse", kind: "prey", parts: 13, price: `0${comma}5` },
  { run: sending, name: "5-attaque", kind: "rival", parts: 13, price: "1" },
  { run: sending, name: "6-predateur", kind: "predator", parts: 13, price: "2" },
  { run: sending, name: "7-chasse-sans-energie", kind: "prey", parts: 0, short: true },
  { run: sending, name: "8-attaque-un-demi-point", kind: "rival", parts: 1, short: true },
  { run: leaves, name: "9-chasse-partie" },
  { run: news, name: "10-nouveautes" },
];

if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
alone(PORT, async (browser) => {
  let bad = 0;
  for (const size of SIZES.filter(({ width }) => width === (ONLY ?? width) && width !== 412))
    for (const lang of LANGS) {
      const page = await browser.page({ ...size, scale: 2, mobile: size.width < 1100 });
      const local = {
        ...NO_TUTORIAL,
        "o27.langue": lang,
        "o27.onglets.v2": JSON.stringify([
          ...["cell", "evolve", "map", "stories", "season", "alliance"],
        ]),
        "o27.carte.v1": JSON.stringify({ zone: 2, world: true }),
      };
      await openTrial(page, { base: BASE, tier: TIER, change: CHANGE, local });
      const photo = (shot) => shoot(page, OUT, size, `${lang}-${shot}`);
      for (const { run, ...scene } of scenes(WORDS[lang].comma).filter(({ name }) =>
        name.includes(PART),
      )) {
        const problems = await run(page, { short: false, ...scene, lang, photo })
          .then(async (found) => [...found, ...(await tierProblems(page, TIER))])
          .catch((error) => [String(error)]);
        bad += problems.length;
        console.log(
          `${problems.length === 0 ? "bon  " : "PANNE"} ${lang} ${String(size.width)} ${scene.name}`,
        );
        for (const text of problems) console.log(`      ${text}`);
      }
      await page.close();
    }
  console.log(bad === 0 ? "tout est bon" : `${String(bad)} problèmes`);
  process.exitCode = bad === 0 ? 0 : 1;
});
