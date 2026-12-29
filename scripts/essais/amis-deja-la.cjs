const fs = require("node:fs");
const path = require("node:path");
const { sleep } = require("../video/navigateur.cjs");
const { LONG, PAGE, SLOTS, asker, face, friend, makeStates, stub } = require("./amis-serveur.cjs");
const { alone, byId, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, load } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const ONLY = process.argv[4] ?? "";
const LANG = process.argv[5] ?? "fr";
const PORT = 9471;
const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
];

const CHEST_SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 1280, height: 800 },
];

const THIRTY = Array.from({ length: 30 }, (_, id) => friend(id));
const FROM_HER = { ...PAGE, requests: [asker(1)] };
const mine = { ...friend(0), slot: SLOTS[0], zone: 0 };
const asks = (word, after) => ({ row: 0, press: ["friend-ask"], word: { asked: word }, after });
const replies = (word, act, after = PAGE) => ({
  ...{ row: 1, page: FROM_HER, press: [`friend-${act}`], word: { answered: word }, after },
});
const tab = (requests, more = {}) => ({
  ...{ row: null, page: { ...PAGE, requests }, open: ["account-open", "account-tab-friends"] },
  ...more,
});

const HIS = { ...PAGE, friends: [mine] };
const ends = (press, more) => ({ row: 0, page: HIS, press, grows: true, ...more });

const link = (host, more) => ({ row: null, open: [], address: "/?ami=K7PM2Q", host, ...more });

const chest = (gives, count, more) => ({
  ...{ row: null, page: { ...PAGE, counted: 1, paid: 1, chests: count } },
  ...{ open: ["account-open", "account-tab-friends"], press: ["friends-take"] },
  ...{ chests: { count, gives }, sizes: CHEST_SIZES, ...more },
});

const SCENES = {
  "rien-demande": { row: 0, says: /Demander en ami|Ask to be friends/ },
  "avant-la-carte": tab([asker(1)], {
    ...{ tier: 4, told: 1, press: ["friend-request-40"] },
    ...{ says: /Accepter/, misses: "player-map" },
  }),
  "avant-le-palier-4": tab([asker(1)], {
    ...{ tier: 3, told: 1, open: ["account-open"] },
    ...{ misses: "account-tab-friends", dark: ["account-waits"] },
  }),
  simule: { row: 5, misses: "friend-action" },
  chargement: { row: 0, page: "attente", says: /Un instant/ },
  "attente-demander": { ...asks("sent"), word: "attente", says: /Demander en ami…/ },
  envoyee: { ...asks("sent", { ...PAGE, sent: [SLOTS[0]] }), says: /Demande envoyée/ },
  "panne-demander": { ...asks("sent"), word: "panne", says: /n’a pas répondu/ },
  limite: { ...asks("limit"), says: /Au plus 10 demandes en 7 jours/ },
  "autre-sans-place": { ...asks("theyAreFull"), row: 1, says: /plus de place/ },
  parti: { ...asks("nobody"), says: /plus dans votre océan/ },
  "trente-amis": { row: 0, page: { ...PAGE, friends: THIRTY }, says: /Vous avez 30 amis/ },
  "autre-trop-jeune": { ...asks("tooYoung"), says: /encore jeune/ },
  inconnu: { row: 0, page: { ...PAGE, requests: null, sent: null }, says: /Réessayer/ },
  "panne-page": { row: 0, page: "panne", says: /Réessayer/ },
  "attente-reessayer": {
    ...{ row: 0, page: "panne", next: "attente", press: ["friend-retry"] },
    says: /Réessayer…/,
  },
  "echec-reessayer": { row: 0, page: "panne", press: ["friend-retry"], says: /n’a pas répondu/ },
  "deja-amis": { row: 0, page: HIS, says: /Ne plus être amis/ },
  "fin-question": ends(["friend-end"], { says: /Rester amis/ }),
  "fin-attente": ends(["friend-end", "friend-end-confirm"], {
    word: "attente",
    says: /Ne plus être amis…/,
  }),
  "fin-panne": ends(["friend-end", "friend-end-confirm"], {
    ...{ word: "panne", says: /n’a pas répondu/ },
  }),
  "fin-faite": ends(["friend-end", "friend-end-confirm"], {
    ...{ word: { status: "done" }, misses: "player-map" },
  }),
  recue: { row: 1, page: FROM_HER, says: /vous demande en ami/ },
  "recue-trente-amis": { row: 1, page: { ...FROM_HER, friends: THIRTY }, says: /30 amis/ },
  "attente-accepter": { ...replies("friend", "accept"), word: "attente", says: /Accepter…/ },
  "panne-accepter": { ...replies("friend", "accept"), word: "panne", says: /n’a pas répondu/ },
  "accepter-sans-place": { ...replies("theyAreFull", "accept", FROM_HER), says: /plus de place/ },
  accepte: { ...replies("friend", "accept"), says: /est votre ami/ },
  refuse: { ...replies("refused", "refuse"), says: /Demande refusée/ },
  "effacee-entre-temps": { ...replies("none", "accept"), says: /n’existe plus/ },
  "point-1-ma-partie": { ...tab([asker(1)]), open: [], told: 1, dots: ["account-waits"] },
  "point-2-onglet-amis": { ...tab([asker(1)]), open: ["account-open"], told: 1 },
  "point-3-la-demande": { ...tab([asker(1), asker(0)]), told: 2, dots: ["friend-requests"] },
  "point-eteint": {
    ...tab([asker(1)], { told: 1, press: ["friend-request-40", "friends-back"] }),
    dark: ["account-waits", "friend-requests"],
  },
  "demande-depuis-l-onglet": tab([asker(1)], { told: 1, press: ["friend-request-40"] }),
  "trois-demandes": tab([asker(1), asker(0), asker(2)], { told: 3 }),
  "cinq-demandes": tab([1, 0, 2, 3, 4].map(asker), { told: 5 }),
  "liste-des-demandes": tab([1, 0, 2, 3, 4].map(asker), {
    told: 5,
    press: ["friend-requests-all"],
  }),
  "demandes-inconnues": tab(null),
  "demandes-attente-reessayer": tab(null, {
    ...{ next: "attente", press: ["friend-requests-retry"], says: /Réessayer…/ },
  }),
  "lien-meme-ocean": link({ ...face(1), slot: SLOTS[1] }, { says: /Demander en ami/ }),
  "lien-autre-ocean": link({ ...face(1), otherOcean: true }, { says: /Joue dans un autre océan/ }),
  "lien-panne": link("panne", { says: /n’a pas répondu/ }),
  "lien-attente-reessayer": link("panne", {
    ...{ next: "attente", press: ["friend-link-retry"], says: /Réessayer…/ },
  }),
  "lien-rien-a-dire": link(face(1), { misses: "friend-link-other" }),
  "lien-nouveau-venu": link(face(1), {
    tier: 1,
    created: true,
    says: /vous attend dans son océan/,
  }),
  "coffre-heros-inconnu": chest("cells", 3, { says: /Essences/, plate: { hidden: true } }),
  "coffre-heros-gagne": chest("hero", 3, { says: /Héros débloqué/, plate: { hidden: false } }),
  "coffre-bilan": chest("cells", 2, { ends: true }),
};

const problems = `(() => {
  const found = [];
  if (document.documentElement.scrollWidth > innerWidth) found.push("la page déborde");
  const sheet = [...document.querySelectorAll(".sheet")].at(-1);
  for (const one of sheet?.querySelectorAll("button, p, h2, h3") ?? []) {
    const box = one.getBoundingClientRect();
    if (box.width === 0) continue;
    const id = one.dataset.testid ?? one.className;
    if (box.right > innerWidth + 0.5 || box.left < -0.5) found.push(id + " sort de l'écran");
    if (one.tagName === "BUTTON" && box.height < 43.5) found.push(id + " : " + String(box.height));
    if (one.tagName === "BUTTON" && one.scrollWidth > one.clientWidth + 1) found.push(id + " coupé");
  }
  return found;
})()`;

const area = `(() => {
  const area = document.querySelector('[data-testid="friend-action"]');
  const map = document.querySelector('[data-testid="player-map"]');
  const top = (one) => one && Math.round(one.getBoundingClientRect().top);
  return area && [top(area), Math.round(area.offsetHeight), top(map)].join(" ");
})()`;

const openedChest = `new Promise((done, stop) => {
  const late = Date.now() + 15_000;
  const look = () => {
    if (document.querySelector('[data-testid="capsule-scene"][data-calm="true"]') !== null) done(true);
    else if (Date.now() > late) stop(new Error("le coffre ne s'ouvre pas"));
    else setTimeout(look, 50);
  };
  look();
})`;

const isHidden = `(image) => {
  const { filter } = getComputedStyle(image);
  return /brightness\\(0\\)/.test(filter) && /blur\\([^0]/.test(filter);
}`;

const summary = `(() => {
  const isHidden = ${isHidden};
  const middle = (one) => { const b = one.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const medals = [...document.querySelectorAll('[data-testid="capsule-summary"] li.is-toFind .hero-medal')];
  if (medals.length === 0) return ["aucun héros à découvrir au bilan"];
  return medals.flatMap((medal) => {
    const [x, y] = middle(medal);
    const [lockX, lockY] = middle(medal.querySelector('[data-testid="hero-lock"] svg'));
    return [
      ...(isHidden(medal.querySelector("img")) ? [] : ["médaillon net au bilan"]),
      ...(Math.hypot(lockX - x, lockY - y) > 1 ? ["cadenas hors du médaillon"] : []),
    ];
  });
})()`;

const plate = ({ hidden }) => `(() => {
  const found = [];
  const box = (one) => one.getBoundingClientRect();
  const scene = document.querySelector('[data-testid="capsule-scene"]');
  const paper = scene.querySelector(".hero-paper");
  const { width, height } = box(paper);
  if (width < 100 || Math.abs(width - height) > 1) found.push("image " + width + " x " + height);
  const seen = (${isHidden})(paper.querySelector("img")) ? "caché" : "net";
  if ((seen === "caché") !== ${String(hidden)}) found.push("héros " + seen);
  const tag = scene.querySelector(".hero-rarity-tag");
  if (tag !== null && (box(tag).bottom > box(paper).bottom || box(tag).left < box(paper).left))
    found.push("la rareté sort de l'image");
  const [first, second] = scene.querySelectorAll(".hero-actions button");
  if (second !== undefined && box(second).left - box(first).right < 8)
    found.push("boutons collés : " + (box(second).left - box(first).right));
  if (box(second ?? first).right > innerWidth) found.push("bouton hors de l'écran");
  return found;
})()`;

async function openChest(page, { ends = false }) {
  await touch(page, byId("capsule-egg"));
  await page.evaluate(openedChest);
  if (!ends) return;
  await touch(page, byId("capsule-next"));
  await page.evaluate(openedChest);
  await touch(page, byId("capsule-next"));
}

async function play(page, scene, visit, lang) {
  await page.call("Network.enable");
  await page.call("Network.setBlockedURLs", { urls: ["*supabase.co*", "*origins27.com*"] });
  await page.before(
    stub({
      ...{ lang, visit, page: scene.page ?? PAGE, word: scene.word ?? null, after: scene.after },
      ...{
        local: NO_TUTORIAL,
        host: scene.host,
        created: scene.created,
        told: scene.told === undefined ? {} : { friendRequests: scene.told },
      },
    }),
  );
  await load(page, `${BASE}${scene.address ?? "/"}`);
  await sleep(2500);
  for (const id of scene.open ?? ["tab-season"]) await touch(page, byId(id));
  if (scene.row !== null) await touch(page, byId("ranking-open"), scene.row ?? 0);
  const before = await page.evaluate(area);
  if (scene.next !== undefined)
    await page.evaluate(`__monde.page = __monde.host = "${scene.next}"`);
  for (const id of scene.press ?? []) await touch(page, byId(id));
  if (scene.chests !== undefined) await openChest(page, scene);
  await sleep(300);
  return before;
}

async function check(page, scene, before) {
  const found = await page.evaluate(problems);
  const text = await page.evaluate("document.body.innerText");
  const has = (selector) => page.evaluate(`document.querySelector('${selector}') !== null`);
  if (LANG === "fr" && scene.says !== undefined && !scene.says.test(text))
    found.push(`absent : ${scene.says}`);
  if (scene.misses !== undefined && (await has(byId(scene.misses))))
    found.push(`${scene.misses} est là`);
  for (const id of scene.dots ?? [])
    if (!(await has(`${byId(id)}.wait-dot, ${byId(id)} .wait-dot`))) found.push(`${id} sans point`);
  for (const id of scene.dark ?? [])
    if (await has(`${byId(id)}.wait-dot, ${byId(id)} .wait-dot`))
      found.push(`${id} garde le point`);
  if (scene.plate !== undefined) found.push(...(await page.evaluate(plate(scene.plate))));
  if (scene.ends === true) found.push(...(await page.evaluate(summary)));
  const after = await page.evaluate(area);
  if (scene.press !== undefined && scene.grows !== true && before !== null && after !== before)
    found.push(`la fiche bouge : ${before} puis ${after}`);
  return found;
}

async function main() {
  const server = await makeStates();
  const visits = new Map();
  const visitOf = ({ tier = 9, chests }) => {
    const key = JSON.stringify([tier, chests]);
    if (!visits.has(key)) visits.set(key, server.build(tier, chests));
    return visits.get(key);
  };
  const names = Object.keys(SCENES).filter((name) => new RegExp(ONLY).test(name));
  for (const name of names) visitOf(SCENES[name]);
  await server.close();
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let wrong = 0;
  await alone(PORT, async (browser) => {
    for (const name of names)
      for (const size of SCENES[name].sizes ?? SIZES) {
        const mobile = size.width < 600;
        const page = await browser.page({ ...size, scale: mobile ? 2 : 1, mobile });
        const scene = SCENES[name];
        const found = await check(page, scene, await play(page, scene, visitOf(scene), LANG));
        await shoot(page, OUT === null ? null : path.resolve(OUT), size, `${LANG}-${name}`);
        if (found.length > 0) console.log(`${name} ${String(size.width)} : ${found.join(" ; ")}`);
        wrong += found.length;
        await page.close();
      }
  });
  console.log(`${String(names.length)} états (${LONG}), ${String(wrong)} écart(s)`);
  process.exit(wrong === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
