const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");
const { openTrial, tierProblems } = require("./partie.cjs");
const { openTool } = require("./gestes.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] ?? null;
const PORT = Number(process.argv[4] ?? 9387);

const SIZES = [
  [375, 667],
  [375, 812],
  [412, 900],
  [1280, 800],
];

const target = (kind) => `[data-testid="cut-target-${kind}"]`;
const SCENES = [
  {
    name: "goutte",
    tier: 4,
    zone: 0,
    cases: [
      { name: "lieu-goutte", trigger: target("place"), sheet: "place-sheet" },
      { name: "proie-goutte", trigger: target("prey"), sheet: "prey-sheet" },
      {
        name: "recolte-auto",
        trigger: '[data-testid="auto-harvest"]',
        sheet: "auto-harvest-notice",
        toggles: true,
      },
    ],
  },
  {
    name: "autour-de-la-cellule",
    tier: 12,
    zone: 2,
    cases: [
      { name: "lieu", trigger: target("place"), sheet: "place-sheet" },
      { name: "proie", trigger: target("prey"), sheet: "prey-sheet" },
      {
        name: "recolte-auto-ocean",
        trigger: '[data-testid="auto-harvest"]',
        sheet: "auto-harvest-notice",
        toggles: true,
      },
    ],
  },
  {
    name: "ocean",
    tier: 12,
    zone: 0,
    mark: true,
    cases: [
      { name: "gisement", trigger: target("deposit"), sheet: "deposit-sheet" },
      { name: "predateur", trigger: target("predator"), sheet: "prey-sheet" },
      { name: "rival", trigger: target("rival"), sheet: "rival-sheet" },
      { name: "remontee", trigger: '[data-testid="cut-rise"]', sheet: "migrate-sheet" },
      { name: "demenagement", trigger: '[data-testid="cut-mark"]', sheet: "move-sheet" },
    ],
  },
  {
    name: "tableau",
    tier: 12,
    zone: 2,
    table: true,
    cases: [
      {
        name: "gisement-tableau",
        trigger: '[data-testid="cut-row-deposit"]',
        sheet: "deposit-sheet",
      },
    ],
  },
  {
    name: "moment",
    tier: 12,
    zone: 2,
    moment: true,
    cases: [{ name: "ocean-ouvert", trigger: null, sheet: "cut-moment" }],
  },
];

const sheetSelector = (one) => `[data-testid="${one.sheet}"]`;

const look = (one) => `(() => {
  const sheet = document.querySelector('${sheetSelector(one)}');
  if (!sheet) return null;
  const at = (element) => {
    const box = element.getBoundingClientRect();
    return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
  };
  const name = (element) => element?.dataset?.testid ?? element?.className ?? "rien";
  const buttons = [...sheet.querySelectorAll("button, input")];
  const covered = buttons
    .filter((button) => {
      button.scrollIntoView({ block: "nearest" });
      const top = at(button);
      return top === null || !(button === top || button.contains(top));
    })
    .map(name);
  const tabs = [...document.querySelectorAll('[data-testid^="tab-"][role="tab"]')];
  const passing = tabs.filter((tab) => at(tab)?.closest(".veil") == null).map(name);
  const box = sheet.getBoundingClientRect();
  return {
    buttons: buttons.length,
    covered,
    passing,
    tabs: tabs.length,
    inside: box.top >= 0 && box.bottom <= innerHeight + 0.5,
    focused: sheet.contains(document.activeElement),
    sideways: document.documentElement.scrollWidth > innerWidth,
  };
})()`;

const beside = `(() => {
  const tabs = [...document.querySelectorAll('[data-testid^="tab-"][role="tab"]')].map((tab) => {
    const box = tab.getBoundingClientRect();
    return [box.x + box.width / 2, box.y + box.height / 2];
  });
  const sheet = document.querySelector(".dialog").getBoundingClientRect();
  const spots = [...tabs, [innerWidth / 2, sheet.top - 24], [innerWidth / 2, 24]];
  return (
    spots.find(([x, y]) => document.elementFromPoint(x, y)?.matches(".dialog-backdrop")) ?? [1, 1]
  );
})()`;

const closers = {
  croix: (page, one) => page.tap(`${sheetSelector(one)} [data-testid="glyph-close"]`),
  voile: async (page) => {
    const [x, y] = await page.evaluate(beside);
    await page.tapAt(x, y);
  },
  echap: (page) => page.press({ key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }),
};

async function start(page, scene) {
  await openTrial(page, {
    base: BASE,
    tier: scene.tier,
    change: `state.zone = ${String(scene.zone)};
      state.heroes.arrival = Math.max(0, state.heroes.arrival - 1);`,
    local: {
      "o27.onglets.v1": JSON.stringify(["heroes", "cell", "map", "stories"]),
      "o27.carte.v1": JSON.stringify({
        zone: scene.zone,
        world: scene.tier >= 6 && scene.moment !== true,
      }),
    },
  });
  await toMap(page);
  if (scene.table === true) {
    await openTool(page, "map-to-table");
    await sleep(600);
  }
  if (scene.mark === true) await markCell(page);
  return tierProblems(page, scene.tier);
}

async function toMap(page) {
  if (await page.evaluate(`document.querySelector('[data-testid="map"]')?.hidden === false`))
    return;
  await page.tap('[data-testid="tab-map"]');
  await sleep(1800);
}

async function shoot(page, name) {
  if (OUT !== null) fs.writeFileSync(path.join(OUT, `${name}.jpg`), await page.shot(88));
}

async function markCell(page) {
  const home = await page.evaluate(
    `document.querySelector('[data-testid="map-line"]')?.textContent`,
  );
  const [, x = "0", side = "E", y = "0", up = "N"] =
    /(\d+)\s*([EO])\D+(\d+)\s*([NS])/.exec(home ?? "") ?? [];
  if (home === undefined || !home.includes("·"))
    throw new Error("la ligne du bas ne dit pas sa case");
  await page.tap('[data-testid="zoom-out"]');
  await sleep(400);
  await openTool(page, "coords-go-open");
  await sleep(300);
  await page.evaluate(`(() => {
    const input = document.querySelector('[data-testid="coords-go-input"]');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(
      input, "${String(Number(x) + 2)} ${side} ${String(Number(y) + 1)} ${up}");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
  await sleep(200);
  await page.tap('[data-testid="coords-go-show"]');
  await sleep(900);
}

async function show(page, one) {
  if (one.trigger === null) return;
  const press = `(() => {
    const trigger = document.querySelector('${one.trigger}');
    trigger?.scrollIntoView({ block: "center", inline: "center" });
    trigger?.focus({ preventScroll: true });
    trigger?.click();
  })()`;
  await page.evaluate(press);
  await sleep(700);
  if (one.toggles !== true || (await page.evaluate(look(one))) !== null) return;
  await page.evaluate(press);
  await sleep(700);
}

function problems(one, seen, width) {
  if (seen === null) {
    return ["la fiche ne s'est pas ouverte"];
  }
  const found = [];
  if (seen.buttons === 0) found.push("aucun bouton dans la fiche");
  if (seen.covered.length > 0) found.push(`boutons couverts : ${seen.covered.join(", ")}`);
  if (seen.passing.length > 0) found.push(`onglets devant : ${seen.passing.join(", ")}`);
  if (seen.tabs === 0) found.push("aucun onglet à l'écran");
  if (!seen.inside) found.push("la fiche sort de l'écran");
  if (!seen.focused) found.push("le focus n'est pas dans la fiche");
  if (seen.sideways && width < 768) found.push("la page défile de côté");
  return found;
}

async function closing(page, one) {
  const found = [];
  for (const [way, act] of Object.entries(closers)) {
    if (one.trigger === null && way !== "voile") continue;
    await toMap(page);
    if ((await page.evaluate(look(one))) === null) await show(page, one);
    if ((await page.evaluate(look(one))) === null) {
      found.push(`${way} : la fiche ne s'est pas rouverte`);
      continue;
    }
    await act(page, one);
    await sleep(400);
    const after = await page.evaluate(`(() => ({
      open: document.querySelector('${sheetSelector(one)}') !== null,
      map: document.querySelector('[data-testid="map"]')?.hidden === false,
      back: ${String(one.trigger === null)} ||
        document.activeElement?.matches('${one.trigger ?? "*"}') === true,
    }))()`);
    if (after.open) found.push(`${way} : la fiche reste ouverte`);
    if (!after.map) found.push(`${way} : la carte s'est fermée`);
    if (!after.back) found.push(`${way} : le focus n'est pas rendu`);
  }
  return found;
}

async function keysHeld(page) {
  await toMap(page);
  await show(page, { trigger: target("rival") });
  await page.press({ key: "1", code: "Digit1", windowsVirtualKeyCode: 49, text: "1" });
  await sleep(600);
  const after = await page.evaluate(`({
    sheets: document.querySelectorAll('[data-testid="rival-sheet"]').length,
    map: document.querySelector('[data-testid="map"]')?.hidden === false,
  })`);
  const found = [];
  if (after.sheets !== 1) found.push("la fiche du rival n'est plus là");
  if (!after.map) found.push("la touche 1 change d'onglet derrière la fiche");
  return found;
}

async function oneScene(browser, [width, height], scene) {
  const page = await browser.page({ width, height, scale: 2, mobile: width < 768 });
  let failed = 0;
  try {
    for (const failure of await start(page, scene)) {
      failed += 1;
      console.log(`ÉCHEC ${String(width)}x${String(height)}-${scene.name} : ${failure}`);
    }
    for (const one of scene.cases) {
      const name = `${String(width)}x${String(height)}-${one.name}`;
      await toMap(page);
      await show(page, one);
      await shoot(page, name);
      const seen = await page.evaluate(look(one));
      const failures = problems(one, seen, width);
      if (seen !== null) failures.push(...(await closing(page, one)));
      if (failures.length > 0) failed += 1;
      console.log(
        failures.length === 0 ? `ok    ${name}` : `ÉCHEC ${name} : ${failures.join(" ; ")}`,
      );
    }
    if (scene.name === "ocean") {
      const name = `${String(width)}x${String(height)}-touche-sous-la-fiche`;
      const failures = await keysHeld(page);
      if (failures.length > 0) failed += 1;
      console.log(
        failures.length === 0 ? `ok    ${name}` : `ÉCHEC ${name} : ${failures.join(" ; ")}`,
      );
    }
    return failed;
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
      for (const scene of SCENES) failed += await oneScene(browser, size, scene);
    }
  } finally {
    await browser.close();
  }
  console.log(failed === 0 ? "Chaque fiche passe devant." : `${String(failed)} cas en échec.`);
  process.exitCode = failed === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
