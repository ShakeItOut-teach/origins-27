const fs = require("node:fs");
const path = require("node:path");
const { sleep } = require("../video/navigateur.cjs");
const { PAGE, SLOTS, face, friend, makeStates, stub } = require("./amis-serveur.cjs");
const { alone, byId, shoot, touch } = require("./gestes.cjs");
const { DAY, WIDE } = require("./nom-serveur.cjs");
const { NO_TUTORIAL, load } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const ONLY = process.argv[4] ?? "";
const LANG = process.argv[5] ?? "fr";
const PORT = 9478;
const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
];
const NAME = "Vilain";
const SPECIES = "Lycocaris pelagica";

const reported = (id, name, more = {}) => ({
  ...{ id, name, species: SPECIES, now: name, former: [], reports: 1 },
  ...{ since: Date.now() - id * DAY, own: false, ...more },
});
const WAITING = [
  reported(3, NAME, { former: ["Velum", "Nacre"], reports: 12 }),
  reported(2, WIDE, { former: [WIDE.toLowerCase(), "Mirtal des Mers"], now: "Mirtal", reports: 4 }),
  reported(1, "Capitaine", { own: true }),
];

const SHEET = { open: ["tab-season"], row: 0 };
const sends = (word, more = {}) => ({ ...SHEET, word, press: ["report-name-send"], ...more });
const GUARD = { guardian: true, open: ["account-open", "account-tab-settings", "menu-names"] };
const LINK = ["report-name-send"];

const SCENES = {
  "fiche-lien": { ...SHEET, has: LINK, says: /Signaler ce nom/ },
  "fiche-sans-nom": { ...SHEET, plain: true, misses: ["report-name"] },
  "fiche-d-un-ami": {
    open: ["account-open", "account-tab-friends", "friends-all", "friend-row-1"],
    ...{ friends: true, has: LINK },
  },
  "ami-envoye": {
    open: ["account-open", "account-tab-friends", "friends-all", "friend-row-1"],
    ...{ friends: true, press: ["report-name-send"], misses: LINK },
    ...{ says: /Nom signalé/, gone: true, still: true },
  },
  "page-legale": {
    open: ["account-open", "account-tab-settings", "menu-legal"],
    ...{ title: /^(Les noms signalés|Reported names)$/, says: /Les noms signalés/ },
  },
  envoi: sends("attente", { has: LINK, says: /Signaler ce nom…/ }),
  envoye: sends("done", { misses: LINK, says: /Nom signalé/, gone: true, still: true }),
  "envoye-puis-classement": sends("done", { gone: true, after: ["glyph-close"] }),
  panne: sends("panne", { has: LINK, says: /pas parti/, still: true }),
  "refus-limite": sends("limit", { has: LINK, says: /Au plus 10 noms en 24 heures/, still: true }),
  "refus-trop-de-demandes": sends("trop", { has: LINK, says: /Trop de demandes/, still: true }),
  "refus-nom-change": sends("gone", { misses: LINK, says: /ne porte plus ce nom/, still: true }),
  recharge: { ...SHEET, knows: true, gone: true, misses: ["report-name"] },
  "profil-nom-retire": {
    ...{ open: ["account-open"], withdrawn: true, says: /Votre nom a été retiré/ },
    has: ["name-edit"],
  },
  "gardien-menu": {
    ...{ guardian: true, open: ["account-open", "account-tab-settings"], show: "menu-names" },
    has: ["menu-names-count"],
  },
  "gardien-vide": { ...GUARD, waiting: [], has: ["names-empty"] },
  "gardien-noms": { ...GUARD, says: /Signalé par 12 joueurs/ },
  "gardien-son-nom": { ...GUARD, show: "names-own", has: ["names-own"] },
  "gardien-retirer": {
    ...{ ...GUARD, press: ["names-withdraw"], says: /Personne ne pourra plus le prendre/ },
    has: ["names-confirm", "names-back"],
  },
  "gardien-retire": { ...GUARD, press: ["names-withdraw", "names-confirm"], left: 2 },
  "gardien-garder": {
    ...{ ...GUARD, press: ["names-keep"], says: /Il restera, même signalé encore/ },
    has: ["names-confirm", "names-back"],
  },
  "gardien-attente": {
    ...{ ...GUARD, word: "attente", press: ["names-withdraw", "names-confirm"] },
    says: /Retirer ce nom…/,
  },
  "gardien-garde": { ...GUARD, press: ["names-keep", "names-confirm"], left: 2 },
  "gardien-deja-retire": {
    ...GUARD,
    word: "withdrawn",
    press: ["names-keep", "names-confirm"],
    left: 2,
  },
  "gardien-trop": {
    ...{ ...GUARD, word: "trop", press: ["names-keep", "names-confirm"] },
    ...{ has: ["names-failed"], says: /Trop de demandes/ },
  },
  "gardien-non-lu": {
    ...{ ...GUARD, word: "non-lu", has: ["names-retry"] },
    says: /Pas de réponse du serveur/,
  },
  "gardien-panne": {
    ...GUARD,
    word: "panne",
    press: ["names-keep", "names-confirm"],
    has: ["names-failed"],
  },
  "joueur-sans-entree": {
    ...{ open: ["account-open", "account-tab-settings"] },
    misses: ["menu-names", "menu-cheat"],
  },
};

const server = (scene) => `(() => {
  const real = window.fetch.bind(window);
  const world = ${JSON.stringify(scene)};
  const json = (body, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));
  const cut = { attente: () => new Promise(() => undefined), panne: () => json({}, 500), trop: () => json({}, 429) };
  const answers = {
    stats: () => json({}, 403),
    triche: () => (world.guardian ? json({ signalements: [], marquesDuJour: 0 }) : json({}, 403)),
    noms: (body) => {
      const id = body.garder ?? body.retirer;
      if (!world.guardian) return json({}, 403);
      if (id === undefined)
        return world.word === "non-lu" ? json({}, 500) : json({ names: world.waiting });
      if (cut[world.word]) return cut[world.word]();
      world.waiting = world.waiting.filter((one) => one.id !== id);
      return json({ names: world.waiting, decided: world.word });
    },
    nom: (body) => {
      if (!("signaler" in body))
        return json({ status: "done", name: null, nextAt: null, ...(world.withdrawn ? { withdrawn: true } : {}) });
      if (cut[world.word]) return cut[world.word]();
      return json({ status: "done", reported: world.word, species: world.word === "done" ? "${SPECIES}" : null });
    },
  };
  window.fetch = (input, init) => {
    const path = /jeu\\/(\\w+)$/.exec(String(input?.url ?? input))?.[1];
    return answers[path] ? answers[path](init?.body ? JSON.parse(init.body) : {}) : real(input, init);
  };
})();`;

const problems = `(() => {
  const found = [];
  if (document.documentElement.scrollWidth > innerWidth) found.push("la page déborde");
  const root = [...document.querySelectorAll(".sheet")].at(-1) ?? document.querySelector("main");
  for (const one of root.querySelectorAll("button, p, h2, h3")) {
    const box = one.getBoundingClientRect();
    if (box.width === 0) continue;
    const id = one.dataset.testid ?? one.className;
    if (/^(counter-|cut-target-|page-title)/.test(id)) continue;
    if (box.right > innerWidth + 0.5 || box.left < -0.5) found.push(id + " sort de l'écran");
    if (one.tagName === "BUTTON" && box.height < 43.5) found.push(id + " : " + String(box.height));
    const lines = document.createRange();
    lines.selectNodeContents(one);
    if (one.matches(".names-actions > button") && lines.getBoundingClientRect().height > 30)
      found.push(id + " sur deux lignes");
    if (one.scrollWidth > one.clientWidth + 1 && !one.classList.contains("voice-only")) found.push(id + " coupé");
  }
  return found;
})()`;

const places = `(() => Object.fromEntries(
  ["player-face", "player-map", "report-name"].map((id) => {
    const sheet = [...document.querySelectorAll(".sheet")].at(-1);
    return [id, sheet?.querySelector('[data-testid="' + id + '"]')?.getBoundingClientRect().top ?? null];
  }),
))()`;

function named(visit, { plain = false }) {
  const { state } = visit;
  const cards = state.crowd.cards.map((card, index) =>
    index > 0 || plain ? card : { ...card, name: NAME, species: SPECIES },
  );
  return { ...visit, state: { ...state, crowd: { ...state.crowd, cards } } };
}

async function play(page, scene, visit) {
  await page.call("Network.enable");
  await page.call("Network.setBlockedURLs", { urls: ["*supabase.co*", "*origins27.com*"] });
  const friends =
    scene.friends === true
      ? [{ ...friend(0), ...face(0), name: NAME, slot: SLOTS[0], zone: 0 }]
      : [];
  await page.before(
    stub({
      ...{ lang: LANG, visit, page: { ...PAGE, friends }, word: null, local: NO_TUTORIAL },
      told: scene.knows === true ? { reportedNames: [{ name: NAME, species: SPECIES }] } : {},
    }),
  );
  const { word = "done", waiting = WAITING, guardian = false, withdrawn = false } = scene;
  await page.before(server({ word, waiting, guardian, withdrawn }));
  await load(page, `${BASE}/`);
  await sleep(2500);
  for (const id of scene.open) await touch(page, byId(id));
  if (scene.row !== undefined) await touch(page, byId("ranking-open"), scene.row);
  if (scene.show !== undefined)
    await page.evaluate(
      `document.querySelector('${byId(scene.show)}').scrollIntoView({ block: "center" })`,
    );
  if (scene.title !== undefined)
    await page.evaluate(
      `[...document.querySelectorAll("h3")].find((one) => ${String(scene.title)}.test(one.textContent)).scrollIntoView({ block: "start" })`,
    );
  if (scene.still === true) {
    await page.evaluate(
      `document.querySelector('${byId(scene.press[0])}').scrollIntoView({ block: "center" })`,
    );
    await sleep(300);
  }
  const before = await page.evaluate(places);
  for (const id of scene.press ?? []) await touch(page, byId(id));
  if (scene.row !== undefined && scene.press === undefined)
    await page.evaluate(
      `document.querySelector('${byId("report-name")}')?.scrollIntoView({ block: "end" })`,
    );
  await sleep(300);
  const after = await page.evaluate(places);
  for (const id of scene.after ?? []) await touch(page, byId(id));
  const moved = Object.keys(before).some((id) => before[id] !== after[id]);
  return scene.still === true && moved
    ? [`la fiche bouge : ${JSON.stringify(before)} puis ${JSON.stringify(after)}`]
    : [];
}

async function check(page, scene) {
  const found = await page.evaluate(problems);
  const text = await page.evaluate("document.body.innerText");
  const count = (id) => page.evaluate(`document.querySelectorAll('${byId(id)}').length`);
  if (LANG === "fr" && scene.says !== undefined && !scene.says.test(text))
    found.push(`absent : ${scene.says}`);
  if (scene.gone === true && text.includes(NAME)) found.push("le nom signalé se voit encore");
  if (scene.left !== undefined && (await count("names-one")) !== scene.left)
    found.push(`${String(await count("names-one"))} noms restent`);
  for (const id of scene.has ?? []) if ((await count(id)) === 0) found.push(`${id} manque`);
  for (const id of scene.misses ?? []) if ((await count(id)) > 0) found.push(`${id} est là`);
  return found;
}

async function main() {
  const states = await makeStates();
  const wanted = Object.keys(SCENES).filter((name) => new RegExp(ONLY).test(name));
  const visits = new Map(
    wanted.map((name) => [name, named(states.build(SCENES[name].tier ?? 9), SCENES[name])]),
  );
  await states.close();
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let wrong = 0;
  await alone(PORT, async (browser) => {
    for (const name of wanted)
      for (const size of SIZES) {
        const mobile = size.width < 600;
        const page = await browser.page({ ...size, scale: mobile ? 2 : 1, mobile });
        const moved = await play(page, SCENES[name], visits.get(name));
        const found = [...moved, ...(await check(page, SCENES[name]))];
        await shoot(page, OUT === null ? null : path.resolve(OUT), size, `${LANG}-${name}`);
        if (found.length > 0) console.log(`${name} ${String(size.width)} : ${found.join(" ; ")}`);
        wrong += found.length;
        await page.close();
      }
  });
  console.log(`${String(wanted.length)} états, ${String(wrong)} écart(s)`);
  process.exit(wrong === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
