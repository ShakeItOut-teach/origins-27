const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");
const {
  TIER,
  byId,
  closeSheet,
  layout,
  openArmy,
  openMap,
  reveal,
  shooter,
  textOf,
  touch,
} = require("./gestes.cjs");
const { STATES } = require("./marches-etats.cjs");
const { tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const PORT = Number(process.argv[4] ?? 9471);

const SIZES = [
  [375, 812],
  [1280, 800],
];

const targetOf = (kind) => `${byId(`cut-target-${kind}`)}:not([data-side="ally"])`;

async function leave(page, kind, send) {
  await touch(page, targetOf(kind));
  await touch(page, byId("forecast-just"));
  const sent = await touch(page, `${byId(send)}:not([disabled])`);
  await touch(page, byId("cut-you"));
  await sleep(900);
  return sent;
}

const PROTEINS = [
  ...readFileSync(join(__dirname, "../../packages/data/src/balance.ts"), "utf8").matchAll(
    /{ power: \d+, proteins: (\d+)/g,
  ),
].map((level) => level[1]);

async function run(page, width, say) {
  const shoot = shooter(page, OUT, width);
  await openArmy(page, BASE);
  for (const problem of await tierProblems(page, TIER)) say(problem);
  await openMap(page);
  if (await page.evaluate(`document.querySelector('${byId("cut-marches")}') !== null`)) {
    say("le bouton des marches est là sans aucune sortie");
  }
  await shoot("1-aucune-sortie");

  if (!(await leave(page, "place", "place-send"))) say("la récolte n'est pas partie");
  await shoot("2-une-sortie");
  if (!(await leave(page, "prey", "prey-send"))) say("la chasse n'est pas partie");

  await touch(page, targetOf("prey"), 1);
  if ((await page.evaluate(textOf("leader-away"))) === null) say("le héros parti n'est pas dit");
  await reveal(page, "leader-away");
  await shoot("6-heros-deja-dehors");
  await closeSheet(page);

  if (!(await leave(page, "rival", "rival-raid"))) say("l'attaque n'est pas partie");
  await sleep(1500);
  await shoot("3a-trois-sorties-carte");
  const map = await page.evaluate(layout);
  if (map.trips !== 3) say(`${String(map.trips)} trajets dessinés au lieu de 3`);
  if (map.small.length > 0) say(`boutons trop petits : ${map.small.join(", ")}`);
  if (map.sideways) say("la carte déborde en largeur");

  await touch(page, byId("cut-marches"));
  await shoot("3b-trois-sorties-fiche");
  const sheet = await page.evaluate(layout);
  if (sheet.small.length > 0) say(`boutons trop petits : ${sheet.small.join(", ")}`);
  const rows = await page.evaluate(`document.querySelectorAll('${byId("march-row")}').length`);
  if (rows !== 3) say(`${String(rows)} lignes au lieu de 3`);
  await closeSheet(page);

  await page.evaluate(`document.querySelector('${byId("map-home")}')
    ?.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))`);
  await sleep(500);
  await touch(page, byId("cut-menu-table"));
  await shoot("3c-trois-sorties-tableau");
  const table = await page.evaluate(`(() => {
    const seen = [...document.querySelectorAll(".cut-table-head button")]
      .map((button) => button.getBoundingClientRect());
    return seen.some((one, index) => seen.slice(index + 1).some((other) =>
      one.left < other.right && other.left < one.right &&
      one.top < other.bottom && other.top < one.bottom));
  })()`);
  if (table) say("deux boutons du tableau se recouvrent");
  await touch(page, byId("cut-table-back"));

  for (const [kind, status, index, file] of [
    ["deposit", "deposit-status", 0, "4a-refus-places-pleines-lieu"],
    ["prey", "prey-status", 1, "4b-refus-places-pleines-proie"],
    ["predator", "prey-status", 0, "4c-refus-places-pleines-predateur"],
  ]) {
    await touch(page, targetOf(kind), index);
    const text = await page.evaluate(textOf(status));
    if (text === null || !text.includes("marches sont déjà en cours")) {
      say(`${kind} : refus attendu, lu « ${String(text)} »`);
    }
    if (kind === "predator") {
      const sheet = await page.evaluate(textOf("prey-sheet"));
      const gain = PROTEINS[Number(/niveau (\d)/.exec(sheet ?? "")?.[1]) - 1];
      if (gain === undefined || !sheet.includes(`+${gain}`))
        say(`le prédateur ne promet pas ${gain}`);
    }
    await reveal(page, status);
    await shoot(file);
    await closeSheet(page);
  }

  await touch(page, byId("cut-marches"));
  await touch(page, `${byId("march-row")} button.cut-row`, 2);
  await shoot("5-cible-deja-visee");
  await closeSheet(page);

  await touch(page, byId("tab-cell"));
  await touch(page, byId("slot-symbiosome"));
  await sleep(1500);
  await shoot("8-heros-en-route");
}

async function main() {
  const browser = await open(PORT);
  const failures = [];
  try {
    for (const [width, height] of SIZES) {
      const say = (problem) => failures.push(`${String(width)} : ${problem}`);
      for (const state of [run, ...STATES]) {
        const page = await browser.page({ width, height, mobile: width < 800 });
        await state(page, width, say, { base: BASE, out: OUT });
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  for (const failure of failures) console.error(`✗ ${failure}`);
  if (failures.length > 0) process.exitCode = 1;
  else console.log("✓ les marches se voient, se refusent et se rappellent aux deux tailles");
}

void main();
