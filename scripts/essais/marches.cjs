const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");
const { openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const PORT = Number(process.argv[4] ?? 9471);
const TIER = 12;

const SIZES = [
  [375, 812],
  [1280, 800],
];

const CHANGE = `const real = Date.now.bind(Date);
  const start = real();
  Date.now = () => start + Math.floor((real() - start) / 60);
  state.worldSeed = 27;
  state.slot = 4;
  state.alliance = null;
  state.zone = 0;
  state.energy = 10;
  state.troops = { ...state.troops, hunter: 60, armored: 60, swift: 60 };
  state.organelles = { ...state.organelles, nursery: 6, symbiosome: 1 };
  state.heroes.arrival = Math.max(0, state.heroes.arrival - 1);
  state.heroes.owned = { "heros-limule": { level: 3, stars: 1, absorbed: 0 } };
  state.heroes.offense = "heros-limule";`;

const byId = (id) => `[data-testid="${id}"]`;
const targetOf = (kind) => `${byId(`cut-target-${kind}`)}:not([data-side="ally"])`;
const textOf = (id) => `document.querySelector('${byId(id)}')?.textContent ?? null`;

async function shoot(page, name) {
  if (OUT !== null) fs.writeFileSync(path.join(OUT, `${name}.jpg`), await page.shot(88));
}

async function touch(page, selector, index = 0) {
  const found = await page.evaluate(`(() => {
    const element = document.querySelectorAll('${selector}')[${String(index)}];
    element?.scrollIntoView({ block: "center", inline: "center" });
    element?.click();
    return element !== undefined;
  })()`);
  await sleep(700);
  return found;
}

const closeSheet = (page) => touch(page, byId("glyph-close"));

async function leave(page, kind, send) {
  await touch(page, targetOf(kind));
  await touch(page, byId("forecast-just"));
  const sent = await touch(page, `${byId(send)}:not([disabled])`);
  await touch(page, byId("cut-you"));
  await sleep(900);
  return sent;
}

const layout = `(() => {
  const box = (element) => element.getBoundingClientRect();
  const small = [...document.querySelectorAll(".sheet button, .cut-corner button")]
    .filter((button) => box(button).height < 43.5 || box(button).width < 43.5)
    .map((button) => button.dataset.testid ?? button.className);
  return {
    small,
    sideways: document.documentElement.scrollWidth > innerWidth,
    trips: document.querySelectorAll('[data-testid="cut-trip"]').length,
  };
})()`;

async function run(page, width, say) {
  const name = (what) => `${what}-${String(width)}`;
  await openTrial(page, {
    base: BASE,
    tier: TIER,
    change: CHANGE,
    local: {
      "o27.onglets.v1": JSON.stringify(["heroes", "cell", "map", "stories", "more"]),
      "o27.coupe.v1": JSON.stringify({
        zone: 0,
        world: true,
        view: "cut",
        held: true,
        picked: true,
      }),
    },
  });
  for (const problem of await tierProblems(page, TIER)) say(problem);
  await touch(page, byId("tab-map"));
  await sleep(1800);
  await touch(page, byId("cut-you"));
  await sleep(900);
  if (await page.evaluate(`document.querySelector('${byId("cut-marches")}') !== null`)) {
    say("le bouton des marches est là sans aucune sortie");
  }
  await shoot(page, name("1-aucune-sortie"));

  if (!(await leave(page, "place", "place-send"))) say("la récolte n'est pas partie");
  await shoot(page, name("2-une-sortie"));
  if (!(await leave(page, "prey", "prey-send"))) say("la chasse n'est pas partie");

  await touch(page, targetOf("prey"), 1);
  if ((await page.evaluate(textOf("leader-away"))) === null) say("le héros parti n'est pas dit");
  await page.evaluate(`document.querySelector('${byId("leader-away")}')
    ?.scrollIntoView({ block: "center" })`);
  await sleep(300);
  await shoot(page, name("6-heros-deja-dehors"));
  await closeSheet(page);

  if (!(await leave(page, "rival", "rival-raid"))) say("l'attaque n'est pas partie");
  await sleep(1500);
  await shoot(page, name("3a-trois-sorties-carte"));
  const map = await page.evaluate(layout);
  if (map.trips !== 3) say(`${String(map.trips)} trajets dessinés au lieu de 3`);
  if (map.small.length > 0) say(`boutons trop petits : ${map.small.join(", ")}`);
  if (map.sideways) say("la carte déborde en largeur");

  await touch(page, byId("cut-marches"));
  await shoot(page, name("3b-trois-sorties-fiche"));
  const sheet = await page.evaluate(layout);
  if (sheet.small.length > 0) say(`boutons trop petits : ${sheet.small.join(", ")}`);
  const rows = await page.evaluate(`document.querySelectorAll('${byId("march-row")}').length`);
  if (rows !== 3) say(`${String(rows)} lignes au lieu de 3`);
  await closeSheet(page);

  await page.evaluate(`document.querySelector('${byId("map-home")}')
    ?.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))`);
  await sleep(500);
  await touch(page, byId("cut-menu-table"));
  await shoot(page, name("3c-trois-sorties-tableau"));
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
    await page.evaluate(`document.querySelector('${byId(status)}')
      ?.scrollIntoView({ block: "center" })`);
    await sleep(300);
    await shoot(page, name(file));
    await closeSheet(page);
  }

  await touch(page, byId("cut-marches"));
  await touch(page, `${byId("march-row")} button.cut-row`, 2);
  await shoot(page, name("5-cible-deja-visee"));
  await closeSheet(page);

  await touch(page, byId("cut-marches"));
  await touch(page, byId("march-recall"));
  await sleep(600);
  await shoot(page, name("7-une-marche-rappelee"));
  await closeSheet(page);

  await touch(page, byId("tab-heroes"));
  await sleep(1500);
  await shoot(page, name("8-heros-en-route"));
}

async function main() {
  const browser = await open(PORT);
  const failures = [];
  try {
    for (const [width, height] of SIZES) {
      const page = await browser.page({ width, height, mobile: width < 800 });
      await run(page, width, (problem) => failures.push(`${String(width)} : ${problem}`));
      await page.close();
    }
  } finally {
    await browser.close();
  }
  for (const failure of failures) console.error(`✗ ${failure}`);
  if (failures.length > 0) process.exitCode = 1;
  else console.log("✓ les marches se voient, se refusent et se rappellent aux deux tailles");
}

void main();
