const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { open, sleep } = require("../video/navigateur.cjs");
const { NO_TUTORIAL, closeWindows, load, openTrial } = require("./partie.cjs");
const { serveSite } = require("./site.cjs");

const DIST = path.resolve(process.argv[2] ?? path.join(__dirname, "../../packages/client/dist"));
const OUT = process.argv[3] ?? null;
const ONLY = process.argv[4] ?? null;
const PORT = Number(process.argv[5] ?? 9491);

const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 1280, height: 800 },
];
const LANGS = ["fr", "en"];
const other = (lang) => (lang === "fr" ? "en" : "fr");
const DEVICE = { fr: "fr-FR,fr", en: "en-US,en" };
const LANGUAGE_FILE = /\/assets\/texts-/;
const fileOf = (lang) => new RegExp(`/assets/texts-${lang}-`);

const problems = [];
const check = (name, ok, seen) => {
  console.log(`${ok ? "✓" : "✗"} ${name}${ok ? "" : ` — vu : ${JSON.stringify(seen)}`}`);
  if (!ok) problems.push(name);
};

async function tables() {
  const files = fs.readdirSync(path.join(DIST, "assets"));
  const read = async (lang) => {
    const name = files.find((file) => file.startsWith(`texts-${lang}-`) && file.endsWith(".js"));
    const { simple, terms } = await import(pathToFileURL(path.join(DIST, "assets", name)).href);
    return {
      keys: Object.keys(simple),
      texts: [...Object.values(simple), ...Object.values(terms)],
    };
  };
  const [fr, en] = [await read("fr"), await read("en")];
  const only = (mine, theirs) => {
    const shared = new Set(theirs.texts);
    return mine.texts.filter((text) => text.length > 3 && !shared.has(text));
  };
  return { keys: fr.keys, fr: only(fr, en), en: only(en, fr) };
}

const RECORD = `(() => {
  window.__vus = new Set();
  const note = () => {
    const walk = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node !== null; node = walk.nextNode()) {
      if (/^(SCRIPT|STYLE|TITLE)$/.test(node.parentElement?.tagName ?? "SCRIPT")) continue;
      if (node.data.trim() !== "") window.__vus.add(node.data.trim());
    }
    for (const one of document.querySelectorAll("[aria-label],[alt]"))
      window.__vus.add(one.getAttribute("aria-label") ?? one.getAttribute("alt"));
  };
  new MutationObserver(note).observe(document, {
    subtree: true, childList: true, characterData: true, attributes: true,
  });
})();`;

const NOTE = `document.querySelector('[data-testid="menu-lang-note"]')?.textContent ?? null`;
const ENTRY = `document.querySelector('[data-testid="menu-lang"]')?.innerText ?? null`;
const HTML_LANG = "document.documentElement.lang";
const PLAYING = `document.querySelector("main.page") !== null`;
const LOST = `(document.querySelector('[data-testid="silent"]')?.innerText ?? null)`;

const until = async (page, expression, wanted = true, ms = 9000) => {
  let seen = null;
  for (const end = Date.now() + ms; Date.now() < end; await sleep(60)) {
    seen = await page.evaluate(expression).catch(() => null);
    if (seen === wanted) return seen;
  }
  return seen;
};

const save = async (page, name) => {
  if (OUT !== null) fs.writeFileSync(path.join(OUT, `${name}.jpg`), await page.shot(88));
};

async function visitor(browser, { width, height }, lang) {
  const page = await browser.page({ width, height, mobile: width < 700 });
  await page.call("Network.enable");
  await page.call("Emulation.setUserAgentOverride", {
    userAgent: await page.evaluate("navigator.userAgent"),
    acceptLanguage: DEVICE[lang],
  });
  return page;
}

async function clean(page, base) {
  await page.call("Storage.clearDataForOrigin", { origin: base, storageTypes: "all" });
  await page.call("Network.clearBrowserCache");
}

async function film(page, name, stop) {
  const kept = [];
  const start = Date.now();
  for (let last = ""; !stop.done;) {
    const shot = await Promise.race([
      page.shot(80).catch(() => null),
      sleep(4000).then(() => null),
    ]);
    const print = shot === null ? last : crypto.createHash("sha1").update(shot).digest("hex");
    if (print === last) continue;
    last = print;
    kept.push([Date.now() - start, shot]);
  }
  const chosen = kept.length > 12 ? [...kept.slice(0, 8), ...kept.slice(-4)] : kept;
  if (OUT === null) return kept.length;
  for (const [at, shot] of chosen)
    fs.writeFileSync(path.join(OUT, `${name}-${String(at).padStart(5, "0")}ms.jpg`), shot);
  return kept.length;
}

async function firstLook({ browser, site, words, size, lang }) {
  const name = `premier-${lang}-${String(size.width)}`;
  const page = await visitor(browser, size, lang);
  await clean(page, site.base);
  await page.before(RECORD);
  await page.call("Network.emulateNetworkConditions", {
    offline: false,
    latency: 300,
    downloadThroughput: 200_000,
    uploadThroughput: 200_000,
  });
  site.asked.length = 0;
  const stop = { done: false };
  const frames = film(page, name, stop);
  await page.call("Page.navigate", { url: `${site.base}/?vitesse=60` });
  await until(page, PLAYING, true, 30_000);
  await sleep(2500);
  stop.done = true;
  console.log(`  ${name} : ${String(await frames)} images différentes`);
  const seen = await page.evaluate("[...window.__vus]");
  const wrong = seen.filter((text) => words[other(lang)].includes(text));
  const keys = seen.filter((text) => words.keys.includes(text));
  check(
    `${name} : des textes se voient, dans sa langue`,
    seen.some((one) => words[lang].includes(one)),
    seen,
  );
  check(`${name} : aucun texte de l'autre langue`, wrong.length === 0, wrong);
  check(`${name} : aucune clé affichée`, keys.length === 0, keys);
  const asked = site.asked.filter((one) => LANGUAGE_FILE.test(one));
  check(
    `${name} : sa langue seule est demandée`,
    asked.length === 1 && fileOf(lang).test(asked[0]),
    asked,
  );
  const rank = site.asked.findIndex((one) => LANGUAGE_FILE.test(one));
  const named = [
    ...fs
      .readFileSync(path.join(DIST, "index.html"), "utf8")
      .matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g),
  ];
  const last = Math.max(...named.map(([, one]) => site.asked.indexOf(one)));
  check(`${name} : demandée avec le jeu, sans aller-retour de plus`, rank !== -1 && rank < last, [
    rank,
    last,
  ]);
  check(`${name} : la page dit sa langue`, (await page.evaluate(HTML_LANG)) === lang, null);
  await page.close();
}

const at = (id) => `[data-testid="${id}"]`;
const shows = (id) => `document.querySelector('${at(id)}') !== null`;

async function touch(page, id) {
  await until(page, shows(id));
  await page.evaluate(`document.querySelector('${at(id)}').scrollIntoView({ block: "center" })`);
  await sleep(300);
  const reached = await page.evaluate(`(() => {
    const one = document.querySelector('${at(id)}');
    const box = one.getBoundingClientRect();
    return one.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
  })()`);
  if (!reached) check(`toucher ${id}`, false, "recouvert");
  await page.tap(at(id));
}

async function openSettings(page) {
  await touch(page, "account-open");
  await touch(page, "account-tab-settings");
  await until(page, shows("menu-lang"));
  await sleep(500);
}

const press = (page) => touch(page, "menu-lang");
const trial = async (page, site, lang, change = "") => {
  await openTrial(page, {
    base: site.base,
    tier: 12,
    change,
    local: { ...NO_TUTORIAL, "o27.langue": lang },
  });
};

async function changes({ browser, site, size, lang }) {
  const name = `${lang}-${String(size.width)}`;
  const page = await visitor(browser, size, lang);
  await clean(page, site.base);
  await trial(page, site, lang);
  await openSettings(page);
  await save(page, `changer-1-avant-${name}`);
  const before = await page.evaluate(ENTRY);

  site.rules.held = LANGUAGE_FILE;
  await press(page);
  await sleep(500);
  const waiting = await page.evaluate(NOTE);
  await save(page, `changer-2-attente-${name}`);
  check(
    `changer-${name} : l'attente se voit, la langue reste`,
    waiting !== null && (await page.evaluate(HTML_LANG)) === lang,
    waiting,
  );
  site.release();
  check(
    `changer-${name} : l'autre langue arrive`,
    (await until(page, HTML_LANG, other(lang))) === other(lang),
    null,
  );
  await sleep(400);
  await save(page, `changer-3-fait-${name}`);
  const after = await page.evaluate(ENTRY);
  check(
    `changer-${name} : la fiche parle l'autre langue`,
    after !== before && (await page.evaluate(NOTE)) === null,
    after,
  );
  site.asked.length = 0;
  await press(page);
  check(`changer-${name} : revenir est immédiat`, (await page.evaluate(HTML_LANG)) === lang, null);
  check(
    `changer-${name} : revenir ne redemande rien`,
    !site.asked.some((one) => LANGUAGE_FILE.test(one)),
    site.asked,
  );
  await page.close();
}

async function failures({ browser, site, size, lang }) {
  const name = `${lang}-${String(size.width)}`;
  const page = await visitor(browser, size, lang);
  await clean(page, site.base);
  await trial(page, site, lang);
  await openSettings(page);
  site.rules.gone = fileOf(other(lang));
  await press(page);
  await sleep(700);
  const failed = await page.evaluate(NOTE);
  await save(page, `echec-1-${name}`);
  check(
    `echec-${name} : l'échec se dit, la langue reste`,
    failed !== null && (await page.evaluate(HTML_LANG)) === lang,
    failed,
  );
  await press(page);
  await sleep(700);
  const stuck = await page.evaluate(NOTE);
  await save(page, `echec-2-recharger-${name}`);
  check(
    `echec-${name} : au second échec, il propose de recharger`,
    stuck !== null && stuck !== failed,
    stuck,
  );
  site.rules.gone = null;
  await press(page);
  await sleep(1500);
  await until(page, PLAYING);
  check(
    `echec-${name} : rechargé, le jeu s'ouvre dans l'autre langue`,
    (await until(page, HTML_LANG, other(lang))) === other(lang),
    null,
  );
  await sleep(1500);
  await save(page, `echec-3-recharge-${name}`);
  await page.close();
}

async function retried({ browser, site, size, lang }) {
  const name = `${lang}-${String(size.width)}`;
  const page = await visitor(browser, size, lang);
  await clean(page, site.base);
  await trial(page, site, lang);
  await openSettings(page);
  site.rules.broken = fileOf(other(lang));
  await press(page);
  await sleep(700);
  site.rules.broken = null;
  await press(page);
  check(
    `reessayer-${name} : réessayer suffit quand le réseau revient`,
    (await until(page, HTML_LANG, other(lang), 3000)) === other(lang),
    await page.evaluate(NOTE),
  );
  await page.close();
}

async function installed({ browser, site, size, lang }) {
  const name = `${lang}-${String(size.width)}`;
  const page = await visitor(browser, size, lang);
  await clean(page, site.base);
  await trial(page, site, lang);
  await page.evaluate("navigator.serviceWorker.ready.then(() => true)");
  await sleep(500);
  await load(page, `${site.base}/`);
  await sleep(2500);
  site.rules.down = true;
  site.asked.length = 0;
  await page.call("Network.clearBrowserCache");
  await load(page, `${site.base}/`);
  await sleep(2500);
  await closeWindows(page);
  check(
    `hors-ligne-${name} : le jeu s'ouvre dans sa langue`,
    (await page.evaluate(HTML_LANG)) === lang && (await page.evaluate(LOST)) === null,
    null,
  );
  await openSettings(page);
  await press(page);
  await sleep(900);
  const failed = await page.evaluate(NOTE);
  await save(page, `hors-ligne-${name}`);
  check(
    `hors-ligne-${name} : l'autre langue manque, il le dit`,
    failed !== null && (await page.evaluate(HTML_LANG)) === lang,
    failed,
  );
  site.rules.down = false;
  await page.evaluate(`window.dispatchEvent(new Event("online"))`);
  check(
    `hors-ligne-${name} : le réseau revient, la langue arrive seule`,
    (await until(page, HTML_LANG, other(lang), 3000)) === other(lang),
    await page.evaluate(NOTE),
  );
  await page.close();
}

async function noLanguage({ browser, site, size, lang }) {
  const name = `${lang}-${String(size.width)}`;
  const page = await visitor(browser, size, lang);
  await clean(page, site.base);
  site.rules.gone = fileOf(lang);
  await page.call("Page.navigate", { url: `${site.base}/?vitesse=60` });
  await until(page, PLAYING);
  check(
    `demarrage-${name} : sa langue manque, le jeu s'ouvre dans l'autre`,
    (await page.evaluate(HTML_LANG)) === other(lang),
    null,
  );
  await sleep(1500);
  await save(page, `demarrage-autre-${name}`);
  await sleep(1500);
  await save(page, `demarrage-autre-${name}`);
  await page.close();

  const alone = await visitor(browser, size, lang);
  await clean(alone, site.base);
  site.rules.gone = LANGUAGE_FILE;
  await alone.call("Page.navigate", { url: `${site.base}/?vitesse=60` });
  await until(alone, `${LOST} !== null`);
  const lost = await alone.evaluate(LOST);
  await save(alone, `demarrage-panne-${name}`);
  check(`demarrage-${name} : aucune langue, l'écran le dit`, lost !== null, lost);
  site.rules.gone = null;
  check(
    `demarrage-${name} : le jeu s'ouvre ensuite tout seul`,
    (await until(alone, PLAYING, true, 15_000)) === true,
    await alone.evaluate(LOST),
  );
  check(`demarrage-${name} : dans sa langue`, (await alone.evaluate(HTML_LANG)) === lang, null);
  await alone.close();
}

async function suspended({ browser, site, size, lang }) {
  const name = `${lang}-${String(size.width)}`;
  const page = await visitor(browser, size, lang);
  await clean(page, site.base);
  site.rules.held = LANGUAGE_FILE;
  await page.call("Page.navigate", { url: `${site.base}/?vitesse=60` });
  const start = Date.now();
  await until(page, `${LOST} !== null`, true, 26_000);
  const seconds = (Date.now() - start) / 1000;
  const lost = await page.evaluate(LOST);
  await save(page, `demarrage-suspendu-${name}`);
  check(
    `suspendu-${name} : l'écran le dit en moins de 25 s`,
    lost !== null && seconds < 25,
    seconds,
  );
  check(
    `suspendu-${name} : la page dit la langue de cet écran`,
    (await page.evaluate(HTML_LANG)) === lang,
    null,
  );
  site.release();
  check(
    `suspendu-${name} : arrivée, la langue ouvre le jeu`,
    (await until(page, PLAYING)) === true,
    null,
  );
  check(`suspendu-${name} : dans sa langue`, (await page.evaluate(HTML_LANG)) === lang, null);
  await page.close();
}

const OWED = [
  { how: "", rule: "gone", guarded: true },
  { how: "-sans-reserve", rule: "gone", guarded: false },
  { how: "-panne", rule: "broken", guarded: false },
];

async function owedBy({ browser, site, size, lang }, { how, rule, guarded }) {
  const name = `${lang}-${String(size.width)}${how}`;
  const page = await visitor(browser, size, lang);
  await clean(page, site.base);
  if (!guarded) await page.call("Network.setBypassServiceWorker", { bypass: true });
  await trial(page, site, other(lang));
  await page.evaluate(`localStorage.setItem("o27.langue", "${lang}")`);
  site.rules[rule] = fileOf(lang);
  await load(page, `${site.base}/`);
  await sleep(1500);
  await closeWindows(page);
  await openSettings(page);
  const note = await page.evaluate(NOTE);
  await save(page, `langue-due-${name}`);
  check(`due-${name} : la rangée dit que sa langue manque`, note !== null, note);
  if (guarded) {
    const active = await page.evaluate("navigator.serviceWorker.controller !== null");
    check(`due-${name} : la réserve de l'appareil est active`, active, active);
  }
  const before = await page.evaluate(ENTRY);
  site.rules[rule] = null;
  const back = await until(page, HTML_LANG, lang, 40_000);
  check(`due-${name} : sa langue revient seule, sans rien toucher`, back === lang, back);
  await sleep(300);
  const after = await page.evaluate(ENTRY);
  check(
    `due-${name} : la fiche reste ouverte, dans sa langue`,
    after !== null && after !== before,
    after,
  );
  check(`due-${name} : la note s'efface`, (await page.evaluate(NOTE)) === null, null);
  await save(page, `langue-due-revenue-${name}`);
  await page.close();
}

async function owed(scene) {
  for (const way of OWED) await owedBy(scene, way);
}

async function deployed({ browser, site, size, lang }) {
  if (size.width !== 375) return;
  const name = `${lang}-${String(size.width)}`;
  const page = await visitor(browser, size, lang);
  await clean(page, site.base);
  site.rules.gone = LANGUAGE_FILE;
  site.asked.length = 0;
  await page.call("Page.navigate", { url: `${site.base}/?vitesse=60` });
  await until(page, `${LOST} !== null`);
  await sleep(40_000);
  const opened = await page.evaluate("performance.getEntriesByType('navigation')[0].type");
  check(`remplacee-${name} : la page se recharge seule`, opened === "reload", opened);
  const pages = site.asked.filter((one) => one === "/").length;
  check(`remplacee-${name} : une seule fois (page, sonde, page)`, pages === 3, pages);
  site.rules.gone = null;
  check(
    `remplacee-${name} : puis le jeu s'ouvre`,
    (await until(page, PLAYING, true, 65_000)) === true,
    null,
  );
  await page.close();
}

async function closed({ browser, site, size, lang }) {
  const name = `${lang}-${String(size.width)}`;
  const page = await visitor(browser, size, lang);
  await clean(page, site.base);
  await trial(page, site, lang, "state.seasonStart = Date.now() - 28 * 86_400_000;");
  await save(page, `saison-close-1-${name}`);
  await touch(page, "account-open");
  await until(page, shows("menu-lang"));
  site.rules.gone = fileOf(other(lang));
  site.rules.held = LANGUAGE_FILE;
  await press(page);
  await sleep(500);
  const waiting = await page.evaluate(NOTE);
  await save(page, `saison-close-2-attente-${name}`);
  check(`saison-close-${name} : l'attente se voit`, waiting !== null, waiting);
  site.release();
  await sleep(700);
  const failed = await page.evaluate(NOTE);
  await save(page, `saison-close-3-echec-${name}`);
  check(`saison-close-${name} : l'échec se dit`, failed !== null && failed !== waiting, failed);
  await press(page);
  await sleep(700);
  const stuck = await page.evaluate(NOTE);
  await save(page, `saison-close-4-recharger-${name}`);
  check(
    `saison-close-${name} : au second échec, il propose de recharger`,
    stuck !== null && stuck !== failed,
    stuck,
  );
  site.rules.gone = null;
  await press(page);
  const back = await until(page, HTML_LANG, other(lang));
  check(`saison-close-${name} : rechargé, dans l'autre langue`, back === other(lang), back);
  await sleep(1500);
  await touch(page, "account-open");
  await press(page);
  check(
    `saison-close-${name} : réussite, sans recharger`,
    (await until(page, HTML_LANG, lang)) === lang,
    null,
  );
  await sleep(400);
  await save(page, `saison-close-5-reussite-${name}`);
  await page.close();
}

const SCENES = {
  premier: firstLook,
  changer: changes,
  echec: failures,
  reessayer: retried,
  installe: installed,
  demarrage: noLanguage,
  close: closed,
  suspendu: suspended,
  due: owed,
  remplacee: deployed,
};

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  const words = await tables();
  const site = await serveSite(DIST);
  const browser = await open(PORT);
  try {
    for (const [scene, play] of Object.entries(SCENES)) {
      if (ONLY !== null && ONLY !== "tout" && ONLY !== scene) continue;
      for (const size of SIZES)
        for (const lang of LANGS) {
          Object.assign(site.rules, { gone: null, broken: null, held: null, down: false });
          await play({ browser, site, words, size, lang });
        }
    }
  } finally {
    await browser.close();
    site.close();
  }
  console.log(problems.length === 0 ? "Tout est bon." : `${String(problems.length)} écart(s).`);
  process.exit(problems.length === 0 ? 0 : 1);
}

void main();
