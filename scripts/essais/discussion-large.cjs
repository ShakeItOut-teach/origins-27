const fs = require("node:fs");
const { sleep } = require("../video/navigateur.cjs");
const { FROZEN, alone, byId, reveal, shoot, touch } = require("./gestes.cjs");
const { WIDE } = require("./nom-serveur.cjs");
const { NO_TUTORIAL, openTrial } = require("./partie.cjs");

const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const WIDTH = process.argv[4] ?? null;
const PORT = 9488;
const TIER = 12;
const NARROW_FIELD = 140;

const SIZES = [
  { width: 320, height: 568 },
  { width: 360, height: 740 },
  { width: 375, height: 812 },
  { width: 390, height: 844 },
  { width: 412, height: 900 },
  { width: 1280, height: 800 },
];

const SAID = {
  fr: ["Merci pour les sucres d'hier.", "Salut le banc !", "Bien dit !"],
  en: ["Thanks for yesterday's sugars.", "Hello bench!", "Well said!"],
};
const WRITTEN = {
  fr: "J'envoie des renforts dès que mes gardiennes sont nées.",
  en: "I send reinforcements as soon as my guardians are born.",
};

const stateAt = (day) => `
  ${FROZEN}
  state.now = Date.now();
  state.seasonStart = state.now - ${String(day)} * 86_400_000;
  Object.assign(state, { worldSeed: 27, slot: 120 });
  state.alliance = { ...state.alliance, banner: "nox", freeUntil: state.now - 1000, points: 460,
    credits: 740, day: ${String(day + 1)}, donations: 5, donationCredits: 300, helped: 20,
    gift: true, recommended: "network", syncedAt: state.now,
    tech: { network: 0, reserves: 0, worksites: 0, pack: 0, looting: 0, currents: 0, membrane: 0,
      reinforcements: 0, sharedUpkeep: 0, donations: 0, helping: 0 } };`;

const PLACES = [
  {
    name: "alliance",
    day: 13,
    frame: ".edge-body",
    reach: async (page) => {
      await touch(page, byId("tab-alliance"));
      await touch(page, byId("rubric-chat"));
    },
  },
  { name: "fermeture", day: 28, frame: ".closing", titled: true, reach: () => sleep(300) },
];

const STATES = [
  { name: "refus", sent: 429, says: "chat.tooMany" },
  { name: "panne", sent: 500, says: "chat.failed" },
  { name: "attente", sent: "jamais" },
  { name: "vide", empty: true, says: "chat.empty" },
  { name: "pleine", hidden: 50 },
];
const STATE_WIDTHS = [320, 375, 1280];

const PAGES = [
  {
    tab: "tab-alliance",
    ids: ["news", "help", "techs", "shop", "politics"].map((id) => `rubric-${id}`),
  },
  {
    tab: "tab-season",
    first: "rubric-power",
    ids: ["power", "cell", "troops", "loot", "defense", "duel"].map((id) => `ranking-${id}`),
  },
];
const PAGE_WIDTHS = [320, 375];

const mount = ({ lang, titled = false, state = {} }) => `(async () => {
  const main = await (await fetch("/src/main.tsx")).text();
  const lib = async (name) =>
    (await import(main.match(new RegExp('"([^"]*/' + name + '[.]js[^"]*)"'))[1])).default;
  const [react, dom] = await Promise.all([lib("react"), lib("react-dom_client")]);
  const { ChatPanel } = await import("/src/ui/ChatPanel.tsx");
  const { createCommunity } = await import("/src/game/community.ts");
  const now = Date.now();
  const said = ${JSON.stringify(SAID[lang])};
  const line = (id, name, text, ago, mine = false) =>
    ({ id, slot: id + 20, name, text, at: now - ago, mine, signale: false });
  const state = ${JSON.stringify(state)};
  const messages = state.empty ? [] : [
    line(1, "Mirtal", said[0], 47 * 3_600_000),
    line(2, "Nage Libre", said[1], 1000, true),
    line(3, ${JSON.stringify(WIDE)}, said[2], 59 * 60_000),
  ];
  const hidden = state.empty ? [] : Array.from({ length: state.hidden ?? 1 }, (_, rank) =>
    ({ slot: rank + 200, name: rank === 0 ? "Otzi" : "Otzi " + (rank + 1) }));
  window.__sent = [];
  const community = createCommunity((path, body) => {
    if (body.texte !== undefined) window.__sent.push(body.texte);
    if (body.texte !== undefined && state.sent === "jamais") return new Promise(() => undefined);
    if (body.texte !== undefined && state.sent !== undefined)
      return Promise.resolve(Response.json({}, { status: state.sent }));
    return Promise.resolve(Response.json({ messages, hidden }));
  }, () => undefined);
  const host = document.createElement("div");
  host.style.display = "contents";
  document.querySelector('${byId("chat")}').replaceWith(host);
  dom.createRoot(host).render(
    react.createElement(ChatPanel, { lang: "${lang}", community, now, titled: ${String(titled)} }));
  await new Promise((done) => setTimeout(done, 700));
  for (const one of host.querySelectorAll("details")) one.open = true;
})()`;

const measure = (frame) => `(() => {
  const box = (element) => element.getBoundingClientRect();
  const chat = document.querySelector('${byId("chat")}');
  const [field, button] = ["chat-input", "chat-send"].map((id) =>
    chat.querySelector('[data-testid="' + id + '"]'));
  const limit = box(document.querySelector("${frame}")).right;
  const rail = document.querySelector(".edge-tabs");
  const found = new Set();
  if (document.documentElement.scrollWidth > innerWidth)
    found.add("la page glisse de côté : " + document.documentElement.scrollWidth + " px");
  if (limit > innerWidth + 0.5 || (rail !== null && limit > box(rail).left + 0.5))
    found.add("la page passe sous les icônes");
  const texts = document.createTreeWalker(chat, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (texts.nextNode()) {
    range.selectNodeContents(texts.currentNode);
    for (const line of range.getClientRects())
      if (line.width > 1 && line.right > limit + 0.5)
        found.add("« " + texts.currentNode.data.slice(0, 24) + " » sort : "
          + Math.round(line.right) + " > " + Math.round(limit));
  }
  for (const one of chat.querySelectorAll("button, textarea"))
    if (box(one).right > limit + 0.5)
      found.add(one.dataset.testid + " sort : " + Math.round(box(one).right) + " > " + Math.round(limit));
  if (box(field).right > box(button).left) found.add("le champ passe sous le bouton");
  if (box(field).width < ${String(NARROW_FIELD)}) found.add("champ étroit : " + Math.round(box(field).width) + " px");
  if (button.scrollWidth > button.clientWidth + 1) found.add("le mot du bouton est coupé");
  for (const time of chat.querySelectorAll(".chat-head span")) {
    range.selectNodeContents(time);
    if (range.getClientRects().length > 1) found.add("l'heure est coupée : " + time.textContent);
  }
  for (const one of [field, button]) if (box(one).height < 43.5) found.add("trop bas pour le doigt");
  return {
    found: [...found],
    seen: [document.documentElement.scrollWidth, limit, box(field).width, box(button).width].map(Math.round),
  };
})()`;

async function write(page, text) {
  await page.evaluate(`document.querySelector('${byId("chat-input")}')
    .scrollIntoView({ block: "center" })`);
  await sleep(300);
  await page.tap(byId("chat-input"));
  await page.call("Input.insertText", { text });
  await sleep(300);
}

const stateShown = (state, lang) => `(async () => {
  const chat = document.querySelector('${byId("chat")}');
  const one = (id) => chat.querySelector('[data-testid="' + id + '"]');
  const { translate } = await import("/src/game/text.ts");
  const state = ${JSON.stringify(state)};
  if (state.says !== undefined && !chat.textContent.includes(translate("${lang}", state.says))) return false;
  if (state.empty && one("chat-list").children.length > 0) return false;
  if (state.sent === "jamais" && !(one("chat-send").disabled && one("chat-input").value !== "")) return false;
  if (state.hidden !== undefined)
    return one("chat-hide").disabled && one("chat-hide-full").checkVisibility()
      && chat.querySelectorAll(".chat-hidden li").length === state.hidden;
  return true;
})()`;

const pageSpill = (width) => `(() => {
  const found = new Set();
  if (document.documentElement.scrollWidth > ${String(width)})
    found.add("la page glisse de côté : " + document.documentElement.scrollWidth + " px");
  const range = document.createRange();
  for (const body of document.querySelectorAll(".edge-body")) {
    const rail = body.parentElement.querySelector(":scope > .edge-tabs").getBoundingClientRect();
    const limit = Math.min(body.getBoundingClientRect().right, rail.left, ${String(width)});
    const over = (what, box, element) => {
      const edge = element.closest(".donation-panel") === null ? limit : ${String(width)};
      if (box.width > 1 && box.right > edge + 0.5)
        found.add(what + " sort : " + Math.round(box.right) + " > " + Math.round(edge));
    };
    const skipped = (element) => element.closest(".edge-tabs") !== null || !element.checkVisibility();
    for (const one of body.querySelectorAll("button, input, textarea"))
      if (!skipped(one)) over(one.dataset.testid, one.getBoundingClientRect(), one);
    const texts = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const { data, parentElement: parent } = texts.currentNode;
      if (data.trim() === "" || skipped(parent)) continue;
      range.selectNodeContents(texts.currentNode);
      for (const line of range.getClientRects())
        over("« " + data.trim().slice(0, 24) + " »", line, parent);
    }
  }
  return [...found];
})()`;

const tell = (label, found) => {
  console.log(found.length === 0 ? `ok    ${label}` : `ÉCHEC ${label}\n  ${found.join("\n  ")}`);
  return found.length > 0;
};

async function openAt(browser, size, lang, day) {
  const page = await browser.page({ ...size, scale: 2, mobile: size.width < 600 });
  await openTrial(page, {
    base: BASE,
    tier: TIER,
    change: stateAt(day),
    local: {
      ...NO_TUTORIAL,
      "o27.langue": lang,
      "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
    },
  });
  return page;
}

async function oneState(browser, size, lang, state) {
  const [place] = PLACES;
  const page = await openAt(browser, size, lang, place.day);
  await place.reach(page);
  await page.evaluate(mount({ lang, state }));
  if (state.sent !== undefined) {
    await write(page, WRITTEN[lang]);
    await page.tap(byId("chat-send"));
    await sleep(500);
  }
  const { found } = await page.evaluate(measure(place.frame));
  found.push(...(await page.evaluate(pageSpill(size.width))));
  const shown = async () => (await page.evaluate(stateShown(state, lang))) === true;
  if (!(await shown())) found.push("l'état n'est pas affiché");
  const aim = state.hidden === undefined ? "chat-send" : "chat-hide-full";
  await reveal(page, aim);
  await shoot(page, OUT, size, `etat-${state.name}-${lang}`);
  if (state.hidden !== undefined) {
    await reveal(page, "chat-list");
    await shoot(page, OUT, size, `etat-${state.name}-messages-${lang}`);
  }
  if (!(await shown())) found.push("l'état a changé avant la capture");
  await page.close();
  return tell(`${state.name} ${lang} ${String(size.width)}`, [...new Set(found)]);
}

async function otherPages(browser, size, lang) {
  const page = await openAt(browser, size, lang, PLACES[0].day);
  let failed = 0;
  for (const { tab, first, ids } of PAGES) {
    await touch(page, byId(tab));
    if (first !== undefined) await touch(page, byId(first));
    for (const id of ids) {
      await touch(page, byId(id));
      await sleep(400);
      const found = await page.evaluate(pageSpill(size.width));
      const picked = await page.evaluate(`(() => {
        const one = document.querySelector('${byId(id)}');
        const body = one.closest(".edge-page").querySelector(":scope > .edge-body");
        return one.ariaSelected === "true" && body.innerText.trim() !== "" && innerWidth === ${String(size.width)};
      })()`);
      if (!picked) found.push("la page n'est pas affichée à la largeur demandée");
      await shoot(page, OUT, size, `page-${id}-${lang}`);
      failed += Number(tell(`${id} ${lang} ${String(size.width)}`, found));
    }
  }
  await page.close();
  return failed;
}

async function onePlace(browser, size, lang, place) {
  const page = await openAt(browser, size, lang, place.day);
  await place.reach(page);
  await page.evaluate(mount({ lang, titled: place.titled }));
  const quiet = await page.evaluate(measure(place.frame));
  await page.evaluate(`document.querySelector('${byId("chat")}').scrollIntoView()`);
  await page.evaluate("scrollBy(0, -160)");
  await shoot(page, OUT, size, `${place.name}-${lang}`);
  await write(page, WRITTEN[lang]);
  const busy = await page.evaluate(measure(place.frame));
  await shoot(page, OUT, size, `${place.name}-${lang}-ecrit`);
  await page.tap(byId("chat-send"));
  await sleep(500);
  const sent = await page.evaluate("window.__sent");
  await page.close();
  const found = [...new Set([...quiet.found, ...busy.found])];
  if (sent.length !== 1 || sent[0] !== WRITTEN[lang])
    found.push("« Envoyer » touché n'envoie rien");
  const [wide, limit, field, button] = busy.seen.map(String);
  const label = `${place.name} ${lang} ${String(size.width)} : page ${wide}, bord ${limit}, champ ${field}, bouton ${button}`;
  return tell(label, found);
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let failed = 0;
  await alone(PORT, async (browser) => {
    for (const size of SIZES.filter(({ width }) => WIDTH === null || String(width) === WIDTH))
      for (const lang of ["fr", "en"]) {
        for (const place of PLACES) failed += Number(await onePlace(browser, size, lang, place));
        if (STATE_WIDTHS.includes(size.width))
          for (const state of STATES) failed += Number(await oneState(browser, size, lang, state));
        if (PAGE_WIDTHS.includes(size.width)) failed += await otherPages(browser, size, lang);
      }
  });
  console.log(failed === 0 ? "Tout tient." : `${String(failed)} écran(s) en échec`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
