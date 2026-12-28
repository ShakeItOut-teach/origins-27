const fs = require("node:fs");
const { sleep } = require("../video/navigateur.cjs");
const {
  SIZES,
  SLOW,
  TIER,
  alone,
  byId,
  count,
  key,
  openMap,
  shoot,
  touch,
} = require("./gestes.cjs");
const { NO_TUTORIAL, closeWindows, load, openTrial, tierProblems } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const LANGS = process.argv[4]?.split(",") ?? ["fr", "en"];
const ONLY = process.argv[5]?.split(",") ?? null;
const PORT = 9610;
const SAVE = "o27.partie-essai.v1";
const SCENE = "essai-scene";
const RIVALS = ".rival:not(.is-out)";
const FRAMED = "[data-tuto-ring], [data-tuto-also]";
const OFFERED = { fr: "Offerte 0", en: "Free 0" };

const CHANGE = `${SLOW}
  localStorage.setItem("o27.essai.horloge", JSON.stringify({ real: start, game: start, speed: 60 }));
  const scene = JSON.parse(sessionStorage.getItem("${SCENE}") ?? "{}");
  state.now = Date.now();
  Object.assign(state, {
    worldSeed: 27, slot: 4, zone: 0, sorties: [], intel: {}, spiedUntil: {},
    energy: scene.energy ?? 0, energyAt: state.now + 864_000_000, spies: 3, spiesAt: state.now,
    tutorialRewards: ["Harvest"], placeReadyAt: {}, firstRaidDone: scene.attacked === true,
    seasonStart: state.now - 9 * 86_400_000, nextRaidAt: state.now + 864_000_000,
    alliance: state.alliance === null ? null : { ...state.alliance, banner: "lum" },
  });
  for (const id of scene.resting ?? []) state.placeReadyAt[id] = state.now + 7_200_000;
  Object.assign(state.troops, { hunter: 60, armored: 60, swift: 60 });
  Object.assign(state.organelles, { nursery: 6, symbiosome: 1, receptor: scene.receptor ?? 3 });
  state.heroes.arrival = Math.max(0, state.heroes.arrival - 1);`;

const LOCAL = {
  "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
  "o27.carte.v1": JSON.stringify({ zone: 0, world: true }),
};

const ALL_DONE = JSON.parse(NO_TUTORIAL["o27.tutos.v1"]).done;

async function play(page, scene, tutorial = null) {
  const done = ALL_DONE.filter((id) => id !== tutorial);
  await page.evaluate(`(() => {
    sessionStorage.setItem("${SCENE}", ${JSON.stringify(JSON.stringify(scene))});
    localStorage.setItem("o27.tutos.v1", ${JSON.stringify(JSON.stringify({ done, skipped: [] }))});
  })()`);
  await load(page, `${BASE}/`);
  await sleep(3000);
  await closeWindows(page);
  if (tutorial !== null) {
    await touch(page, byId("help-open"));
    await sleep(800);
    await touch(page, byId(`help-go-${tutorial}`));
    await sleep(1200);
  }
}

async function openList(page) {
  await touch(page, byId("tab-stories"));
  await touch(page, byId("rubric-rivals"));
  await sleep(900);
}

const saved = `JSON.parse(localStorage.getItem("${SAVE}"))`;
const problem = (bad, text) => (bad ? [text] : []);

const LIST = `(() => {
  const ids = (selector) => [...document.querySelectorAll(selector)].map((one) => one.dataset.testid);
  const guide = document.querySelector("[data-tuto-ring]");
  const row = guide?.getBoundingClientRect();
  const place = guide && getComputedStyle(guide, "::after");
  const x = row && row.left + guide.clientLeft + parseFloat(place.left);
  const y = row && row.top + guide.clientTop + parseFloat(place.top);
  const hides = (one) => {
    const { left, right, top, bottom } = one.getBoundingClientRect();
    return x + 48 > left && x + 10 < right && y + 46 > top && y + 8 < bottom;
  };
  return {
    hidden: [...document.querySelectorAll(".rival-guard")].filter(hides).length,
    open: ids("${RIVALS}"), framed: ids("${FRAMED}"),
    guides: document.querySelectorAll("[data-tuto-ring]").length,
    sideways: document.documentElement.scrollWidth > innerWidth,
  };
})()`;

const ACCENT = "rgb(255, 164, 125)";
const focusOn = (aimed) => `(() => {
  const one = document.activeElement;
  const style = getComputedStyle(one);
  return {
    right: one.matches("${aimed}"),
    visible: one.matches(":focus-visible"),
    ink: style.outlineColor,
    still: style.animationName === "none",
  };
})()`;

const DOCK = `(() => {
  const button = document.querySelector('${byId("rival-raid")}');
  const offer = document.querySelector('${byId("send-offer")}');
  const box = button?.getBoundingClientRect();
  const over = box && document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
  const inside = (one) => {
    const { left, right, top, bottom } = one.getBoundingClientRect();
    return left >= box.left && right <= box.right && top >= box.top && bottom <= box.bottom;
  };
  return {
    off: button === null || button.disabled || button.ariaDisabled === "true",
    offer: offer?.textContent.trim() ?? null,
    bolt: offer?.querySelector('[data-icon="energy"]') !== null,
    held: button !== null && [...button.querySelectorAll("*")].every(inside),
    size: box === undefined ? 0 : Math.min(box.width, box.height),
    shown: box !== undefined && box.top >= 0 && box.bottom <= innerHeight,
    covered: !button?.contains(over ?? null),
    spy: document.querySelector('${byId("rival-spy")}') !== null,
    sideways: document.documentElement.scrollWidth > innerWidth,
  };
})()`;

async function dockProblems(page, { offer, spy, off = false }) {
  const seen = await page.evaluate(DOCK);
  return [
    ...problem(seen.off !== off, `« Attaquer » ${seen.off ? "éteint" : "allumé"}`),
    ...problem(seen.offer !== offer, `mention : ${String(seen.offer)}`),
    ...problem(offer !== null && !seen.bolt, "pas d'éclair sur le bouton"),
    ...problem(!seen.held, "un texte sort du bouton"),
    ...problem(seen.size < 44, `bouton de ${String(seen.size)} px`),
    ...problem(!seen.shown, "« Attaquer » n'est pas à l'écran"),
    ...problem(seen.covered, "« Attaquer » est recouvert"),
    ...problem(seen.spy !== spy, `« Espionner » ${seen.spy ? "présent" : "absent"}`),
    ...problem(seen.sideways, "la page dépasse en largeur"),
  ];
}

async function listProblems(page) {
  const { hidden, open, framed, guides, sideways } = await page.evaluate(LIST);
  return [
    ...problem(open.length < 2, `${String(open.length)} rival à portée : la scène ne prouve rien`),
    ...problem(
      open.join() !== framed.join(),
      `encadrés : ${framed.join()} ; à portée : ${open.join()}`,
    ),
    ...problem(hidden > 0, "la petite cellule cache une garde"),
    ...problem(guides !== 1, `${String(guides)} petites cellules`),
    ...problem(sideways, "la page dépasse en largeur"),
  ];
}

async function middleOf(page) {
  await play(page, {});
  await openList(page);
  const ids = await page.evaluate(
    `[...document.querySelectorAll("${RIVALS}")].map((one) => one.dataset.testid.slice("rival-".length))`,
  );
  return ids.slice(1, 2);
}

async function list(page, { photo }) {
  const resting = await middleOf(page);
  const found = [];
  for (const [tutorial, name] of [
    ["Attack", "liste-attaquer"],
    ["Spy", "liste-espionner"],
  ]) {
    await play(page, { resting }, tutorial);
    await openList(page);
    found.push(...(await listProblems(page)).map((text) => `${name} : ${text}`));
    await photo(name);
    for (const [shot, aimed] of [
      ["clavier-guide", "[data-tuto-ring]"],
      ["clavier-autre", "[data-tuto-also]"],
    ]) {
      await page.press(key("Tab", 9));
      await page.evaluate(`document.querySelector(".rival${aimed}")?.focus()`);
      await sleep(300);
      const { right, visible, ink, still } = await page.evaluate(focusOn(aimed));
      found.push(
        ...problem(!right || !visible, `${name} : ${shot}, le focus ne se voit pas`),
        ...problem(ink !== ACCENT, `${name} : ${shot}, contour ${ink}`),
        ...problem(!still, `${name} : ${shot}, le cadre respire encore`),
      );
      await photo(`${name}-${shot}`);
    }
  }
  return found;
}

async function sheet(page, { photo, lang }) {
  const found = [];
  for (const { name, tutorial = null, scene, wanted } of [
    { name: "fiche-guide", tutorial: "Attack", scene: {}, wanted: { spy: true } },
    { name: "fiche-seule", scene: {}, wanted: { spy: true } },
    { name: "fiche-sans-espionner", scene: { receptor: 0 }, wanted: { spy: false } },
    {
      name: "fiche-guide-sans-espionner",
      tutorial: "Attack",
      scene: { receptor: 0 },
      wanted: { spy: false },
    },
    {
      name: "fiche-suivante",
      scene: { attacked: true, energy: 2 },
      wanted: { spy: true, offer: null },
    },
    {
      name: "fiche-suivante-sans-energie",
      scene: { attacked: true },
      wanted: { spy: true, offer: null, off: true },
    },
  ]) {
    await play(page, scene, tutorial);
    await openList(page);
    await touch(page, RIVALS, 1);
    await sleep(1200);
    const problems = await dockProblems(page, { offer: OFFERED[lang], ...wanted });
    found.push(...problems.map((text) => `${name} : ${text}`));
    await photo(name);
  }
  return found;
}

async function map(page, { photo }) {
  await play(page, {}, "Attack");
  await openMap(page);
  if (!(await touch(page, `${byId("cut-target-rival")}:not([data-side="ally"])`)))
    return ["aucun rival sur la carte"];
  await sleep(1200);
  await photo("carte-fiche");
  await touch(page, byId("rival-raid"));
  await sleep(1500);
  const state = await page.evaluate(saved);
  const raids = state.sorties.filter(({ type }) => type === "raid");
  const found = [
    ...problem(raids.length !== 1 || raids[0].energy !== 0, `attaques : ${JSON.stringify(raids)}`),
    ...problem(state.firstRaidDone !== true, "la première attaque n'est pas retenue"),
    ...problem(!(await page.evaluate(count(byId("tuto-know")))), "pas de « À savoir »"),
    ...problem(!(await page.evaluate(count(byId("tuto-reward")))), "pas de cadeau"),
    ...problem(!state.tutorialRewards.includes("Attack"), "le cadeau n'est pas reçu"),
  ];
  await photo("carte-a-savoir");
  return found;
}

const SCENES = { liste: list, fiche: sheet, carte: map };

if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
alone(PORT, async (browser) => {
  let bad = 0;
  for (const size of SIZES)
    for (const lang of LANGS)
      for (const [name, act] of Object.entries(SCENES)) {
        if (ONLY !== null && !ONLY.includes(name)) continue;
        const page = await browser.page({ ...size, mobile: size.width < 1100 });
        const run = async () => {
          const local = { ...NO_TUTORIAL, ...LOCAL, "o27.langue": lang };
          await openTrial(page, { base: BASE, tier: TIER, change: CHANGE, local });
          const photo = (shot) => shoot(page, OUT, size, `${lang}-${shot}`);
          return [...(await tierProblems(page, TIER)), ...(await act(page, { photo, lang }))];
        };
        const problems = await run().catch((error) => [String(error)]);
        bad += problems.length;
        console.log(
          `${problems.length === 0 ? "bon  " : "PANNE"} ${lang} ${String(size.width)} ${name}`,
        );
        for (const text of problems) console.log(`      ${text}`);
        await page.close();
      }
  process.exitCode = bad === 0 ? 0 : 1;
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
