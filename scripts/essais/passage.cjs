const fs = require("node:fs");
const path = require("node:path");
const { sleep } = require("../video/navigateur.cjs");
const { makeStates } = require("./amis-serveur.cjs");
const { NOTE, alone, back, byId, keyboard, noteWrong, shoot, touch } = require("./gestes.cjs");
const { NO_TUTORIAL, load } = require("./partie.cjs");
const { CODE, SAFARI, SCENES, TEXT, USUAL } = require("./passage-etats.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const ONLY = process.argv[4] ?? "";
const LANG = process.argv[5] ?? "fr";
const PORT = 9483;
const TIER = 10;
const OTHER = LANG === "fr" ? "en" : "fr";
const HTML_LANG = "document.documentElement.lang";
const BLOCKED = ["*supabase.co*", "*origins27.com*"];
const KEYBOARD = 260;
const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 412, height: 900 },
  { width: 1280, height: 800 },
];
const server = (scene) => `(() => {
  const scene = ${JSON.stringify(scene)};
  if (scene.app) Object.defineProperty(navigator, "standalone", { get: () => true });
  Object.defineProperty(navigator, "userAgent", { get: () => scene.agent });
  if (scene.unlocked) Object.defineProperty(navigator, "locks", { get: () => undefined });
  if (scene.silent) delete window.PushManager;
  if (scene.copy) {
    const writeText = () => scene.copy === "ok" ? Promise.resolve() : Promise.reject(new Error("refus"));
    Object.defineProperty(navigator, "clipboard", { get: () => ({ writeText }) });
    const later = window.setTimeout.bind(window);
    window.setTimeout = (run, ms, ...more) => later(run, ms === 2500 ? 60_000 : ms, ...more);
  }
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
        chosen: scene.keep !== undefined, coming: session("coming"), here: session("here"),
      });
    else if (scene.passage)
      put("o27.passage.v1", { ...scene.passage, ...(scene.passage.session ? { session: session("here") } : {}) });
  }
  if (scene.full !== undefined) {
    const { setItem } = Storage.prototype;
    Storage.prototype.setItem = function (key, value) {
      if (key === scene.full && value !== "") throw new DOMException("plein", "QuotaExceededError");
      setItem.call(this, key, value);
    };
  }
  const real = window.fetch.bind(window);
  const json = (body, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));
  const usual = ${JSON.stringify(USUAL)};
  const asked = (body) => {
    const step = Object.keys(usual).find((name) => name in body);
    if (step === "attendre" && body.choisi && scene.replies.choisi) return scene.replies.choisi;
    if (step === "reprendre" && body.annuler) return scene.replies.annuler ?? usual.annuler;
    const reply = scene.replies[step] ?? usual[step];
    return Array.isArray(reply) ? (reply.length > 1 ? reply.shift() : reply[0]) : reply;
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
      const reply = asked(body);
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

const opens = (player) => `localStorage.setItem("o27.session.v1", JSON.stringify({
  access: "x." + btoa(JSON.stringify({ sub: "${player}" })) + ".y", refresh: "${player}",
}))`;

const problems = `(() => {
  const found = [];
  const typed = document.querySelector('${byId("passage-input")}')?.value ?? "";
  if (/\\D/.test(typed)) found.push("le champ garde autre chose que des chiffres");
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

async function languageComes(page) {
  const before = await page.evaluate(HTML_LANG);
  if (before !== OTHER) throw new Error(`la page attendait ${LANG}, elle parle ${before}`);
  await page.call("Network.setBlockedURLs", { urls: BLOCKED });
  await appears(page, `html[lang="${LANG}"]`);
}

async function play(page, scene, visit) {
  await page.call("Network.enable");
  const missing = scene.misses === true ? [`*texts-${LANG}-*`] : [];
  await page.call("Network.setBlockedURLs", { urls: [...BLOCKED, ...missing] });
  const { passage = null, replies = {}, agent = SAFARI } = scene;
  if (scene.holds === true)
    await page.call("Fetch.enable", { patterns: [{ urlPattern: "*passageRoom*" }] });
  await page.before(
    server({ ...scene, ...{ passage, replies, agent, visit, lang: LANG, local: NO_TUTORIAL } }),
  );
  if (scene.back === true) await page.goto("about:blank");
  if (scene.game === true) await load(page, `${BASE}/`);
  else await page.goto(`${BASE}/`);
  const { is: expected = "passage-type" } = scene;
  await appears(page, `.passage-page, ${byId("account-open")}, ${byId(expected)}`);
  await sleep(1200);
  for (const id of scene.open ?? []) await touch(page, byId(id));
  if (scene.type !== undefined) await appears(page, byId("passage-input"));
  if (scene.type !== undefined) await page.evaluate(typeIn(scene.type));
  if (scene.misses === true) await languageComes(page);
  for (const id of scene.press ?? []) {
    if (typeof id === "string") await touch(page, byId(id));
    else await page.evaluate(opens(id.opens));
    await sleep(800);
  }
  await appears(page, byId(expected));
  if (scene.alert === true) await appears(page, '[role="alert"]');
  if (scene.keys === true) await keyboard(page, KEYBOARD);
  await sleep(700);
  await page.evaluate(
    `document.querySelector('${byId("passage-entry")}')?.scrollIntoView({ block: "center" })`,
  );
  if (scene.back !== true) return;
  await page.tapAt(100, 12);
  await back(page);
}

async function check(page, scene) {
  const found = await page.evaluate(problems);
  const { is = "passage-type", says = [], also = null, first = null, alert = false } = scene;
  const { waits = null, tells = null, keys = false } = scene;
  const text = await page.evaluate(`document.querySelector('${byId(is)}')?.innerText ?? null`);
  if (text === null) return [...found, `${is} manque`];
  const words = tells === null ? says : [...says, tells[LANG]];
  for (const word of words) if (!text.includes(word)) found.push(`« ${word} » manque`);
  const has = (selector) => page.evaluate(`document.querySelector('${selector}') !== null`);
  if (also !== null && !(await has(byId(also)))) found.push(`${also} manque`);
  if (scene.back === true) found.push(...noteWrong(await page.evaluate(NOTE)));
  if (alert && !(await has('[role="alert"]'))) found.push("le refus ne se dit pas");
  const pressed = `(({ disabled, innerText }) => disabled && innerText.endsWith("…"))(document.querySelector('${byId(waits)}') ?? {})`;
  if (waits !== null && !(await page.evaluate(pressed)))
    found.push(`${waits} ne dit pas qu'il attend`);
  const spoken = scene.swaps === true ? OTHER : LANG;
  if ((await page.evaluate(HTML_LANG)) !== spoken) found.push(`la page ne parle pas ${spoken}`);
  const typed = `document.querySelector('${byId("passage-input")}')?.value`;
  if (scene.misses === true && (await page.evaluate(typed)) !== scene.type)
    found.push("le code tapé est perdu");
  const covered = `document.querySelector('${byId("passage-input")}').getBoundingClientRect().bottom > innerHeight - ${String(KEYBOARD)}`;
  if (keys && (await page.evaluate(covered))) found.push("le clavier cache le code");
  const hidden = `(document.querySelector('${byId("passage-missing")}')?.getBoundingClientRect().bottom ?? 0) > innerHeight - ${String(KEYBOARD)}`;
  if (keys && (await page.evaluate(hidden)))
    found.push("le clavier cache la raison du bouton éteint");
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
      for (const size of SCENES[name].keys === true ? SIZES.slice(0, 2) : SIZES) {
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
