const fs = require("node:fs");
const path = require("node:path");
const { WIDE } = require("./nom-serveur.cjs");
const { alone, shoot } = require("./gestes.cjs");
const { load, NO_TUTORIAL } = require("./partie.cjs");

const CLIENT = path.join(__dirname, "../../packages/client");
const BASE = process.argv[2] ?? "http://127.0.0.1:5173";
const OUT = process.argv[3] === "-" ? null : (process.argv[3] ?? null);
const ONLY = process.argv[4] ?? "";
const PORT = 9474;
const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
];
const no = () => undefined;
const CODE = "K7PM2Q";
const HOST = { name: WIDE, portrait: null, hue: 20 };
const asked = (reply) => `() => Promise.resolve(Response.json(${JSON.stringify(reply)}))`;

async function views() {
  const { createServer } = await import(
    `file://${path.join(CLIENT, "node_modules/vite/dist/node/index.js")}`
  );
  const vite = await createServer({
    root: CLIENT,
    server: { middlewareMode: true, ws: false },
    appType: "custom",
    logLevel: "error",
  });
  const get = (file) => vite.ssrLoadModule(`/src/${file}`);
  const core = await vite.ssrLoadModule("@o27/core");
  const { speak } = await get("game/spoken.ts");
  speak("fr", await vite.ssrLoadModule("@o27/data/texts-fr"));
  const { createElement } = require(require.resolve("react", { paths: [CLIENT] }));
  const { renderToStaticMarkup } = require(
    require.resolve("react-dom/server", { paths: [CLIENT] }),
  );
  const played = await get("game/tournament.fixture.ts");
  const { rivalTarget } = await get("game/cutTargets.ts");
  const { troopPlayer, sent, raid } = await get("game/sorties.fixture.ts");
  const battle = await get("ui/battleSheet.fixture.ts");
  const { allied, NOW } = await get("game/neighbours.fixture.ts");
  const { humanCard } = await get("game/human.fixture.ts");
  const { fr } = await vite.ssrLoadModule("@o27/data");
  const t = (key) => fr[key] ?? key;
  const named = (row) => ({ ...row, name: WIDE });
  const base = allied();
  const { banner } = base.alliance;
  const wide = (slot) => ({
    ...named(humanCard(slot, banner)),
    zone: 0,
    species: "Lycocaris pelagica",
  });
  const slots = Array.from({ length: 510 }, (_, slot) => slot).filter((slot) => slot !== base.slot);
  const mates = slots.filter((slot) => core.bannerOf(base.worldSeed, slot) === banner).slice(0, 4);
  const state = core.withCrowd({ ...base, tier: 12 }, { cards: mates.map(wide) });
  const crowd = core.withCrowd({ ...base, tier: 12 }, { cards: slots.map(wide) });
  const around = { ...crowd, tier: 9 };
  const rival = core.nearRivals(around).find((one) => one.human);
  if (rival === undefined) throw new Error("aucun voisin joueur");
  const champion = named(played.HALL_OF_FAME.champion);
  const members = played.HALL_OF_FAME.winner.members.map(named);
  const standings = played.STANDINGS.map(named);
  const line = { meeting: played.MEETINGS[0], foe: standings[0] };
  const chat = {
    id: 1,
    slot: 12,
    name: WIDE,
    text: "Bonjour",
    at: 0,
    mine: false,
    reported: false,
  };
  const apex = { name: WIDE, lineage: "ankylosaur", day: 9, place: 12, me: false };
  const friend = { id: 1, name: WIDE, portrait: null, hue: 20, slot: 12, counted: true };
  const page = { status: "done", code: CODE, counted: 1, paid: 1, chests: 1 };
  const friends = { ...page, friends: [friend], news: [{ id: 1, kind: "counted", name: WIDE }] };
  const attack = (id, more) => ({
    ...{ id, attackerSlot: 40, attackerName: WIDE, defenderSlot: 5, defenderName: WIDE },
    ...{
      attackerBanner: banner,
      defenderBanner: banner,
      arrivesAt: NOW + 9e6,
      resolveAt: NOW + 9e6,
      status: "pending",
      summary: null,
    },
    ...{ battle: null, mine: false, aimed: false, helping: false, helpers: [], ...more },
  });
  const over = {
    fought: true,
    attackerWon: true,
    attackerLost: 3,
    defenderLost: 4,
    helpersLost: 0,
  };
  const feeds = {
    attacks: [
      attack("a", { helpers: [WIDE] }),
      attack("b", { aimed: true }),
      attack("c", { status: "resolved", resolveAt: NOW - 9e6, summary: over }),
    ],
    spies: [
      {
        id: "s",
        spyName: WIDE,
        targetName: WIDE,
        success: true,
        at: NOW - 9e6,
        mine: false,
        aimed: false,
      },
    ],
  };
  const politics = { leaders: { [banner]: mates[0] }, votes: {}, wars: [] };
  const elected = core.withCrowd(state, { ...state.crowd, politics });
  const foes = { crowd: { cards: [named(battle.human())], taken: {} } };
  const raided = { ...battle.player(), ...foes, reports: [battle.report()] };
  const list = { lang: "fr", state: crowd, onOrder: no, onClose: no, onNews: no, onFriend: no };
  const asks = {
    lang: "fr",
    requests: [friend],
    seen: new Set(),
    isAsking: false,
    onOpen: no,
    onRetry: no,
  };
  const toward = { slot: mates[0], x: 10, y: 10, fromX: 0, fromY: 0 };
  const near = {
    id: "nearAlly",
    target: 10,
    progress: 2,
    challenge: false,
    claimed: false,
    toward,
  };
  const nearing = (lang, more) => [
    "ui/HeroTasks",
    "HeroTasks",
    {
      ...{ lang, taken: null, takes: 0, onClaim: () => null },
      state: { ...state, quests: { day: 12, items: [{ ...near, ...more }] } },
    },
    "ui/HeroesView",
    `HeroTasks-${lang}-${more.progress === undefined ? "a-faire" : "finie"}`,
  ];
  const parts = [
    nearing("fr", {}),
    nearing("fr", { progress: 10 }),
    nearing("en", {}),
    nearing("en", { progress: 10 }),
    [
      "ui/HallOfFame",
      "FameWorldView",
      {
        lang: "fr",
        fame: { world: 2, champion, winner: { ...played.HALL_OF_FAME.winner, members } },
      },
    ],
    [
      "ui/TournamentStandings",
      "TournamentStandings",
      { lang: "fr", world: 2, standings, me: null },
      "ui/TournamentSection",
    ],
    [
      "ui/TournamentMeetings",
      "TournamentMeetings",
      { lang: "fr", lines: [line], mine: "ankylosaur" },
      "ui/TournamentSection",
    ],
    [
      "ui/TournamentMeetings",
      "MeetingDetail",
      { t, lang: "fr", line, mine: "ankylosaur", id: "x" },
      "ui/TournamentSection",
    ],
    ["ui/GazetteApexes", "ApexJournal", { lang: "fr", apexes: [apex] }],
    [
      "ui/GazetteApexes",
      "GazetteHeadline",
      { lang: "fr", land: false, headline: { ...apex, kind: "apexLanded" } },
    ],
    [
      "ui/ChatLineItem",
      "ChatLineItem",
      { line: chat, lang: "fr", now: 9e6, full: false, onAsk: no, onQuote: no },
    ],
    [
      "ui/ChatLineItem",
      "HiddenList",
      { hidden: [{ slot: 12, name: WIDE }], lang: "fr", onAsk: no },
    ],
    ["ui/PoliticsPanel", "PoliticsPanel", { ...list, state }],
    [
      "ui/AllianceSheet",
      "AllianceSheet",
      { ...list, state: elected, part: "politics", news: null, chat: null },
      "ui/AllianceSheet",
      "chef-elu",
    ],
    [
      "ui/AttackBand",
      "AttackSheet",
      { lang: "fr", t, at: NOW + 9e6, now: NOW, who: WIDE, onClose: no },
    ],
    [
      "ui/CutMarches",
      "CutMarches",
      {
        ...{ ...list, state: sent(troopPlayer(), raid(0)), onTarget: no },
        targetOf: () => rivalTarget(around, named(rival)),
      },
      "ui/MapView",
    ],
    ["ui/FeedsPanel", "FeedsPanel", { ...list, state, feeds, onRefresh: no, onOpenBattle: no }],
    ["ui/JournalSheet", "JournalSheet", { ...list, state: raided, isNew: () => true }],
    ["ui/AllianceSheet", "AllianceSheet", { ...list, state, part: "help", news: null, chat: null }],
    ["ui/ContestSheet", "ContestSheet", list],
    ["ui/GazetteSheet", "GazetteSheet", list],
    ["ui/RivalsView", "RivalsView", { ...list, state: around }],
    ["ui/RivalSheet", "RivalSheet", { ...list, state: around, rival }],
    ["ui/FriendList", "FriendList", { ...list, page: friends }],
    ["ui/FriendRequests", "FriendRequests", asks],
    [
      "ui/FriendRaidedSheet",
      "FriendRaidedSheet",
      { lang: "fr", name: WIDE, onOpen: no, onClose: no },
    ],
  ];
  const podium = async () => {
    const { ClosedSpeciesLine } = await get("ui/ClosedSpeciesLine.tsx");
    const species = {
      ...{ name: WIDE, banner, landed: true, landedDay: 21, lineage: "ankylosaur" },
      ...{
        families: [],
        mutations: ["harpoon"],
        zone: 4,
        nucleus: 3,
        power: 900,
        cell: 10,
        kills: 2,
      },
    };
    const line = { t, lang: "fr", species, world: 1, place: "I" };
    return renderToStaticMarkup(
      createElement("ol", { className: "closing-list" }, createElement(ClosedSpeciesLine, line)),
    );
  };
  const shown = [];
  for (const [module, name, props, from = module, as = name] of parts) {
    const View = (await get(`${module}.tsx`))[name];
    const html = renderToStaticMarkup(createElement(View, props));
    shown.push({ name: as, html, module: from });
  }
  shown.push({
    name: "ClosedSeason",
    html: await podium(),
    module: "ui/ClosedSeason",
  });
  const report = battle.report({ at: NOW - 1000, foe: WIDE });
  const facts = { foe: WIDE, attacker: WIDE, defender: WIDE };
  shown.push({
    name: "BattleSheet",
    html: battle.render(report, true, facts, true),
    module: "ui/BattleSheet",
  });
  shown.push({
    name: "BattleSheet-rival",
    html: battle.render(battle.report(), true, undefined, false, foes),
    module: "ui/BattleSheet",
  });
  shown.push(
    {
      name: "InvitedBy",
      module: "ui/InvitedBy",
      props: `({ lang: "fr", invited: { code: "${CODE}", arrival: "elsewhere" }, ask: ${asked({ host: HOST })} })`,
    },
    {
      name: "FriendLinkSheet",
      module: "ui/FriendLinkSheet",
      isAlone: true,
      props: `(() => {
        const state = ${JSON.stringify(state)};
        return {
          ...{ lang: "fr", code: "${CODE}", isHeld: false, onDone: () => undefined },
          store: { subscribe: () => () => undefined, getState: () => state },
          ask: ${asked({ host: { ...HOST, otherOcean: true } })},
        };
      })()`,
    },
    {
      name: "FriendsTab",
      module: "ui/FriendsTab",
      press: ["friends-all", "friend-row-1"],
      props: `(async () => {
        const { createFriendsBook } = await import("/src/game/friendsBook.ts");
        const state = ${JSON.stringify(state)};
        const [seen, never] = [new Set(), () => () => undefined];
        return {
          ...{ lang: "fr", hidden: false, onScene: never, onLeave: never },
          book: createFriendsBook(${asked({ ...friends, requests: [], sent: [] })}, () => 1000),
          store: {
            ...{ subscribe: never, getState: () => state, send: never, takeFriendChests: never },
            ...{ getFriendTaking: () => "none", getFriendChests: () => 0 },
            ...{ getFriendRequests: () => 0, getSeenRequests: () => seen, friendRequestSeen: never },
          },
        };
      })()`,
    },
  );
  await vite.close();
  return shown.filter(({ name }) => new RegExp(ONLY).test(name));
}

const put = ({ name, html = "", module, props, press = [], isAlone = false }) => `(async () => {
  const part = await import("/src/${module}.tsx");
  window.__essai?.unmount();
  delete window.__essai;
  document.querySelector("#root")?.remove();
  document.querySelector("#essai")?.remove();
  const box = document.createElement("div");
  box.id = "essai";
  box.style.cssText = "position:fixed;inset:0;z-index:9999;overflow:auto;background:var(--night)";
  const html = ${JSON.stringify(html)};
  box.innerHTML = "<style>#essai * { animation: none !important }</style>" + html;
  if (!${String(isAlone)} && box.querySelector(".sheet, .note, .battle") === null) {
    const sheet = document.createElement("div");
    sheet.className = "sheet";
    sheet.style.cssText = "margin:0 auto;width:min(100%,560px)";
    sheet.append(...box.children);
    box.append(sheet);
  }
  document.body.append(box);
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  if (${String(props !== undefined)}) {
    const main = await (await fetch("/src/main.tsx")).text();
    const lib = async (name) => (await import(main.match(new RegExp('"([^"]*/' + name + '[.]js[^"]*)"'))[1])).default;
    const [react, dom] = await Promise.all([lib("react"), lib("react-dom_client")]);
    window.__essai = dom.createRoot(box.querySelector(".sheet") ?? box);
    window.__essai.render(react.createElement(part["${name}"], await ${props ?? "null"}));
    await wait(400);
    for (const id of ${JSON.stringify(press)}) {
      box.querySelector('[data-testid="' + id + '"]')?.click();
      await wait(200);
    }
  }
  for (const one of box.querySelectorAll("details")) one.open = true;
  const text = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  const found = new Set();
  let names = 0;
  const range = document.createRange();
  const sheet = [...box.querySelectorAll(".sheet, .note, .battle")].at(-1).getBoundingClientRect();
  while (text.nextNode()) {
    const node = text.currentNode;
    const isName = node.data.includes("${WIDE}");
    names += Number(isName);
    if (isName && getComputedStyle(node.parentElement).fontStyle === "italic") found.add("nom en italique");
    if (getComputedStyle(node.parentElement).textOverflow === "ellipsis") continue;
    if (node.parentElement.closest(".voice-only")) continue;
    range.selectNodeContents(node);
    for (const line of range.getClientRects())
      if (line.width > 1 && line.right > sheet.right + 0.5) found.add("« " + node.data.slice(0, 20) + " » sort");
  }
  for (const one of box.querySelectorAll("*"))
    if (one.scrollWidth > one.clientWidth + 1 && one.clientWidth > 1 && getComputedStyle(one).display !== "inline"
      && !one.closest("svg") && getComputedStyle(one).textOverflow !== "ellipsis" && one.textContent.includes("${WIDE}"))
      found.add("." + one.className + " déborde");
  for (const row of box.querySelectorAll(".politics-row")) {
    const [badge, ...others] = [".badge", ".politics-votes", "button"]
      .map((one) => row.querySelector(one)?.getBoundingClientRect());
    if (badge !== undefined && others.some((one) => one !== undefined && badge.right > one.left
      && badge.left < one.right && badge.bottom > one.top && badge.top < one.bottom))
      found.add("« Chef » recouvre la voix ou le bouton");
  }
  const first = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, (node) =>
    node.data.includes("${WIDE}") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP).nextNode();
  const at = first?.parentElement.getBoundingClientRect();
  if (at && (at.top < 0 || at.bottom > innerHeight)) first.parentElement.scrollIntoView({ block: "center" });
  return { names, found: [...found] };
})()`;

async function main() {
  const shown = await views();
  if (OUT !== null) fs.mkdirSync(OUT, { recursive: true });
  let wrong = 0;
  await alone(PORT, async (browser) => {
    for (const size of SIZES) {
      const page = await browser.page({ ...size, scale: 2, mobile: size.width < 600 });
      await page.before(
        `localStorage.setItem("o27.langue", "fr"); for (const [key, value] of Object.entries(${JSON.stringify(NO_TUTORIAL)})) localStorage.setItem(key, value);`,
      );
      await load(page, `${BASE}/`);
      for (const view of shown) {
        const { names, found } = await page.evaluate(put(view));
        if (names === 0) found.push("aucun nom montré");
        if (found.length > 0)
          console.log(`${view.name} ${String(size.width)} : ${found.join(" ; ")}`);
        wrong += found.length;
        await shoot(page, OUT, size, `large-${view.name}`);
      }
      await page.close();
    }
  });
  console.log(`${String(shown.length)} endroits, ${String(wrong)} écart(s)`);
  process.exit(wrong === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
