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
const PORT = 9481;
const HERE = 10;
const MAILED = 12;
const SIZES = [
  { width: 375, height: 667 },
  { width: 412, height: 900 },
  { width: 1280, height: 800 },
];

const SETTINGS = ["account-open", "account-tab-settings"];
const SEEN = ["kept-game-continue"];
const SCENES = {
  "1-avertissement": { arrives: false, open: SETTINGS, show: "account-email", tier: HERE },
  "2-fenetre": { has: ["kept-game"], tier: MAILED },
  "3-fenetre-attente": { word: "attente", press: ["kept-game-back"], tier: MAILED },
  "4-fenetre-panne": { word: "panne", press: ["kept-game-back"], tier: MAILED },
  "5-fenetre-disparue": {
    ...{ word: "disparue", press: ["kept-game-back"], tier: MAILED },
    misses: ["kept-game-back"],
  },
  "6-reglages": { open: [...SEEN, ...SETTINGS], show: "kept-entry", tier: MAILED },
  "7-reglages-panne": {
    ...{ open: [...SEEN, ...SETTINGS], word: "panne", press: ["kept-open"] },
    ...{ show: "kept-entry", tier: MAILED },
  },
  "8-reouverte": {
    ...{ open: ["kept-game-back"], reloads: true, then: SETTINGS },
    ...{ show: "kept-entry", has: ["kept-entry"], misses: ["kept-game"], tier: HERE },
  },
  "9-rechargee": { open: SEEN, again: true, misses: ["kept-game"], tier: MAILED },
};

const server = (scene) => `(() => {
  const scene = ${JSON.stringify(scene)};
  const token = (player, n) => "x." + btoa(JSON.stringify({ sub: player, n })) + ".y";
  const session = (player, n) => ({ access: token(player, n), refresh: player + "-" + n });
  if (sessionStorage.getItem("essai") === null) {
    sessionStorage.setItem("essai", "1");
    localStorage.clear();
    localStorage.setItem("o27.langue", scene.lang);
    localStorage.setItem("o27.session.v1", JSON.stringify(session(scene.arrives ? "mailed" : "here", 1)));
    if (scene.arrives) localStorage.setItem("o27.session.precedente", JSON.stringify(session("here", 1)));
    for (const [key, value] of Object.entries(scene.local)) localStorage.setItem(key, value);
  }
  const real = window.fetch.bind(window);
  const json = (body, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));
  const cut = { attente: () => new Promise(() => undefined), panne: () => json({}, 500), disparue: () => json({}, 400) };
  window.__mot = null;
  window.fetch = (input, init) => {
    const url = String(input?.url ?? input);
    if (!url.includes("supabase.co")) return real(input, init);
    const body = init?.body ? JSON.parse(init.body) : {};
    if (url.includes("grant_type=refresh_token")) {
      if (cut[window.__mot]) return cut[window.__mot]();
      const [player, n] = body.refresh_token.split("-");
      const { access, refresh } = session(player, Number(n) + 1);
      return json({ access_token: access, refresh_token: refresh });
    }
    if (url.includes("/auth/")) return json({ email: null });
    const bearer = new Headers(init?.headers).get("Authorization") ?? "";
    const player = JSON.parse(atob(bearer.split(".")[1] ?? btoa("{}"))).sub;
    if (url.endsWith("/reprendre")) return json({ moved: false, kept: true });
    if (url.endsWith("/etat")) return json(scene.visits[player]);
    return json({}, 403);
  };
})();`;

const problems = `(() => {
  const found = [];
  if (document.documentElement.scrollWidth > innerWidth) found.push("la page déborde");
  for (const root of document.querySelectorAll('${byId("kept-game")}, ${byId("kept-entry")}'))
    for (const one of root.querySelectorAll("button, p, h2, span, strong")) {
      const box = one.getBoundingClientRect();
      if (box.width === 0) continue;
      const id = one.dataset.testid ?? one.className;
      if (box.right > innerWidth + 0.5 || box.left < -0.5) found.push(id + " sort de l'écran");
      if (one.tagName === "BUTTON" && box.height < 43.5) found.push(id + " : " + String(box.height));
      if (one.scrollWidth > one.clientWidth + 1 && one.tagName === "BUTTON") found.push(id + " coupé");
    }
  return found;
})()`;

async function play(page, scene, visits) {
  await page.call("Network.enable");
  await page.call("Network.setBlockedURLs", { urls: ["*supabase.co*", "*origins27.com*"] });
  const { arrives = true } = scene;
  await page.before(server({ arrives, visits, lang: LANG, local: NO_TUTORIAL }));
  await load(page, `${BASE}/`);
  await sleep(2500);
  for (const id of scene.open ?? []) await touch(page, byId(id));
  if (scene.again === true) await load(page, `${BASE}/`);
  if (scene.again === true || scene.reloads === true) await sleep(3500);
  for (const id of scene.then ?? []) await touch(page, byId(id));
  await page.evaluate(`window.__mot = ${JSON.stringify(scene.word ?? null)}`);
  for (const id of scene.press ?? []) await touch(page, byId(id));
  if (scene.show !== undefined)
    await page.evaluate(
      `document.querySelector('${byId(scene.show)}')?.scrollIntoView({ block: "center" })`,
    );
  await sleep(300);
}

async function check(page, scene) {
  const found = await page.evaluate(problems);
  const count = (id) => page.evaluate(`document.querySelectorAll('${byId(id)}').length`);
  for (const id of scene.has ?? []) if ((await count(id)) === 0) found.push(`${id} manque`);
  for (const id of scene.misses ?? []) if ((await count(id)) > 0) found.push(`${id} est là`);
  const tier = await page.evaluate(`document.querySelector("main.page")?.dataset.tier`);
  if (tier !== String(scene.tier)) found.push(`palier ${String(tier)}`);
  return found;
}

async function main() {
  const states = await makeStates();
  const visits = { here: states.build(HERE), mailed: states.build(MAILED) };
  await states.close();
  const wanted = Object.keys(SCENES).filter((name) => new RegExp(ONLY).test(name));
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let wrong = 0;
  await alone(PORT, async (browser) => {
    for (const name of wanted)
      for (const size of SIZES) {
        const mobile = size.width < 600;
        const page = await browser.page({ ...size, scale: mobile ? 2 : 1, mobile });
        await play(page, SCENES[name], visits);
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
