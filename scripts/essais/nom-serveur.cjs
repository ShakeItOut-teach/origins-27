const DAY = 86_400_000;
const WIDE = "WWWWWWWWWWWWWWWW";
const MINE = 4;

const names = (scene) => `(() => {
  const real = window.fetch.bind(window);
  const world = window.__nom = ${JSON.stringify(scene)};
  const told = (window.__noms = []);
  const json = (body, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));
  const shown = () => ({
    status: "done",
    name: world.name,
    nextAt: world.nextIn === null ? null : Date.now() + world.nextIn,
  });
  const keep = (name) => {
    world.name = name;
    world.nextIn = ${String(7 * DAY)};
  };
  const choose = (name) => {
    const { word } = world;
    if (word === "attente") return new Promise(() => undefined);
    if (word === "panne") return json({}, 500);
    if (word === "trop") return json({}, 429);
    if (word === "perdue") {
      keep(name);
      return Promise.reject(new TypeError("coupure"));
    }
    if (word === "done") keep(name);
    const answer = json({ ...shown(), chosen: word });
    return new Promise((done) => setTimeout(() => done(answer), world.slow));
  };
  const visited = async (input, init) => {
    const visit = await (await real(input, init)).json();
    return json({ ...visit, state: { ...visit.state, seed: world.seed } });
  };
  window.fetch = (input, init) => {
    const url = String(input?.url ?? input);
    if (world.seed !== undefined && /jeu\\/etat$/.test(url)) return visited(input, init);
    if (!/jeu\\/nom$/.test(url)) return real(input, init);
    const body = init?.body ? JSON.parse(init.body) : {};
    told.push(body);
    if ("choisir" in body) return choose(body.choisir);
    if (world.read === "attente") return new Promise(() => undefined);
    if (world.read === "panne") return json({}, 500);
    return json(shown());
  };
})();`;

function wearing(visit, name, species = "Lycocaris pelagica") {
  const { state } = visit;
  const [first] = state.crowd.cards;
  const others = state.crowd.cards.filter(({ slot }) => slot !== MINE);
  const mine = { ...first, slot: MINE, name, species };
  return { ...visit, state: { ...state, crowd: { ...state.crowd, cards: [mine, ...others] } } };
}

function wide(visit, name = WIDE) {
  const { state } = visit;
  const cards = state.crowd.cards.map((card, index) => ({
    ...card,
    name,
    zone: 0,
    x: -101 + index * 2,
    y: index % 2 === 0 ? 77 : 81,
    species: "Lycocaris pelagica",
  }));
  return { ...visit, state: { ...state, crowd: { ...state.crowd, cards } } };
}

module.exports = { DAY, WIDE, names, wearing, wide };
