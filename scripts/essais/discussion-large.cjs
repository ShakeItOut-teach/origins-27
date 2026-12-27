const fs = require("node:fs");
const { sleep } = require("../video/navigateur.cjs");
const { FROZEN, alone, byId, shoot, touch } = require("./gestes.cjs");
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

const mount = ({ lang, titled = false }) => `(async () => {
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
  const messages = [
    line(1, "Mirtal", said[0], 47 * 3_600_000),
    line(2, "Nage Libre", said[1], 1000, true),
    line(3, ${JSON.stringify(WIDE)}, said[2], 59 * 60_000),
  ];
  window.__sent = [];
  const community = createCommunity((path, body) => {
    if (body.texte !== undefined) window.__sent.push(body.texte);
    return Promise.resolve(Response.json({ messages, hidden: [{ slot: 9, name: "Otzi" }] }));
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

async function onePlace(browser, size, lang, place) {
  const page = await browser.page({ ...size, scale: 2, mobile: size.width < 600 });
  await openTrial(page, {
    base: BASE,
    tier: TIER,
    change: stateAt(place.day),
    local: {
      ...NO_TUTORIAL,
      "o27.langue": lang,
      "o27.onglets.v2": JSON.stringify(["cell", "evolve", "map", "stories", "season", "alliance"]),
    },
  });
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
  console.log(found.length === 0 ? `ok    ${label}` : `ÉCHEC ${label}\n  ${found.join("\n  ")}`);
  return found.length > 0;
}

async function main() {
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let failed = 0;
  await alone(PORT, async (browser) => {
    for (const size of SIZES.filter(({ width }) => WIDTH === null || String(width) === WIDTH))
      for (const lang of ["fr", "en"])
        for (const place of PLACES) failed += Number(await onePlace(browser, size, lang, place));
  });
  console.log(failed === 0 ? "Tout tient." : `${String(failed)} écran(s) en échec`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
