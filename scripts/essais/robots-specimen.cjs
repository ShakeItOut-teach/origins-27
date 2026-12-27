const fs = require("node:fs");
const path = require("node:path");
const { sleep } = require("../video/navigateur.cjs");
const { PAGE, makeStates, stub } = require("./amis-serveur.cjs");
const { alone, byId, openTool, shoot, touch, writeCoords } = require("./gestes.cjs");
const { NO_TUTORIAL, load } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const ONLY = process.argv[4] ?? "";
const MODE = process.argv[5] ?? "apres";
const PORT = 9475;
const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
];
const PHONES = [
  ...SIZES.slice(0, 2),
  { width: 390, height: 844 },
  { width: 412, height: 900 },
  ...SIZES.slice(2),
];
const ROBOT = /Sp[ée]cimen\s\d+/u;
const TOLD = { fr: "Cellule du jeu, pas un joueur", en: "A cell of the game, not a player" };

const HOUR = 3_600_000;
const ARMY = {
  troops: { hunter: 60, armored: 60, swift: 60 },
  organelles: { nursery: 6, receptor: 5 },
  mine: ({ now }) => ({ spies: 2, spiesAt: now }),
};
const LONE = {
  ...ARMY,
  mine: (state) => ({
    ...ARMY.mine(state),
    ...{ alliance: null, tier: 8, seasonStart: state.now - 6 * 24 * HOUR },
  }),
};
const WATCHED = {
  mine: ({ now }) => ({
    placeReadyAt: { "o:435": now + 1.75 * HOUR },
    spiedUntil: { "o:469": now + 12 * HOUR },
  }),
};
const onMap = (id, fr, en) => ({
  ...{ open: ["tab-map", "cut-you"], goes: { fr, en }, spot: id, change: ARMY, robot: true },
});

const SCENES = {
  carte: { open: ["tab-map", "cut-you"], goes: { fr: "68 O 94 S", en: "68 W 94 S" }, map: true },
  "fiche-robot-carte": onMap("o:435", "69 O 96 S", "69 W 96 S"),
  "fiche-allie-carte": { ...onMap("o:228", "0 114 S", "0 114 S"), ally: true },
  "fiche-robot-sans-alliance": {
    ...onMap("o:435", "69 O 96 S", "69 W 96 S"),
    ...{ change: LONE, sizes: PHONES, lone: true },
  },
  "fiche-robot-liste": { open: ["tab-stories", "rubric-rivals"], rival: false, robot: true },
  "fiche-joueur-liste": { open: ["tab-stories", "rubric-rivals"], rival: true, robot: false },
  classement: { open: ["tab-season"], says: ROBOT, show: "ranking-open" },
  "fiche-robot": { open: ["tab-season"], row: "robot", says: ROBOT, robot: true },
  "fiche-joueur": { open: ["tab-season"], row: "human", robot: false },
  concours: { open: ["tab-season", "rubric-contest"], says: ROBOT, show: "contest-list" },
  gazette: { open: ["tab-season", "rubric-gazette"], says: ROBOT },
  rivaux: { open: ["tab-stories", "rubric-rivals"], says: ROBOT },
  "rivaux-gros-chiffres": {
    ...{ open: ["tab-stories", "rubric-rivals"], says: ROBOT },
    ...{ write: [".rival-guard strong", "13\u202F542–22\u202F065"] },
  },
  "rivaux-sur-gardes": {
    ...{ open: ["tab-stories", "rubric-rivals"], change: WATCHED, says: ROBOT },
    ...{ write: [".rival-guard strong", "13\u202F542–22\u202F065"] },
  },
  alliance: { open: ["tab-alliance", "rubric-help"], show: "alliance-bench" },
  rapports: { open: ["tab-stories"], says: ROBOT },
  "rapport-robot": { open: ["tab-stories"], report: 1, says: ROBOT },
  "rapport-joueur": { open: ["tab-stories"], report: 0 },
};

const side = (total, lossPercent) => ({
  troops: [{ troop: "hunter", count: 40, each: 9, strong: false, lost: 6 }],
  lines: [],
  total,
  lossPercent,
});

function fought(visit) {
  const { state } = visit;
  const cards = state.crowd.cards.map((card, index) => ({
    ...card,
    name: ["Mirtal", "Corail", "Nova", "Velum", "Otzi"][index],
    species: "Lycocaris pelagica",
    zone: 0,
    x: undefined,
    y: undefined,
    banner: state.alliance?.banner ?? "aby",
    scores: Object.fromEntries(
      Object.entries(card.scores).map(([id, score]) => [id, index === 0 ? score : 40 - index]),
    ),
    given: 120 - index,
    seenAt: state.now,
  }));
  const [first] = cards;
  const gains = { sugar: 820, bricks: 410, proteins: 95, lost: 6, troops: 40 };
  const fight = (who, at, loss) => ({
    ...{ at, kind: "raid", won: true, who, ...gains },
    battle: {
      ...{ mine: "attacker", attackerWon: true, kind: null },
      ...{ attacker: side(360, 15), defender: side(240, loss) },
    },
  });
  const now = state.now;
  const reports = [
    fight(`o:${String(first.slot)}`, now - 7e6, 40),
    fight("o:213", now - 3e6, null),
  ];
  return { ...visit, state: { ...state, reports, crowd: { ...state.crowd, cards } } };
}

const clipped = `[...document.querySelectorAll(".map-spot .map-label")].flatMap((one) => {
  const box = one.getBoundingClientRect();
  const seen = box.width > 0 && box.right > 0 && box.left < innerWidth;
  const name = one.childNodes[0]?.textContent ?? "";
  const cut = one.scrollWidth > one.clientWidth + 1 || one.scrollHeight > one.clientHeight + 1;
  return seen && cut ? [name + " coupé"] : [];
})`;
const spilled = `[...document.querySelectorAll(".rank-name, .rival-name-text, h2, [data-testid$=robot]")]
  .filter((one) => one.clientWidth > 1 && one.scrollWidth > one.clientWidth + 1)
  .map((one) => one.textContent + " coupé")`;
const broken = `(() => {
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const found = [];
  while (walk.nextNode()) {
    const node = walk.currentNode;
    const match = /Sp[ée]cimen\\u00A0\\d+/u.exec(node.textContent);
    if (match === null) continue;
    const range = document.createRange();
    range.setStart(node, match.index);
    range.setEnd(node, match.index + match[0].length);
    const tops = new Set([...range.getClientRects()].map((box) => Math.round(box.top)));
    if (tops.size > 1) found.push(match[0] + " sur deux lignes");
  }
  return found;
})()`;
const words = `[...document.querySelectorAll(".rival-state")].flatMap((one) => {
  const range = document.createRange();
  range.selectNodeContents(one);
  const tops = new Set([...range.getClientRects()].map((box) => Math.round(box.top)));
  return tops.size > 1 ? [one.textContent + " sur " + tops.size + " lignes"] : [];
})`;
const leads = `(() => {
  const told = document.querySelector('${byId("rival-robot")}');
  if (told === null) return [];
  const { bottom } = told.getBoundingClientRect();
  const others = [...told.parentElement.children].filter((one) => one !== told);
  return others.every((one) => one.getBoundingClientRect().top >= bottom - 0.5)
    ? []
    : ["la phrase du robot n'est pas en tête, seule sur sa ligne"];
})()`;
const under = `(() => {
  const corner = document.querySelector(".send-corner")?.getBoundingClientRect();
  if (corner === undefined) return [];
  return [...document.querySelectorAll(".send-facts > *")].flatMap((one) => {
    const range = document.createRange();
    range.selectNodeContents(one);
    return [...range.getClientRects()].some(
      (box) => box.right > corner.left && box.top < corner.bottom - 0.5,
    )
      ? [one.textContent + " sous les boutons"]
      : [];
  });
})()`;
const widths = `(() => {
  const all = [...document.querySelectorAll(".map-ocean .map-label")]
    .filter((one) => /Sp[ée]cimen/u.test(one.textContent));
  return [all.length, Math.max(0, ...all.map((one) => one.getBoundingClientRect().width))];
})()`;

async function openRow(page, wanted) {
  const at = await page.evaluate(`[...document.querySelectorAll('${byId("ranking-open")}')]
    .findIndex((row) => /Mirtal|Corail|Nova|Velum|Otzi/u.test(row.textContent) === ${String(wanted === "human")})`);
  await touch(page, byId("ranking-open"), at);
}

async function openRival(page, human) {
  await page.evaluate(`[...document.querySelectorAll("button.rival")]
    .find((row) => /Mirtal|Corail|Nova|Velum|Otzi/u.test(row.textContent) === ${String(human)})?.click()`);
  await sleep(700);
}

function changed(visit, { troops = {}, organelles = {}, mine = () => ({}) }) {
  const { state } = visit;
  const own = {
    troops: { ...state.troops, ...troops },
    organelles: { ...state.organelles, ...organelles },
  };
  return { ...visit, state: { ...state, ...own, ...mine(state) } };
}

async function play(page, scene, visit, lang) {
  await page.call("Network.enable");
  await page.call("Network.setBlockedURLs", { urls: ["*supabase.co*", "*origins27.com*"] });
  const local = { ...NO_TUTORIAL };
  await page.before(
    stub({
      lang,
      visit: changed(visit, scene.change ?? {}),
      page: PAGE,
      word: null,
      local,
      told: {},
    }),
  );
  await load(page, `${BASE}/`);
  await sleep(2500);
  for (const id of scene.open) await touch(page, byId(id));

  if (scene.write !== undefined)
    await page.evaluate(`document.querySelectorAll("${scene.write[0]}")
      .forEach((one) => { one.textContent = "${scene.write[1]}"; })`);
  if (scene.show !== undefined)
    await page.evaluate(`document.querySelector('${byId(scene.show)}')
      ?.scrollIntoView({ block: "${scene.show === "ranking-open" ? "center" : "start"}" })`);
  if (scene.row !== undefined) await openRow(page, scene.row);
  if (scene.goes !== undefined) {
    await openTool(page, "coords-go-open");
    await writeCoords(page, scene.goes[lang]);
    await touch(page, byId("coords-go-show"));
    await sleep(1500);
  }
  if (scene.spot !== undefined) {
    await touch(page, byId("zoom-in"));
    await sleep(900);
    await touch(page, `${byId("cut-target-rival")}[data-id="${scene.spot}"]`);
  }
  if (scene.rival !== undefined) await openRival(page, scene.rival);
  if (scene.report !== undefined) await touch(page, `${byId("journal-row")} button`, scene.report);
}

async function check(page, scene, lang) {
  const text = await page.evaluate("document.body.innerText");
  const found = await page.evaluate(
    `[...${clipped}, ...${spilled}, ...${broken}, ...${words}, ...${leads}, ...${under}]`,
  );
  if (await page.evaluate("document.documentElement.scrollWidth > innerWidth"))
    found.push("la page déborde");
  if (MODE === "avant") return found;
  if (/^(humain|human)$/imu.test(text)) found.push("un rectangle « humain »");
  if (scene.says !== undefined && !scene.says.test(text)) found.push("aucun Spécimen");
  if (scene.robot !== undefined && text.includes(TOLD[lang]) !== scene.robot)
    found.push(`« ${TOLD[lang]} » : ${String(!scene.robot)}`);
  if (
    scene.ally === true &&
    !(await page.evaluate(`document.querySelector('${byId("rival-ally")}') !== null`))
  )
    found.push("la fiche ne dit pas « Allié »");
  if (
    scene.lone === true &&
    (await page.evaluate("document.querySelector('.send-who .banner-tag') !== null"))
  )
    found.push("le joueur a une alliance");
  if (scene.map === true) {
    const [count, wide] = await page.evaluate(widths);
    console.log(`  ${String(count)} étiquettes de robot, la plus large ${wide.toFixed(1)} px`);
    if (count === 0) found.push("aucun Spécimen sur la carte");
  }
  return found;
}

async function main() {
  const server = await makeStates();
  const visit = fought(server.build(9));
  await server.close();
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  const names = Object.keys(SCENES).filter((name) => new RegExp(ONLY).test(name));
  let wrong = 0;
  await alone(PORT, async (browser) => {
    for (const lang of ["fr", "en"])
      for (const name of names)
        for (const size of SCENES[name].sizes ?? SIZES) {
          const mobile = size.width < 600;
          const page = await browser.page({ ...size, scale: mobile ? 2 : 1, mobile });
          await play(page, SCENES[name], visit, lang);
          const found = await check(page, SCENES[name], lang);
          const out = OUT === null ? null : path.resolve(OUT);
          await shoot(page, out, size, `${MODE}-${lang}-${name}`);
          if (found.length > 0)
            console.log(`${lang} ${name} ${String(size.width)} : ${found.join(" ; ")}`);
          wrong += found.length;
          await page.close();
        }
  });
  console.log(`${String(names.length)} écrans, ${String(wrong)} écart(s)`);
  process.exit(wrong === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
