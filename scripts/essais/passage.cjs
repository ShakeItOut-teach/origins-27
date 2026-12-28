const fs = require("node:fs");
const path = require("node:path");
const { sleep } = require("../video/navigateur.cjs");
const { makeStates } = require("./amis-serveur.cjs");
const { alone, byId, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, load } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const ONLY = process.argv[4] ?? "";
const LANG = process.argv[5] ?? "fr";
const PORT = 9483;
const TIER = 10;
const SIZES = [
  { width: 375, height: 667 },
  { width: 412, height: 900 },
  { width: 1280, height: 800 },
];
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15";
const SAFARI = `${IPHONE} Version/26.0 Mobile/15E148 Safari/604.1`;
const CHROME = `${IPHONE} CriOS/140.0 Mobile/15E148 Safari/604.1`;

const CODE = "47291836";
const LEFT = 14 * 60_000;
const TEXT = "A".repeat(43);
const KEYS = { x: TEXT, y: TEXT, d: TEXT, salt: "A".repeat(22) };
const WAIT = { step: "wait", secret: TEXT, keys: KEYS, back: false, keep: null };
const GIVE = { step: "give", receipt: TEXT, code: CODE, session: "here", until: 1 };
const COMING = { name: "Corail", level: 12, since: Date.UTC(2026, 11, 2, 12) };
const YOUNG = { name: null, level: 3, since: Date.UTC(2026, 11, 26, 12) };
const CHOICE = { status: "choice", coming: COMING, here: YOUNG };
const SETTINGS = ["account-open", "account-tab-settings"];

const APP = { app: true };
const TYPING = { passage: { step: "type" }, type: CODE, press: ["passage-send"] };
const CHOOSING = { ...APP, passage: WAIT, replies: { attendre: CHOICE } };
const SCENES = {
  "01-appli-premiere-ouverture": { ...APP, fresh: true, is: "passage-ask" },
  "02-appli-code": {
    ...{ ...APP, fresh: true, press: ["passage-find"], is: "passage-code" },
    says: ["4729"],
  },
  "03-navigateur-proposer": { game: true, open: SETTINGS, is: "passage-entry" },
  "04-navigateur-installer-chrome": {
    ...{ game: true, agent: CHROME, open: [...SETTINGS, "passage-act"] },
    is: "passage-install-chrome",
  },
  "05-navigateur-installer-safari": {
    ...{ game: true, open: [...SETTINGS, "passage-act"], is: "passage-install-safari" },
  },
  "06-navigateur-taper": {
    ...{ game: true, open: [...SETTINGS, "passage-type-open"], is: "passage-type" },
  },
  "07-navigateur-code-faux": { ...TYPING, replies: { voir: { status: "wrong" } }, alert: true },
  "08-navigateur-code-perime": { ...TYPING, replies: { voir: { status: "expired" } }, alert: true },
  "09-navigateur-trop-d-essais": { ...TYPING, replies: { voir: 429 }, alert: true },
  "10-navigateur-confirmer": { ...TYPING, is: "passage-confirm", says: ["4729"] },
  "11-navigateur-prete": {
    ...{ ...TYPING, press: ["passage-send", "passage-yes"], is: "passage-ready" },
  },
  "12-appli-code-perime": {
    ...{ ...APP, passage: WAIT, replies: { attendre: { status: "expired" } } },
    is: "passage-expired",
  },
  "13-appli-choix": { ...CHOOSING, is: "passage-choice", says: ["Corail", "12"] },
  "13b-appli-effacer-celle-de-l-appli": {
    ...{ ...CHOOSING, press: ["passage-keep-coming"], is: "passage-erase" },
    first: "passage-erase-no",
  },
  "13c-appli-effacer-celle-du-navigateur": {
    ...{ ...CHOOSING, press: ["passage-keep-here"], is: "passage-erase", says: ["Corail"] },
    first: "passage-erase-no",
  },
  "14-appli-reussite": { ...APP, passage: "swap", is: "passage-done" },
  "15-appli-refusee": { ...APP, passage: "swap", refused: "coming", is: "passage-refused" },
  "15b-appli-partie-d-ici-perdue": {
    ...{ ...APP, passage: "swap", keep: "here", refused: "here", is: "passage-kept" },
    says: ["navigateur"],
  },
  "16-navigateur-apres": { passage: { step: "gone" }, is: "passage-gone" },
  "17-navigateur-apres-partie-gardee": {
    ...{ passage: { step: "gone" }, kept: true, is: "passage-gone", says: [] },
    also: "kept-entry",
  },
  "18-appli-retrouver": { ...APP, game: true, open: SETTINGS, is: "passage-entry" },
  "19-navigateur-ramener": {
    ...{ passage: { step: "gone" }, press: ["passage-back"], is: "passage-code" },
  },
  "20-navigateur-panne": { passage: GIVE, replies: { reprendre: 500 }, is: "passage-failed" },
  "21-appli-attente": {
    ...APP,
    passage: WAIT,
    replies: { attendre: "never" },
    is: "passage-loading",
  },
  "22-fichier-en-retard": { ...APP, passage: WAIT, holds: true, is: "boot-wait" },
  "23-fichier-absent": { ...APP, passage: WAIT, holds: true, is: "late" },
};

const server = (scene) => `(() => {
  const scene = ${JSON.stringify(scene)};
  if (scene.app) Object.defineProperty(navigator, "standalone", { get: () => true });
  Object.defineProperty(navigator, "userAgent", { get: () => scene.agent });
  const session = (player) => ({ access: "x." + btoa(JSON.stringify({ sub: player })) + ".y", refresh: player });
  const put = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  if (sessionStorage.getItem("essai") === null) {
    sessionStorage.setItem("essai", "1");
    localStorage.clear();
    localStorage.setItem("o27.langue", scene.lang);
    for (const [key, value] of Object.entries(scene.local)) localStorage.setItem(key, value);
    if (!scene.fresh && scene.passage?.step !== "gone") put("o27.session.v1", session("here"));
    if (scene.kept) put("o27.parties-gardees.v1", [{ session: session("kept"), since: Date.now(), told: true }]);
    if (scene.passage === "swap")
      put("o27.passage.v1", {
        step: "swap", secret: "${TEXT}", keep: scene.keep ?? "coming", erase: true,
        coming: session("coming"), here: session("here"),
      });
    else if (scene.passage)
      put("o27.passage.v1", { ...scene.passage, ...(scene.passage.session ? { session: session("here") } : {}) });
  }
  const real = window.fetch.bind(window);
  const json = (body, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));
  const usual = {
    ouvrir: { status: "open", code: "${CODE}", left: ${LEFT} },
    attendre: { status: "waiting", left: ${LEFT} },
    voir: { status: "open", minutes: 2 },
    donner: { status: "ready", left: ${LEFT} },
    reprendre: { status: "waiting" },
    finir: { status: "done" },
  };
  window.fetch = (input, init) => {
    const url = String(input?.url ?? input);
    if (!url.includes("supabase.co")) return real(input, init);
    const body = init?.body ? JSON.parse(init.body) : {};
    const lost = scene.refused !== undefined && body.refresh_token === scene.refused;
    if (lost) return json({ error_code: "refresh_token_not_found" }, 400);
    if (url.includes("/auth/v1/signup")) return json({ access_token: session("neuf").access, refresh_token: "neuf" });
    if (url.includes("refresh_token")) return json({ access_token: session(body.refresh_token).access, refresh_token: body.refresh_token });
    if (url.includes("/auth/")) return json({ email: null });
    const player = JSON.parse(atob((new Headers(init?.headers).get("Authorization") ?? "").split(".")[1] ?? btoa("{}"))).sub;
    if (scene.refused !== undefined && player === scene.refused) return json({}, 401);
    if (/\\/passage(-code)?$/.test(url)) {
      const step = Object.keys(usual).find((name) => name in body);
      const reply = scene.replies[step] ?? usual[step];
      if (reply === "never") return new Promise(() => undefined);
      return typeof reply === "number" ? json({}, reply) : json(reply);
    }
    if (url.endsWith("/supprimer")) return json({ deleted: true });
    if (url.endsWith("/etat")) return json(scene.visit);
    return json({}, 403);
  };
})();`;

const typeIn = (code) => `(() => {
  const input = document.querySelector('${byId("passage-input")}');
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "${code}");
  input.dispatchEvent(new Event("input", { bubbles: true }));
})()`;

const problems = `(() => {
  const found = [];
  if (document.documentElement.scrollWidth > innerWidth) found.push("la page déborde");
  for (const root of document.querySelectorAll('.passage-page, .crash, ${byId("passage-entry")}, [data-testid^="passage-install"]'))
    for (const one of root.querySelectorAll("button, a, p, h1, h2, span, strong, li, input")) {
      const box = one.getBoundingClientRect();
      if (box.width === 0 || one.closest(".sr-only") !== null) continue;
      const id = one.dataset.testid ?? (one.className || one.tagName);
      if (box.right > innerWidth + 0.5 || box.left < -0.5) found.push(id + " sort de l'écran");
      if (one.tagName === "BUTTON" && box.height < 43.5) found.push(id + " : " + String(box.height));
      if (one.scrollWidth > one.clientWidth + 1 && one.tagName === "BUTTON") found.push(id + " coupé");
    }
  return found;
})()`;

async function appears(page, selector) {
  for (let turn = 0; turn < 60; turn += 1) {
    if (await page.evaluate(`document.querySelector('${selector}') !== null`)) return;
    await sleep(300);
  }
}

async function play(page, scene, visit) {
  await page.call("Network.enable");
  await page.call("Network.setBlockedURLs", { urls: ["*supabase.co*", "*origins27.com*"] });
  const { passage = null, replies = {}, agent = SAFARI } = scene;
  if (scene.holds === true)
    await page.call("Fetch.enable", { patterns: [{ urlPattern: "*passageRoom*" }] });
  await page.before(
    server({ ...scene, ...{ passage, replies, agent, visit, lang: LANG, local: NO_TUTORIAL } }),
  );
  if (scene.game === true) await load(page, `${BASE}/`);
  else await page.goto(`${BASE}/`);
  const { is: expected = "passage-type" } = scene;
  await appears(page, `.passage-page, ${byId("account-open")}, ${byId(expected)}`);
  await sleep(1200);
  for (const id of scene.open ?? []) await touch(page, byId(id));
  if (scene.type !== undefined) await appears(page, byId("passage-input"));
  if (scene.type !== undefined) await page.evaluate(typeIn(scene.type));
  for (const id of scene.press ?? []) {
    await touch(page, byId(id));
    await sleep(800);
  }
  await appears(page, byId(expected));
  await sleep(700);
  await page.evaluate(
    `document.querySelector('${byId("passage-entry")}')?.scrollIntoView({ block: "center" })`,
  );
}

async function check(page, scene) {
  const found = await page.evaluate(problems);
  const { is = "passage-type", says = [], also = null, first = null, alert = false } = scene;
  const text = await page.evaluate(`document.querySelector('${byId(is)}')?.innerText ?? null`);
  if (text === null) return [...found, `${is} manque`];
  for (const word of says) if (!text.includes(word)) found.push(`« ${word} » manque`);
  const has = (selector) => page.evaluate(`document.querySelector('${selector}') !== null`);
  if (also !== null && !(await has(byId(also)))) found.push(`${also} manque`);
  if (alert && !(await has('[role="alert"]'))) found.push("le refus ne se dit pas");
  const button = `document.querySelector('${byId(is)} .passage-acts button')?.dataset.testid`;
  if (first !== null && (await page.evaluate(button)) !== first) found.push("l'ordre des boutons");
  return found;
}

async function main() {
  const states = await makeStates();
  const visit = states.build(TIER);
  await states.close();
  const wanted = Object.keys(SCENES).filter((name) => new RegExp(`^(${ONLY})`).test(name));
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let wrong = 0;
  await alone(PORT, async (browser) => {
    for (const name of wanted)
      for (const size of SIZES) {
        const mobile = size.width < 600;
        const page = await browser.page({ ...size, scale: mobile ? 2 : 1, mobile });
        await play(page, SCENES[name], visit);
        const found = await check(page, SCENES[name]);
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
