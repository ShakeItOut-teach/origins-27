const { sleep } = require("../video/navigateur.cjs");
const {
  SLOW,
  byId,
  closeSheet,
  count,
  layout,
  openArmy,
  openMap,
  reveal,
} = require("./gestes.cjs");
const { shooter, textOf, touch } = require("./gestes.cjs");
const { openTrial, tierProblems } = require("./partie.cjs");

const OUT = `
  Date.now = () => start + Math.floor((real() - start) / 6000);
  const clock = JSON.parse(localStorage.getItem("o27.essai.horloge"));
  const now = Math.floor(clock.game + (start - clock.real) * clock.speed);
  const MINUTE = 60000;
  const none = Object.fromEntries(Object.keys(state.troops).map((id) => [id, 0]));
  const party = { ...none, hunter: 15, armored: 15, swift: 15 };
  const group = {
    kind: "fleeing", power: 5, proteins: 5000000, energy: 1, restMs: 180000, party,
    outcome: null, cancelled: false,
  };
  const trip = {
    type: "expedition", place: "-3:2", kind: "debris", loot: 20000000, energy: 1, restMs: 120000,
    startedAt: now - 20 * MINUTE, returnsAt: now + 22 * MINUTE, cancelled: false,
  };
  const hunt = {
    ...group, type: "hunt", prey: "h:-2:1", leader: "heros-limule",
    startedAt: now - 5 * MINUTE, arrivesAt: now + 5 * MINUTE,
    resolveAt: now + 5 * MINUTE + 8000, returnsAt: now + 15 * MINUTE,
  };
  const raid = {
    ...group, type: "raid", rival: "o:319", kind: "aggressive", sugar: 0, bricks: 0,
    attackPercent: 0, startedAt: now - 5 * MINUTE, arrivesAt: now + 5 * MINUTE,
    resolveAt: now + 5 * MINUTE + 8000, returnsAt: now + 15 * MINUTE,
  };
  const fights = { arrivesAt: now - 1, resolveAt: now + 7999 };`;

const FIGHTING = `${OUT}
  state.troops = { ...none, hunter: 15, armored: 15, swift: 15 };
  state.sorties = [{ ...trip, auto: true }, { ...hunt, ...fights }, { ...raid, ...fights }];`;

const ALL_OUT = `${OUT}
  state.troops = none;
  state.sorties = [trip, { ...raid, leader: "heros-limule" }];`;

async function seen(page, id) {
  for (let tries = 0; tries < 60; tries++) {
    if ((await page.evaluate(count(byId(id)))) > 0) return true;
    await sleep(50);
  }
  return false;
}

async function fighting(page, width, say, { base, out }) {
  const shoot = shooter(page, out, width);
  await openArmy(page, base, FIGHTING);
  if ((await page.evaluate(count(byId("strike")))) !== 1) say("le bouton de la chasse manque");
  if (!(await seen(page, "raid-bubble"))) say("la bulle de l'attaque manque");
  await shoot("9-chasse-et-attaque-au-combat");
  await openMap(page);
  await touch(page, byId("cut-marches"));
  const rows = await page.evaluate(`[...document.querySelectorAll('${byId("march-row")}')]
    .map((row) => [...row.querySelectorAll("small [data-icon]")].map((icon) => icon.dataset.icon))`);
  if (rows.length !== 3) say(`${String(rows.length)} lignes au lieu de 3`);
  if (!rows.some((icons) => icons.includes("cycle")))
    say("la récolte automatique n'a pas son icône");
  if (rows.filter((icons) => icons.includes("clash")).length !== 2) say("deux combats attendus");
  await shoot("10-marches-auto-et-au-combat");
  await touch(page, byId("legend-open"));
  await reveal(page, "legend");
  if ((await page.evaluate(count(`${byId("legend")} [data-legend="march"]`))) !== 1) {
    say("la légende ne nomme pas l'icône des marches");
  }
  await shoot("11-legende-des-marches");
}

async function allOut(page, width, say, { base, out }) {
  const shoot = shooter(page, out, width);
  await openArmy(page, base, ALL_OUT);
  await openMap(page);
  await touch(page, byId("cut-target-prey"), 1);
  const text = await page.evaluate(textOf("prey-status"));
  if (!text?.includes("Toutes vos cellules filles sont en route")) say(`lu « ${String(text)} »`);
  await reveal(page, "prey-status");
  await shoot("12-toutes-les-cellules-dehors");
  await closeSheet(page);

  await touch(page, byId("cut-marches"));
  await shoot("13-retour-dans-plus-de-dix-minutes");
  await touch(page, `${byId("march-row")}:last-child ${byId("march-recall")}`);
  const free = await page.evaluate(`[...document.querySelectorAll('${byId("march-row")}')]
    .filter((row) => row.querySelector('${byId("march-recall")}') === null).length`);
  if (free !== 1) say("aucune marche au retour sans « Rappeler »");
  if ((await page.evaluate("document.activeElement === document.body")) === true) {
    say("le rappel perd le focus");
  }
  await shoot("7-une-marche-rappelee");
  const sheet = await page.evaluate(layout);
  if (sheet.small.length > 0) say(`boutons trop petits : ${sheet.small.join(", ")}`);
  await closeSheet(page);

  await touch(page, byId("tab-heroes"));
  await sleep(1500);
  await touch(page, byId("hero-place-offense"));
  await sleep(900);
  if ((await page.evaluate(textOf("hero-away"))) === null)
    say("la fiche ne dit pas le héros parti");
  await reveal(page, "hero-away");
  await shoot("14-fiche-d-un-heros-en-route");
  await closeSheet(page);

  await touch(page, byId("tab-more"));
  await sleep(900);
  await touch(page, byId("rubric-defense"));
  await sleep(1200);
  if (!(await page.evaluate(textOf("away-hint")))?.includes("Votre groupe attaque")) {
    say("« Mode absent » ne dit pas pourquoi il est éteint");
  }
  await reveal(page, "away-hint");
  await shoot("15-mode-absent-pendant-une-attaque");
}

async function taming(page, width, say, { base, out }) {
  const shoot = shooter(page, out, width);
  await openArmy(page, base, OUT);
  await openMap(page);
  await touch(page, byId("cut-target-predator"));
  await touch(page, byId("prey-tame"));
  await touch(page, byId("cut-you"));
  await page.evaluate(`document.querySelector('${byId("map-home")}')
    ?.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))`);
  await sleep(500);
  await touch(page, byId("cut-menu-table"));
  await touch(page, byId("cut-row-predator"), 1);
  if ((await page.evaluate(textOf("tame-status"))) === null)
    say("l'apprivoisement n'est pas refusé");
  await reveal(page, "tame-status");
  await shoot("16-apprivoisement-refuse");
}

async function noStrikes(page, width, say, { base, out }) {
  await page.call("Network.enable");
  await page.call("Network.setBlockedURLs", { urls: ["*/Strikes.tsx*"] });
  await openArmy(page, base);
  await openMap(page);
  await touch(page, byId("cut-target-prey"));
  await touch(page, byId("prey-send"));
  if (!(await seen(page, "on-demand-retry"))) say("la panne des frappes ne se voit pas");
  await shooter(page, out, width)("17-frappes-en-panne");
}

async function firstQueue(page, width, say, { base, out }) {
  const change = `${SLOW}${OUT}
    state.construction = {
      organelle: "mitochondrion", toLevel: 2, endsAt: now + 5 * MINUTE, helped: false,
    };
    state.buildQueue = [
      { organelle: "vacuole", toLevel: 2, paid: { sugar: 60000000, bricks: 0 } },
    ];`;
  await openTrial(page, { base, tier: 1, change });
  for (const problem of await tierProblems(page, 1)) say(problem);
  await touch(page, byId("tuto-skip"));
  if ((await page.evaluate(count(byId("build-queue-line")))) !== 1)
    say("la file du palier 1 manque");
  await reveal(page, "build-queue");
  await shooter(page, out, width)("18-file-des-batiments-au-palier-1");
}

module.exports = { STATES: [fighting, allOut, taming, noStrikes, firstQueue] };
