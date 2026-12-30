const fs = require("node:fs");
const path = require("node:path");
const { sleep } = require("../video/navigateur.cjs");
const { PAGE, SLOTS, face, friend, makeStates, stub } = require("./amis-serveur.cjs");
const { alone, byId, keyboard, shoot, touch } = require("./gestes.cjs");
const { DAY, WIDE, names, wearing, wide } = require("./nom-serveur.cjs");
const { NO_TUTORIAL, load } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const ONLY = process.argv[4] ?? "";
const LANG = process.argv[5] ?? "fr";
const PORT = 9473;
const SIZES = [
  { width: 320, height: 568, keys: 253 },
  { width: 375, height: 812, keys: 336 },
  { width: 1280, height: 800, keys: 0 },
];

const OPEN = ["account-open"];
const writes = (typed, more = {}) => ({ press: ["name-edit"], typed, ...more });
const sends = (word, more = {}) =>
  writes("Mirtal", { word, sends: true, keeps: "Mirtal", ...more });
const CHOSEN = '[data-testid^="portrait-choice-"][aria-pressed="true"]';
const OTHER_PARTY = "une-autre-partie";
const HELD = { wears: "Mirtal", name: "Mirtal", nextIn: 2.5 * DAY };

const SCENES = {
  "sans-nom": { italic: true, has: ["name-edit"] },
  "avant-le-palier-4": { tier: 3, misses: ["name-head", "name-edit"] },
  "ecrire-vide": writes("", { says: /Tout le monde le verra. Un changement par semaine./ }),
  ecrire: writes("Mirtal", { says: /6\s\/\s16/, misses: ["portrait-grid"] }),
  "frappe-trop-court": writes("Mi", { says: /au moins 3 caractères/ }),
  "refus-trop-court": writes("Mi", { sends: true, keeps: "Mi", says: /au moins 3 caractères/ }),
  "refus-trop-long": writes("Mirtal des Abysses", { says: /16 caractères au plus/ }),
  "refus-caractere": writes("Mirtal!", { says: /Lettres, chiffres, espace/ }),
  "refus-lettres": writes("1234", { sends: true, keeps: "1234", says: /au moins deux lettres/ }),
  "refus-reserve": sends("reserved", { typed: "Gardien 27", keeps: "Gardien 27", says: /équipe/ }),
  "refus-latin": sends("latin", { typed: "Kane", keeps: "Kane", says: /organisme du jeu/ }),
  "refus-insulte": sends("insult", { says: /pas permis/ }),
  "refus-pris": sends("taken", { says: /déjà pris/ }),
  "refus-trop-tot": sends("tooSoon", {
    nextIn: null,
    soon: true,
    says: /Prochain changement dans/,
  }),
  "refus-sanction": sends("sanctioned", { says: /avertissement/ }),
  "refus-trop-de-demandes": sends("trop", { says: /Trop de demandes/ }),
  attente: sends("attente", { says: /Choisir ce nom…/ }),
  panne: sends("panne", { says: /pas confirmé/ }),
  "reponse-perdue": sends("perdue", { keeps: undefined, says: /Nom changé/ }),
  change: sends("done", { keeps: undefined, says: /Nom changé/, misses: ["name-edit"] }),
  semaine: { ...HELD, says: /Prochain changement dans 3 j/, misses: ["name-edit"] },
  "nouveau-changement": { ...HELD, nextIn: null, has: ["name-edit"] },
  "lecture-en-panne": { read: "panne", says: /n’a pas répondu/, has: ["name-retry"] },
  "lecture-en-attente": { read: "attente", says: /Un instant…/, misses: ["name-edit"] },
  "panne-apres-une-figure": {
    ...{ read: "panne", press: [CHOSEN], says: /n’a pas répondu/, has: ["name-retry"] },
  },
  eau: { ...HELD, press: ["portrait-part-water"], has: ["name-head"] },
  contour: { ...HELD, press: ["portrait-part-outline"], has: ["name-head"] },
  "toucher-le-nom": { ...HELD, nextIn: null, presses: ".name-own", has: ["name-form"] },
  "toucher-le-nom-la-semaine": { ...HELD, presses: ".name-own", misses: ["name-form"] },
  "retour-pendant-l-envoi": writes("Mirtal", {
    ...{ word: "attente", sends: true, back: true },
    ...{ says: /Un instant…/, has: ["account"], misses: ["name-edit"], focus: "name-head" },
  }),
  "retour-puis-refus": writes("Mirtal", {
    ...{ word: "taken", slow: 2500, sends: true, back: true, rest: 2500 },
    ...{ says: /Mirtal\s+Ce nom est déjà pris/, has: ["name-edit"] },
  }),
  "ferme-pendant-l-envoi": writes("Mirtal", {
    ...{ word: "attente", sends: true, after: ["glyph-close", "account-open"] },
    ...{ says: /Un instant…/, misses: ["name-edit"] },
  }),
  "ferme-puis-refus": writes(WIDE, {
    ...{ word: "taken", slow: 3000, sends: true, after: ["glyph-close", "account-open"] },
    ...{ rest: 2500, says: /Ce nom est déjà pris/, has: ["name-edit"] },
  }),
  "nom-large": { ...HELD, wears: WIDE, name: WIDE },
  "echap-annule": writes("Mirtal", {
    escape: true,
    has: ["account", "name-edit"],
    focus: "name-edit",
  }),
  "echap-depuis-un-onglet": writes("Mirtal", {
    ...{ aside: "account-tab-settings", escape: true, has: ["account", "name-edit"] },
  }),
  "recharger-en-ecrivant": writes("Mirtal", { reload: true, misses: ["name-form"] }),
  "retour-annule": writes("Mirtal", {
    back: true,
    has: ["account", "name-edit"],
    focus: "name-edit",
  }),
  "annuler-rend-le-focus": writes("Mirtal", {
    ...{ after: ["name-cancel"], has: ["name-edit"], focus: "name-edit" },
  }),
  "autre-partie-champ-ouvert": writes("Mirtal", {
    ...{ after: [OTHER_PARTY], misses: ["name-form"], has: ["account", "name-edit"] },
    ...{ focus: "name-head", silent: true },
  }),
  "autre-partie-pendant-l-envoi": writes("Mirtal", {
    ...{ word: "taken", slow: 3000, sends: true, after: [OTHER_PARTY], rest: 2500 },
    ...{ misses: ["name-form"], has: ["name-edit"], hides: /déjà pris|Un instant/ },
  }),
  "autre-partie-la-semaine": {
    ...{ ...HELD, wears: undefined, press: [OTHER_PARTY] },
    ...{ has: ["name-edit"], hides: /Prochain changement/ },
  },
  "fiche-d-un-autre": {
    ...{ open: ["tab-season"], row: 0, others: "Mirtal", says: /Lycocaris pelagica/ },
  },
  "fiche-nom-large": { open: ["tab-season"], row: 0, others: WIDE },
  "carte-noms-larges": {
    open: ["tab-map", "cut-you", "zoom-in", "zoom-in"],
    others: WIDE,
    labels: true,
  },
  "classement-noms-larges": { open: ["tab-season"], others: WIDE },
  "fiche-d-un-ami": {
    ...{ open: ["account-open", "account-tab-friends", "friends-all", "friend-row-1"] },
    ...{ others: "Mirtal", friends: true, says: /Lycocaris pelagica/ },
  },
};

const problems = `(() => {
  const found = [];
  if (document.documentElement.scrollWidth > innerWidth) found.push("la page déborde");
  const root = [...document.querySelectorAll(".sheet")].at(-1) ?? document.querySelector("main");
  for (const one of root.querySelectorAll("button, p, h2, h3, input")) {
    const box = one.getBoundingClientRect();
    if (box.width === 0) continue;
    const id = one.dataset.testid ?? one.className;
    if (/^(counter|cut-target)-/.test(id)) continue;
    if (box.right > innerWidth + 0.5 || box.left < -0.5) found.push(id + " sort de l'écran");
    if (one.tagName === "BUTTON" && box.height < 43.5) found.push(id + " : " + String(box.height));
    if (one.tagName === "BUTTON" && one.scrollWidth > one.clientWidth + 1) found.push(id + " coupé");
  }
  const edge = innerHeight - (document.querySelector("#essai-clavier")?.offsetHeight ?? 0);
  for (const id of ["name-input", "name-said", "name-cancel", "name-choose"]) {
    const box = document.querySelector('[data-testid="' + id + '"]')?.getBoundingClientRect();
    if (box && (box.bottom > edge || box.top < 0)) found.push(id + " sous le clavier");
  }
  return found;
})()`;

const state = `(() => {
  const own = document.querySelector(".name-own");
  return {
    typed: document.querySelector('[data-testid="name-input"]')?.value ?? null,
    italic: own === null ? null : getComputedStyle(own).fontStyle === "italic",
    focus: document.activeElement?.dataset.testid ?? null,
    top: document.querySelector('[data-testid="name-choose"]')?.getBoundingClientRect().top ?? null,
  };
})()`;

async function reload(page) {
  const entry = "[navigation.currentEntry.index, history.state]";
  const [writing, held] = await page.evaluate(entry);
  await page.evaluate("void setTimeout(() => location.reload(), 0)");
  await sleep(4000);
  const [index, mark] = await page.evaluate(entry);
  return held !== null && index === writing && mark === held
    ? []
    : ["les entrées changent après rechargement"];
}

async function touchThrough(page, selector) {
  await page.evaluate(`(() => {
    const box = document.querySelector('${selector}').getBoundingClientRect();
    document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
      .closest("button")?.click();
  })()`);
  await sleep(700);
}

async function press(page, id) {
  if (id !== OTHER_PARTY) return touch(page, id.startsWith("[") ? id : byId(id));
  await page.evaluate(`Object.assign(__nom, { seed: 987654, name: null, nextIn: null });
    document.dispatchEvent(new Event("visibilitychange"))`);
  return sleep(1500);
}

async function write(page, scene, size) {
  if (size.keys > 0) await keyboard(page, size.keys);
  const before = await page.evaluate(state);
  if (scene.typed !== "") await page.call("Input.insertText", { text: scene.typed });
  await sleep(300);
  if (scene.soon === true) await page.evaluate(`__nom.nextIn = ${String(2.5 * DAY)}`);
  if (scene.sends === true) await touch(page, byId("name-choose"));
  if (scene.aside !== undefined)
    await page.evaluate(`document.querySelector('${byId(scene.aside)}').focus()`);
  if (scene.escape === true)
    for (const type of ["keyDown", "keyUp"])
      await page.call("Input.dispatchKeyEvent", {
        type,
        key: "Escape",
        code: "Escape",
        windowsVirtualKeyCode: 27,
      });
  if (scene.back === true) await page.evaluate("history.back()");
  for (const id of scene.after ?? []) await press(page, id);
  if (scene.reload === true) return reload(page);
  await sleep(500 + (scene.rest ?? 0));
  const after = await page.evaluate(state);
  if (after.top === null && size.keys > 0) await keyboard(page, 0);
  return after.top === null || before.top === null || before.top === after.top
    ? []
    : [`« Choisir ce nom » bouge : ${String(before.top)} puis ${String(after.top)}`];
}

async function play(page, scene, visit, size) {
  await page.call("Network.enable");
  await page.call("Network.setBlockedURLs", { urls: ["*supabase.co*", "*origins27.com*"] });
  const friends =
    scene.friends === true ? [{ ...friend(0), ...face(0), slot: SLOTS[0], zone: 0 }] : [];
  await page.before(
    stub({
      lang: LANG,
      visit,
      page: { ...PAGE, friends },
      word: null,
      local: NO_TUTORIAL,
      told: {},
    }),
  );
  const { name = null, nextIn = null, word = "done", read = "done", slow = 0 } = scene;
  await page.before(names({ name, nextIn, word, read, slow }));
  await load(page, `${BASE}/`);
  await sleep(2500);
  for (const id of scene.open ?? OPEN) await touch(page, byId(id));
  if (scene.row !== undefined) await touch(page, byId("ranking-open"), scene.row);
  for (const id of scene.press ?? []) await press(page, id);
  if (scene.presses !== undefined) await touchThrough(page, scene.presses);
  if (scene.labels === true)
    await page.evaluate(
      `for (const one of document.querySelectorAll(".map-spot:not(.is-near) .map-label")) one.textContent = "${WIDE}"`,
    );
  return scene.typed === undefined ? [] : write(page, scene, size);
}

async function check(page, scene) {
  const found = await page.evaluate(problems);
  const text = await page.evaluate("document.body.innerText");
  const now = await page.evaluate(state);
  const has = (id) => page.evaluate(`document.querySelector('${byId(id)}') !== null`);
  if (LANG === "fr" && scene.says !== undefined && !scene.says.test(text))
    found.push(`absent : ${scene.says}`);
  if (scene.hides?.test(text)) found.push(`encore là : ${scene.hides}`);
  if (scene.silent === true && (await page.evaluate('__noms.some((one) => "choisir" in one)')))
    found.push("un nom est parti");
  for (const id of scene.has ?? []) if (!(await has(id))) found.push(`${id} manque`);
  for (const id of scene.misses ?? []) if (await has(id)) found.push(`${id} est là`);
  if (scene.keeps !== undefined && now.typed !== scene.keeps)
    found.push(`le nom tapé est perdu : ${String(now.typed)}`);
  if (scene.focus !== undefined && now.focus !== scene.focus)
    found.push(`focus sur ${String(now.focus)}`);
  if (scene.italic !== undefined && now.italic !== scene.italic) found.push("italique");
  if (scene.wears !== undefined && now.typed === null && now.italic !== false)
    found.push("un nom choisi en italique");
  return found;
}

async function main() {
  const server = await makeStates();
  const built = new Map();
  const visitOf = ({ tier = 9, wears, others }) => {
    if (!built.has(tier)) built.set(tier, server.build(tier));
    const visit = others === undefined ? built.get(tier) : wide(built.get(tier), others);
    return wears === undefined ? visit : wearing(visit, wears);
  };
  const names = Object.keys(SCENES).filter((name) => new RegExp(ONLY).test(name));
  const visits = new Map(names.map((name) => [name, visitOf(SCENES[name])]));
  await server.close();
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let wrong = 0;
  await alone(PORT, async (browser) => {
    for (const name of names)
      for (const size of SIZES) {
        const mobile = size.width < 600;
        const page = await browser.page({ ...size, scale: mobile ? 2 : 1, mobile });
        const scene = SCENES[name];
        const moved = await play(page, scene, visits.get(name), size);
        const found = [...moved, ...(await check(page, scene))];
        await shoot(page, OUT === null ? null : path.resolve(OUT), size, `${LANG}-${name}`);
        if (found.length > 0) console.log(`${name} ${String(size.width)} : ${found.join(" ; ")}`);
        wrong += found.length;
        await page.close();
      }
  });
  console.log(`${String(names.length)} états, ${String(wrong)} écart(s)`);
  process.exit(wrong === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
