const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { open, sleep } = require("../video/navigateur.cjs");
const { serveSite } = require("./site.cjs");

const DIST = path.resolve(process.argv[2] ?? path.join(__dirname, "../../packages/client/dist"));
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const ONLY = process.argv[4] ?? "tout";
const PORT = Number(process.argv[5] ?? 9497);

const PHONE = { width: 375, height: 667 };
const SIZES = [PHONE, { width: 320, height: 568 }, { width: 1280, height: 800 }];
const DEVICE = { fr: "fr-FR,fr", en: "en-US,en" };
const WORDS = {
  fr: ["Le jeu ne répond pas", "Réessayer", "Un instant…"],
  en: ["The game is not answering", "Try again", "One moment…"],
};
const FILES = {
  "script d'entrée": /\/assets\/index-[^/]+\.js$/,
  "gros morceau": /\/assets\/src-[^/]+\.js$/,
  "petit morceau": /\/assets\/glyphName-[^/]+\.js$/,
};
const ENTRY = FILES["script d'entrée"];
const FAULTS = [
  "coupure",
  "coupé en route",
  "coupé en douce",
  "404",
  "503",
  "page HTML en 200",
  "jamais de réponse",
  "erreur du code",
  "promesse refusée",
];
const KEPT_BROKEN = new Set([
  "coupé en douce",
  "page HTML en 200",
  "erreur du code",
  "promesse refusée",
]);
const LANGUAGE_FILE = /\/assets\/texts-/;
const SILENCE_MS = 24_000;
const NO_NETWORK = ["--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1"];

const problems = [];
const check = (name, ok, seen) => {
  console.log(`${ok ? "✓" : "✗"} ${name}${ok ? "" : ` — vu : ${JSON.stringify(seen)}`}`);
  if (!ok) problems.push(name);
};

const TEXTS = `[...(document.getElementById("root")?.querySelectorAll("h1,h2,button") ?? [])]
  .map((one) => one.textContent.trim())`;
const LOOK = `(() => {
  const root = document.getElementById("root");
  if ((root?.childElementCount ?? 0) === 0) return "vide";
  return root.querySelector('[data-testid="empty-page"]') === null ? "jeu" : "message";
})()`;
const RESERVE = `(async () => {
  const names = await caches.keys();
  const kept = await Promise.all(names.map(async (name) => (await (await caches.open(name)).keys()).length));
  return kept.reduce((all, one) => all + one, 0);
})()`;

async function until(page, wanted, ms = 9000) {
  let seen = null;
  for (const end = Date.now() + ms; Date.now() < end; await sleep(60)) {
    seen = await page.evaluate(LOOK).catch(() => null);
    if (seen === wanted) return seen;
  }
  return seen;
}

const save = async (page, name) => {
  if (OUT !== null) fs.writeFileSync(path.join(OUT, `${name}.jpg`), await page.shot(90));
};

async function visitor({ browser, site }, { size = PHONE, lang = "fr", before = null } = {}) {
  const page = await browser.page({ ...size, mobile: size.width < 700 });
  await page.call("Network.enable");
  await page.call("Emulation.setUserAgentOverride", {
    userAgent: await page.evaluate("navigator.userAgent"),
    acceptLanguage: DEVICE[lang],
  });
  await page.call("Storage.clearDataForOrigin", { origin: site.base, storageTypes: "all" });
  await page.call("Network.clearBrowserCache");
  if (before !== null) await page.before(before);
  page.opened = 0;
  page.on("Page.frameNavigated", ({ frame }) => {
    if (frame.parentId === undefined && frame.url.startsWith(site.base)) page.opened += 1;
  });
  return page;
}

const visit = (page, site) => page.call("Page.navigate", { url: `${site.base}/` });
const press = (page) =>
  page.call("Input.dispatchKeyEvent", {
    type: "keyDown",
    key: "Enter",
    code: "Enter",
    text: "\r",
    windowsVirtualKeyCode: 13,
  });

async function installed(scene) {
  const page = await visitor(scene);
  await visit(page, scene.site);
  await until(page, "jeu");
  await page.evaluate("navigator.serviceWorker.ready.then(() => true)");
  await sleep(500);
  await visit(page, scene.site);
  await until(page, "jeu");
  await sleep(1500);
  await page.evaluate(`localStorage.setItem("o27.essai-temoin", "gardé")`);
  page.opened = 0;
  return page;
}

const witness = (page) => page.evaluate(`localStorage.getItem("o27.essai-temoin")`);

async function faults(scene) {
  const { site } = scene;
  for (const [file, files] of Object.entries(FILES))
    for (const how of FAULTS) {
      const name = `${file}, ${how}`;
      const isMute = how === "jamais de réponse";
      const page = await visitor(scene);
      site.rules.fault = { files, how };
      await visit(page, site);
      const seen = await until(page, "message", isMute ? SILENCE_MS : 6000);
      check(`${name} : le message`, seen === "message", seen);
      const opened = page.opened;
      check(
        `${name} : ${isMute ? "aucune relance" : "une seule relance"}`,
        opened === (isMute ? 1 : 2),
        opened,
      );
      await sleep(1200);
      check(`${name} : aucune boucle`, page.opened === opened, page.opened);
      site.rules.fault = null;
      await press(page);
      const healed = await until(page, "jeu", 12_000);
      check(
        `${name} : « Réessayer » ouvre le jeu une fois le site réparé`,
        healed === "jeu",
        healed,
      );
      await page.close();
    }
}

async function passing(scene) {
  const { site } = scene;
  for (const [file, files] of Object.entries(FILES))
    for (const how of FAULTS.filter(
      (one) => one !== "jamais de réponse" && !KEPT_BROKEN.has(one),
    )) {
      const page = await visitor(scene);
      site.rules.fault = { files, how };
      page.on("Page.frameNavigated", () => {
        if (page.opened === 2) site.rules.fault = null;
      });
      await visit(page, site);
      const seen = await until(page, "jeu");
      check(`${file}, ${how}, une seule fois : le jeu s'ouvre seul`, seen === "jeu", seen);
      check(`${file}, ${how}, une seule fois : deux ouvertures`, page.opened === 2, page.opened);
      await sleep(1300);
      const mark = await page.evaluate(`sessionStorage.getItem("o27.ouverture-relancee.v1")`);
      check(`${file}, ${how}, une seule fois : la marque s'efface`, mark === "", mark);
      await page.close();
    }
}

async function reserve(scene) {
  for (const [file, files] of Object.entries(FILES)) {
    const page = await installed(scene);
    const before = await page.evaluate(RESERVE);
    await page.evaluate(`(async () => {
      const cache = await caches.open((await caches.keys())[0]);
      for (const request of await cache.keys())
        if (${String(files)}.test(new URL(request.url).pathname)) {
          const text = await (await cache.match(request)).text();
          const headers = { "Content-Type": "text/javascript" };
          await cache.put(request, new Response(text.slice(0, text.length >> 1), { headers }));
        }
    })()`);
    await page.call("Network.clearBrowserCache");
    await visit(page, scene.site);
    const seen = await until(page, "message", 6000);
    check(`réserve abîmée, ${file} : le message`, seen === "message", seen);
    await press(page);
    const healed = await until(page, "jeu", 12_000);
    check(`réserve abîmée, ${file} : « Réessayer » la répare`, healed === "jeu", healed);
    const after = await page.evaluate(RESERVE);
    check(`réserve abîmée, ${file} : rien d'autre n'est perdu`, after >= before, [before, after]);
    check(
      `réserve abîmée, ${file} : la partie est gardée`,
      (await witness(page)) === "gardé",
      null,
    );
    await visit(page, scene.site);
    const again = await until(page, "jeu");
    check(`réserve abîmée, ${file} : réparée pour de bon`, again === "jeu", again);
    await page.close();
  }
}

async function browserCache(scene) {
  const { site } = scene;
  for (const how of KEPT_BROKEN) {
    const page = await visitor(scene);
    await page.call("Network.setBypassServiceWorker", { bypass: true });
    site.rules.fault = { files: FILES["petit morceau"], how };
    await visit(page, site);
    await until(page, "message", 6000);
    site.rules.fault = null;
    await visit(page, site);
    const seen = await until(page, "message", 6000);
    check(`cache du navigateur, ${how} : encore abîmé, le message`, seen === "message", seen);
    await press(page);
    const healed = await until(page, "jeu", 12_000);
    check(`cache du navigateur, ${how} : « Réessayer » le répare`, healed === "jeu", healed);
    await page.close();
  }
}

async function offline(scene) {
  const { site } = scene;
  const page = await installed(scene);
  site.rules.down = true;
  await page.call("Network.clearBrowserCache");
  await visit(page, site);
  const alone = await until(page, "jeu");
  check("hors ligne, réserve entière : le jeu s'ouvre", alone === "jeu", alone);
  await page.evaluate(`(async () => {
    const cache = await caches.open((await caches.keys())[0]);
    for (const request of await cache.keys())
      if (${String(FILES["petit morceau"])}.test(new URL(request.url).pathname)) await cache.delete(request);
  })()`);
  const before = await page.evaluate(RESERVE);
  await page.call("Network.clearBrowserCache");
  await visit(page, site);
  const seen = await until(page, "message", 6000);
  check("hors ligne, un fichier manque : le message", seen === "message", seen);
  await press(page);
  await sleep(2500);
  const still = await until(page, "message", 3000);
  check("hors ligne, « Réessayer » : le message reste", still === "message", still);
  const after = await page.evaluate(RESERVE);
  check("hors ligne, « Réessayer » : la réserve reste entière", after === before, [before, after]);
  site.rules.down = false;
  await press(page);
  const healed = await until(page, "jeu", 12_000);
  check("le réseau revient, « Réessayer » : le jeu s'ouvre", healed === "jeu", healed);
  check("hors ligne : la partie est gardée", (await witness(page)) === "gardé", null);
  await page.close();

  const fresh = await visitor(scene);
  fresh.on("Page.frameNavigated", () => {
    if (fresh.opened === 1) site.rules.down = true;
  });
  await visit(fresh, site);
  const first = await until(fresh, "message", SILENCE_MS);
  check("première visite, réseau perdu en route : le message", first === "message", first);
  check("première visite, réseau perdu : aucune relance", fresh.opened === 1, fresh.opened);
  await press(fresh);
  await sleep(1500);
  const kept = await until(fresh, "message", 1000);
  check("première visite, toujours perdu : le message reste", kept === "message", kept);
  await fresh.close();
}

const GAPS = `new Promise((done) => setTimeout(() => {
  const ends = performance.getEntriesByType("resource").map((one) => one.responseEnd).sort((a, b) => a - b);
  done(Math.round(Math.max(...ends.map((end, i) => end - (ends[i - 1] ?? 0)))));
}, 0))`;

async function slow(scene) {
  for (const [speed, latency] of [
    [200_000, 300],
    [60_000, 800],
  ]) {
    const page = await visitor(scene);
    await page.call("Network.emulateNetworkConditions", {
      offline: false,
      latency,
      downloadThroughput: speed,
      uploadThroughput: speed,
    });
    const start = Date.now();
    await visit(page, scene.site);
    const seen = new Set();
    while (!seen.has("jeu") && Date.now() - start < 90_000) {
      seen.add(await page.evaluate(LOOK).catch(() => "vide"));
      await sleep(50);
    }
    const seconds = ((Date.now() - start) / 1000).toFixed(1);
    const name = `petit réseau, ${String(speed / 1000)} Ko/s`;
    check(`${name} : le jeu s'ouvre (${seconds} s)`, seen.has("jeu"), [...seen]);
    check(`${name} : jamais annoncé en panne`, !seen.has("message"), [...seen]);
    check(`${name} : jamais interrompu`, page.opened === 1, page.opened);
    console.log(
      `  plus long silence entre deux fichiers : ${String(await page.evaluate(GAPS))} ms`,
    );
    await page.close();
  }
}

async function late(scene) {
  const { site } = scene;
  const page = await visitor(scene);
  site.rules.held = FILES["petit morceau"];
  await visit(page, site);
  const seen = await until(page, "message", SILENCE_MS);
  check("fichier en retard : le message", seen === "message", seen);
  site.release();
  const arrived = await until(page, "jeu");
  check("fichier en retard : le jeu prend sa place", arrived === "jeu", arrived);
  check("fichier en retard : sans recharger", page.opened === 1, page.opened);
  await page.close();

  const mute = await visitor(scene);
  site.rules.held = LANGUAGE_FILE;
  await visit(mute, site);
  const spoken = await until(mute, "message", SILENCE_MS);
  check("les deux langues muettes : le message", spoken === "message", spoken);
  const own = await until(mute, "jeu", 12_000);
  check("les deux langues muettes : puis l'écran du jeu", own === "jeu", own);
  site.release();
  await mute.close();
}

async function normal(scene) {
  const page = await visitor(scene);
  await visit(page, scene.site);
  const seen = await until(page, "jeu");
  await sleep(1500);
  check("ouverture normale : le jeu", seen === "jeu" && page.opened === 1, [seen, page.opened]);
  const marks = await page.evaluate(
    `[sessionStorage, localStorage].flatMap((one) => Object.keys(one)).filter((key) => key.includes("ouverture"))`,
  );
  check("ouverture normale : aucune marque", marks.length === 0, marks);
  await page.close();
}

const REFUSED = `for (const name of ["localStorage", "sessionStorage"])
  Object.defineProperty(window, name, { get() { throw new DOMException("refus", "SecurityError"); } });`;
const FORGETFUL = `Storage.prototype.setItem = () => undefined;`;
const DAMAGED = `Storage.prototype.setItem.call(sessionStorage, "o27.ouverture-relancee.v1", "{abîmé");`;

async function memory(scene) {
  const { site } = scene;
  for (const [name, before] of [
    ["refusée", REFUSED],
    ["qui oublie", FORGETFUL],
    ["abîmée", DAMAGED],
  ]) {
    const page = await visitor(scene, { before });
    site.rules.fault = { files: ENTRY, how: "404" };
    await visit(page, site);
    const seen = await until(page, "message", 6000);
    await sleep(1500);
    check(`mémoire ${name} : le message`, seen === "message", seen);
    check(`mémoire ${name} : aucune relance`, page.opened === 1, page.opened);
    site.rules.fault = null;
    await page.close();
  }
}

const prints = (name) => {
  const html = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
  return [
    ...html.matchAll(new RegExp(`<${name}(?![^>]* src)[^>]*>([\\s\\S]*?)</${name}>`, "g")),
  ].map(([, body]) => `'sha256-${crypto.createHash("sha256").update(body).digest("base64")}'`);
};

async function policy(scene) {
  const { site } = scene;
  const page = await visitor(scene);
  const scripts = prints("script").join(" ");
  const styles = prints("style").join(" ");
  console.log(`  script-src 'self' ${scripts}\n  style-src 'self' ${styles}`);
  site.rules.policy = `default-src 'self'; script-src 'self' ${scripts}; style-src 'self' ${styles}`;
  site.rules.fault = { files: ENTRY, how: "404" };
  await visit(page, site);
  const seen = await until(page, "message", 6000);
  check("politique de contenu stricte : le message", seen === "message", seen);
  site.rules.fault = null;
  await press(page);
  const healed = await until(page, "jeu", 12_000);
  check("politique de contenu stricte : « Réessayer » ouvre le jeu", healed === "jeu", healed);
  await page.close();
}

const BOX = `(() => {
  const button = document.querySelector('[data-testid="empty-page"] button');
  if (button === null) return null;
  const { width, height, top, bottom } = button.getBoundingClientRect();
  return {
    tall: Math.min(width, height) >= 44,
    seen: top >= 0 && bottom <= innerHeight,
    still: document.documentElement.scrollWidth <= innerWidth,
    focus: document.activeElement === button,
    lang: document.documentElement.lang,
    alert: button.parentElement.getAttribute("role"),
  };
})()`;

async function looks(scene) {
  const { site } = scene;
  for (const size of SIZES)
    for (const lang of ["fr", "en"]) {
      const name = `${lang}-${String(size.width)}x${String(size.height)}`;
      const page = await visitor(scene, { size, lang });
      site.rules.fault = { files: ENTRY, how: "404" };
      await visit(page, site);
      await until(page, "message", 6000);
      await sleep(300);
      await save(page, `message-${name}`);
      const texts = await page.evaluate(TEXTS);
      check(`${name} : ses mots`, texts.join() === WORDS[lang].slice(0, 2).join(), texts);
      const box = await page.evaluate(BOX);
      const wanted = { tall: true, seen: true, still: true, focus: true, lang, alert: "alert" };
      check(`${name} : bouton, focus, langue`, JSON.stringify(box) === JSON.stringify(wanted), box);
      site.rules.held = /^\/$/;
      await page.tap('[data-testid="empty-page"] button');
      await sleep(400);
      await save(page, `attente-${name}`);
      const waiting = await page.evaluate(TEXTS);
      check(`${name} : l'attente se dit`, waiting[1] === WORDS[lang][2], waiting);
      site.rules.fault = null;
      site.release();
      const healed = await until(page, "jeu", 12_000);
      check(`${name} : un toucher suffit`, healed === "jeu", healed);
      await page.close();

      const bare = await visitor(scene, { size, lang });
      site.rules.held = /^\/assets\//;
      await visit(bare, site);
      const seen = await until(bare, "message", SILENCE_MS);
      check(`${name}, rien n'arrive, styles compris : le message`, seen === "message", seen);
      await sleep(300);
      const shot = await Promise.race([bare.shot(90), sleep(5000).then(() => null)]);
      check(
        `${name}, rien n'arrive : il se voit`,
        shot !== null && shot.length > 9000,
        shot?.length,
      );
      if (OUT !== null && shot !== null)
        fs.writeFileSync(path.join(OUT, `sans-styles-${name}.jpg`), shot);
      site.release();
      const styled = await until(bare, "jeu", 12_000);
      await sleep(500);
      const late = await bare.evaluate(
        `[...document.querySelectorAll('link[rel="stylesheet"]')].filter((one) => one.media === "print").length`,
      );
      check(
        `${name}, tout arrive enfin : le jeu, avec ses styles`,
        styled === "jeu" && late === 0,
        [styled, late],
      );
      await bare.close();
    }
}

const SCENES = {
  normal,
  pannes: faults,
  passagere: passing,
  reserve,
  cache: browserCache,
  "hors-ligne": offline,
  lent: slow,
  retard: late,
  memoire: memory,
  politique: policy,
  images: looks,
};

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  const site = await serveSite(DIST);
  const browser = await open(PORT, NO_NETWORK);
  try {
    for (const [name, play] of Object.entries(SCENES)) {
      if (ONLY !== "tout" && ONLY !== name) continue;
      Object.assign(site.rules, { held: null, down: false, fault: null, policy: null });
      await play({ browser, site });
    }
  } finally {
    await browser.close();
    site.close();
  }
  console.log(problems.length === 0 ? "Tout est bon." : `${String(problems.length)} écart(s).`);
  process.exit(problems.length === 0 ? 0 : 1);
}

void main();
