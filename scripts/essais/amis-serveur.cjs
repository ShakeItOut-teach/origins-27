const path = require("node:path");

const CLIENT = path.join(__dirname, "../../packages/client");
const DAY = 86_400_000;
const LONG = "Phosphovorella des Abysses";
const LOOKS = [
  { figure: "tyrannosaur", water: "cobalt", outline: "ferns" },
  { figure: "heros-megalodon", water: "night", outline: "cilia" },
  { figure: "cell", water: "cobalt", outline: "membrane" },
  { figure: "heros-ammonite", water: "cobalt", outline: "membrane" },
  { figure: "heros-limule", water: "night", outline: "ferns" },
];
const NAMES = ["Vorticella", LONG, "Chemomonas", "Otzi", "Lumivore du Nord"];
const SLOTS = [12, 40, 61, 77, 90];

const face = (index) => ({
  name: NAMES[index % NAMES.length],
  portrait: LOOKS[index % LOOKS.length],
  hue: (index * 70 + 20) % 360,
});
const asker = (index) => ({ ...face(index), slot: SLOTS[index] });
const friend = (index, more = {}) => ({ id: index + 1, ...face(index), ...more });

async function makeStates() {
  const { createServer } = await import(
    `file://${path.join(CLIENT, "node_modules/vite/dist/node/index.js")}`
  );
  const vite = await createServer({
    root: CLIENT,
    server: { middlewareMode: true, ws: false },
    appType: "custom",
    logLevel: "error",
  });
  const core = await vite.ssrLoadModule("@o27/core");
  const now = Date.now();
  const born = (seed, slot) =>
    core.createPlayer(seed, now - 12 * DAY, now, { worldSeed: 27, slot });
  const state = (tier) => {
    const mine = born(7, 4);
    const cards = SLOTS.map((slot, index) => {
      const card = core.humanCard({ ...born(slot, slot), tier: 9, shieldUntil: 0 });
      const scores = Object.fromEntries(
        Object.keys(card.scores).map((id) => [id, 900_000 - index]),
      );
      return { ...card, ...face(index), scores, tier: 9 };
    });
    const harvests = { 1: 0, 3: 2, 4: 5 }[tier] ?? 200;
    const shown = { ...mine, tier, energy: 10, counters: { ...mine.counters, harvests } };
    return core.withCrowd(shown, { cards });
  };
  const withChests = (made, { count, gives }) => {
    for (let opened = 20; opened < 400; opened++) {
      const heroes = { ...made.heroes, chests: count, arrival: 0, opened, owned: {} };
      const { events } = core.openHeroChests({ ...made, heroes }, 1);
      const isWhole = events.some(({ type }) => type === "heroGained");
      if (isWhole === (gives === "hero")) return { ...made, heroes };
    }
    throw new Error(`aucun coffre ne donne : ${gives}`);
  };
  const build = (tier, chests) => {
    const made = chests === undefined ? state(tier) : withChests(state(tier), chests);
    return { state: made, absence: core.summarizeAbsence(made, made) };
  };
  return { build, load: (id) => vite.ssrLoadModule(id), close: () => vite.close() };
}

const PAGE = {
  ...{ status: "done", code: "K7PM2Q", counted: 0, paid: 0, chests: 0 },
  ...{ friends: [], news: [], requests: [], sent: [] },
};

const stub = (scene) => `(() => {
  const scene = ${JSON.stringify(scene)};
  localStorage.clear();
  localStorage.setItem("o27.langue", scene.lang);
  localStorage.setItem("o27.session.v1", JSON.stringify({ access: "essai", refresh: "essai" }));
  for (const [key, value] of Object.entries(scene.local)) localStorage.setItem(key, value);
  const real = window.fetch.bind(window);
  const told = (window.__demandes = []);
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
  const never = () => new Promise(() => undefined);
  const say = (word) => word === "attente" ? never() : word === "panne" ? json({}, 500) : json(word);
  const world = window.__monde = { page: scene.page, word: scene.word, host: scene.host ?? null };
  const answer = (path, body) => {
    told.push([path, body]);
    if (path === "etat") return json({ ...scene.visit, ...scene.told, created: scene.created === true, ...(scene.created ? { friend: "near" } : {}) });
    if (path !== "amis") return json({ state: scene.visit.state, outcome: { ok: true } });
    if ("regarder" in body) {
      const { host } = world;
      return typeof host === "string" ? say(host) : json({ status: "done", host });
    }
    if ("finir" in body) return say(world.word);
    if ("demander" in body || "repondre" in body) {
      if (scene.after !== undefined && typeof world.word === "object") world.page = scene.after;
      return say(world.word);
    }
    return say(world.page);
  };
  window.fetch = (input, init) => {
    const url = String(input?.url ?? input);
    if (!url.includes("supabase.co")) return real(input, init);
    const path = /jeu\\/(\\w+)/.exec(url)?.[1] ?? "";
    return Promise.resolve(answer(path, init?.body ? JSON.parse(init.body) : {}));
  };
})();`;

module.exports = { LONG, PAGE, SLOTS, asker, face, friend, makeStates, stub };
