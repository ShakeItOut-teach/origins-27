const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");
const { openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const PORT = Number(process.argv[4] ?? 9391);
const TIER = 12;
const ONLY = process.argv[5] ?? "";
const SIZES = [
  [375, 667],
  [412, 900],
  [1280, 800],
];

const byId = (id) => `[data-testid="${id}"]`;
const SHEET = byId("migrate-sheet");

const CALM = `const real = Date.now.bind(Date);
  const start = real();
  Date.now = () => start + Math.floor((real() - start) / 60);
  state.worldSeed = 27;
  state.slot = 4;
  state.move = null;
  state.escort = null;
  state.apex = null;
  state.sorties = [];
  state.nightStart = null;
  state.nextRaidAt = state.now + 20 * 86400000;
  state.troops = { ...state.troops, hunter: 60 };
  state.heroes.arrival = Math.max(0, state.heroes.arrival - 1);`;

const LATE = `state.seasonStart -= 19 * 86400000;
  state.organelles = { ...state.organelles, vacuole: 20 };
  state.resources = { ...state.resources, sugar: 3e9, bricks: 3e9, proteins: 1e9 };`;

const SCENES = [
  { name: "peut", zone: 2, change: LATE, says: "Zone de minuit, juste en dessous", round: true },
  { name: "tout-en-haut", zone: 3, says: "Zone crépusculaire, juste en dessous" },
  { name: "abysses", zone: 0, says: null },
  {
    name: "refus-trajet",
    zone: 2,
    change: `state.move = { x: 3, y: 4, startsAt: state.now - 60000, arrivesAt: state.now + 86400000 };`,
    refused: "Un trajet est déjà en cours",
  },
  { name: "refus-cellules-dehors", zone: 2, sends: true, refused: "rappelez-les" },
  {
    name: "refus-renforts",
    zone: 2,
    change: `state.escort = {
      attack: "00000000-0000-4000-8000-000000000001", slot: 9,
      party: { ...state.troops, hunter: 1, armored: 0, swift: 0 },
      startedAt: state.now, arrivesAt: state.now + 86400000, returnsAt: null,
      losses: { ...state.troops, hunter: 0, armored: 0, swift: 0 }, held: false };`,
    refused: "Vos renforts sont chez un allié",
  },
  {
    name: "refus-attaque",
    zone: 2,
    change: `state.shieldUntil = 0; state.nextRaidAt = state.now + 480000;`,
    refused: "attaque vous vise",
  },
  {
    name: "refus-sortie-des-eaux",
    zone: 3,
    change: `state.apex = { endsAt: state.now + 86400000, place: 0 };`,
    refused: "Votre lignée sort des eaux",
  },
  { name: "anglais", zone: 2, lang: "en", says: "Midnight zone, just below" },
];

const LOOK = `(() => {
  const sheet = document.querySelector('${SHEET}');
  if (sheet === null) return null;
  const button = sheet.querySelector('${byId("descend")}');
  const box = sheet.getBoundingClientRect();
  const tall = [...sheet.querySelectorAll(".button")].map((one) => one.getBoundingClientRect().height);
  const cut = [...sheet.querySelectorAll("p, .button, h2, .cost")]
    .filter((one) => one.scrollWidth > one.clientWidth + 1 && getComputedStyle(one).display !== "inline")
    .map((one) => one.textContent);
  return {
    text: sheet.textContent,
    status: sheet.querySelector('${byId("descend-status")}')?.textContent ?? null,
    has: button !== null,
    off: button?.disabled === true,
    mains: sheet.querySelectorAll(".button:not(.button-quiet):not(.button-danger)").length,
    low: tall.filter((height) => height < 47.5),
    cut,
    inside: box.top >= 0 && box.bottom <= innerHeight + 0.5,
    scrolls: sheet.scrollHeight > sheet.clientHeight + 1,
    sideways: document.documentElement.scrollWidth > innerWidth,
    focused: document.activeElement?.dataset?.testid ?? null,
  };
})()`;

const ZONE = `JSON.parse(localStorage.getItem("o27.partie-essai.v1")).zone`;

async function touch(page, id) {
  await page.tap(byId(id));
  await sleep(900);
}

function frame(seen) {
  if (seen === null) return ["la fiche n'est pas ouverte"];
  const found = [];
  if (!seen.inside) found.push("la fiche sort de l'écran");
  if (seen.scrolls) found.push("la fiche défile");
  if (seen.sideways) found.push("la page défile de côté");
  if (seen.low.length > 0) found.push(`boutons trop bas : ${seen.low.join(", ")}`);
  if (seen.cut.length > 0) found.push(`textes coupés : ${seen.cut.join(" | ")}`);
  if (seen.mains > 1) found.push("deux boutons principaux");
  return found;
}

function offer(scene, seen) {
  const found = frame(seen);
  if (seen === null) return found;
  if (seen.has !== scene.zone > 0) found.push(`bouton présent : ${String(seen.has)}`);
  if (seen.off !== (scene.refused !== undefined)) found.push(`bouton éteint : ${String(seen.off)}`);
  if (scene.refused !== undefined && !(seen.status ?? "").includes(scene.refused))
    found.push(`refus : ${String(seen.status)}`);
  if (typeof scene.says === "string" && !seen.text.includes(scene.says))
    found.push(`texte : ${seen.text}`);
  return found;
}

async function roundTrip(page, shoot) {
  const found = [];
  await touch(page, "descend");
  const asked = await page.evaluate(LOOK);
  await shoot("confirmation");
  found.push(...frame(asked));
  if (asked?.focused !== "descend-stay") found.push(`focus demandé : ${String(asked?.focused)}`);
  if ((await page.evaluate(ZONE)) !== 2) found.push("parti sans confirmation");
  await touch(page, "descend-stay");
  const back = await page.evaluate(LOOK);
  if (back?.focused !== "descend") found.push(`focus rendu : ${String(back?.focused)}`);
  await touch(page, "descend");
  await touch(page, "descend-confirm");
  await sleep(900);
  await shoot("apres-la-descente");
  if ((await page.evaluate(ZONE)) !== 1) found.push("la zone n'a pas baissé");
  if ((await page.evaluate(LOOK)) !== null) found.push("la fiche reste ouverte");
  await touch(page, "cut-rise");
  await shoot("fiche-apres-la-descente");
  await touch(page, "migrate-send");
  await sleep(900);
  if ((await page.evaluate(ZONE)) !== 2) found.push("la remontée n'a pas marché");
  if (await page.evaluate(`document.querySelector('${byId("cut-moment")}') !== null`))
    found.push("la fête de la remontée se rejoue");
  await shoot("remonte");
  return found;
}

async function oneScene(browser, [width, height], scene) {
  const page = await browser.page({ width, height, scale: 2, mobile: width < 768 });
  const name = `${String(width)}x${String(height)}-${scene.name}`;
  const shoot = async (more = "") => {
    if (OUT === null) return;
    const file = more === "" ? name : `${name}-${more}`;
    fs.writeFileSync(path.join(OUT, `${file}.jpg`), await page.shot(88));
  };
  try {
    await openTrial(page, {
      base: BASE,
      tier: TIER,
      change: `${CALM} state.zone = ${String(scene.zone)}; ${scene.change ?? ""}`,
      local: {
        "o27.langue": scene.lang ?? "fr",
        "o27.onglets.v2": JSON.stringify([
          "cell",
          "evolve",
          "map",
          "stories",
          "season",
          "alliance",
        ]),
        "o27.carte.v1": JSON.stringify({ zone: scene.zone, world: true }),
      },
    });
    const found = await tierProblems(page, TIER);
    await page.tap(byId("tab-map"));
    await sleep(1800);
    if (scene.sends === true) {
      await touch(page, "cut-target-deposit");
      await touch(page, "deposit-send");
    }
    await touch(page, "cut-rise");
    await shoot();
    found.push(...offer(scene, await page.evaluate(LOOK)));
    if (scene.round === true) found.push(...(await roundTrip(page, shoot)));
    if (scene.lang === "en") {
      await touch(page, "descend");
      await shoot("confirmation");
      found.push(...frame(await page.evaluate(LOOK)));
    }
    console.log(found.length === 0 ? `ok    ${name}` : `ÉCHEC ${name} : ${found.join(" ; ")}`);
    return found.length === 0 ? 0 : 1;
  } finally {
    await page.close();
  }
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  const browser = await open(PORT);
  let failed = 0;
  try {
    for (const size of SIZES) {
      for (const scene of SCENES.filter(({ name }) => name.includes(ONLY)))
        failed += await oneScene(browser, size, scene);
    }
  } finally {
    await browser.close();
  }
  console.log(
    failed === 0 ? "On redescend, et chaque refus se lit." : `${String(failed)} cas en échec.`,
  );
  process.exitCode = failed === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
