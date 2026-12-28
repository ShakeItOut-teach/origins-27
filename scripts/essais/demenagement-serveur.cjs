const { PAGE } = require("./amis-serveur.cjs");

const OLD = "origins-27.pages.dev";
const NEW = "origins27.com";
const PREFIX = "/__serveur";
const CUT_OFF = ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"];

const prepare = (stored) => `(() => {
  const mine = ${JSON.stringify(stored)}[location.hostname];
  if (mine === undefined) return;
  if (sessionStorage.getItem("essai") === null) {
    sessionStorage.setItem("essai", "1");
    localStorage.clear();
    for (const [key, value] of Object.entries(mine)) localStorage.setItem(key, value);
  }
  const real = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = new URL(String(input?.url ?? input), location.href);
    return url.hostname.endsWith("supabase.co")
      ? real("${PREFIX}" + url.pathname + url.search, init)
      : real(input, init);
  };
})();`;

const headerOf = (request, name) =>
  Object.entries(request.headers).find(([key]) => key.toLowerCase() === name)?.[1];

function gameAnswer(route, { visit, given }) {
  if (route === "passage") return { status: given };
  if (route === "etat") return { ...visit, created: false };
  if (route === "amis") return PAGE;
  if (route === "nom") return { status: "done", name: null, nextAt: null };
  return { state: visit.state, outcome: { ok: true } };
}

async function serverAnswer(world, path, request) {
  const { fake } = world;
  const authorization = headerOf(request, "authorization");
  const route = /\/jeu\/(\w+)$/.exec(path)?.[1];
  if (route !== undefined && !["demenagement", "supprimer", "notifications"].includes(route)) {
    const user = fake.userOf(authorization?.replace("Bearer ", "") ?? "");
    const isKnown = user !== undefined && !fake.users.get(user).deleted;
    return isKnown
      ? new Response(JSON.stringify(gameAnswer(route, world)))
      : new Response("{}", { status: 401 });
  }
  return fake.fetch(`${world.url}${path}`, {
    method: request.method,
    headers: authorization === undefined ? {} : { Authorization: authorization },
    body: request.postData ?? "null",
  });
}

async function fulfill(page, requestId, response) {
  const type = response.headers.get("content-type") ?? "application/json";
  await page.call("Fetch.fulfillRequest", {
    requestId,
    responseCode: response.status,
    responseHeaders: [{ name: "Content-Type", value: type }],
    body: Buffer.from(await response.arrayBuffer()).toString("base64"),
  });
}

async function answer(page, world, base, { requestId, request }) {
  const cut = () => page.call("Fetch.failRequest", { requestId, errorReason: "Failed" });
  const url = new URL(request.url);
  if (![OLD, NEW].includes(url.hostname) || url.pathname === "/sw.js") return cut();
  const path = url.pathname + url.search;
  if (!url.pathname.startsWith(PREFIX)) {
    const late = Object.keys(world.files).find((name) => url.pathname.includes(name));
    const fate = late === undefined ? "open" : world.files[late];
    if (fate === "hold") return undefined;
    return fate === "cut" ? cut() : fulfill(page, requestId, await fetch(`${base}${path}`));
  }
  const fate = world.fate(path, request.postData ?? "");
  if (fate === "hold") return undefined;
  if (fate === "cut") return cut();
  const response = await serverAnswer(world, path.slice(PREFIX.length), request);
  return fate === "lose" ? cut() : fulfill(page, requestId, response);
}

async function plug(page, world, base, stored) {
  await page.call("Network.enable");
  await page.call("Network.setCacheDisabled", { cacheDisabled: true });
  for (const host of [OLD, NEW])
    await page.call("Storage.clearDataForOrigin", {
      origin: `https://${host}`,
      storageTypes: "all",
    });
  page.on("Fetch.requestPaused", (paused) => {
    answer(page, world, base, paused).catch((error) => {
      if (!world.isOver) world.problems.push(`${paused.request.url} : ${error.message}`);
    });
  });
  await page.call("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
  await page.before(prepare(stored));
}

function createWorld({ createServer, SERVER }, visit) {
  const clock = { now: Date.now() };
  const world = {
    fake: createServer(() => clock.now),
    url: SERVER.url,
    visit,
    given: "waiting",
    files: { AddressMoveSheet: "open", "texts-": "open" },
    fate: () => "open",
    problems: [],
    isOver: false,
  };
  const moving = (fate) => {
    world.fate = (path) => (path.endsWith("/jeu/demenagement") ? fate : "open");
  };
  return {
    ...{ world, moving },
    taking: (fate) => {
      world.fate = (_, body) => (body.includes('"prendre"') ? fate : "open");
    },
    later: (ms) => {
      clock.now += ms;
    },
    expireMove: () => {
      const move = [...world.fake.moves.values()].at(-1);
      world.fake.expireAccess(move.session.access);
    },
  };
}

module.exports = { CUT_OFF, NEW, OLD, createWorld, plug };
