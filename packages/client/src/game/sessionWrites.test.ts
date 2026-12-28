import { describe, expect, it } from "vitest";
import { createWorld } from "./addressWorld.fixture";
import { KEPT_KEY, createKeptGames } from "./keptGames";
import type { KeptGames, Reopening } from "./keptGames";
import { BACK, askLink, keptServer, openPage, shelf, tabLocks } from "./keptServer.fixture";
import { MOVE_KEY, readPending } from "./newAddress";
import { cancelGiving, giveGame, lookAt } from "./passageGive";
import { choose, newCode } from "./passageReceive";
import { depsOf, device, openGate, passageServer, reachable } from "./passageServer.fixture";
import { SESSION_KEY, isRecord, loadSession, readSession } from "./session";
import type { Session } from "./session";

const OLD = "origins-27.pages.dev";
const NEW = "origins27.com";
const KEPT = "la partie gardée";
const HERE = "la partie du moment";

const WRITES: Readonly<Record<string, number>> = {
  "game/keptGames.ts": 1,
  "game/newAddressArrive.ts": 1,
  "game/newAddressMove.ts": 4,
  "game/passageCalls.ts": 1,
  "game/passageGive.ts": 1,
  "game/session.ts": 2,
};

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
        readdirSync: (path: URL, how: { recursive: true; encoding: "utf8" }) => string[];
      };
    };
  }
).process.getBuiltinModule("node:fs");

const root = new URL("../", import.meta.url);

const sources = disk
  .readdirSync(root, { recursive: true, encoding: "utf8" })
  .map((name) => name.replaceAll("\\", "/"))
  .filter((name) => /\.tsx?$/.test(name) && !/\.(test|fixture)\.tsx?$/.test(name))
  .map((name) => ({ name, text: disk.readFileSync(new URL(name, root), "utf8") }));

const WRITE = /\b(?:setItem|removeItem|write\w*)\(\s*(?:[\w.]+,\s*)?SESSION_KEY\b/g;

const turns = async (count: number): Promise<void> => {
  for (let turn = 0; turn < count; turn += 1) await new Promise((done) => setTimeout(done, 0));
};

function gate(real: typeof fetch, text: string) {
  let release = (): void => undefined;
  let arrived = (): void => undefined;
  const released = new Promise<void>((resolve) => (release = resolve));
  const reached = new Promise<void>((resolve) => (arrived = resolve));
  let isHeld = false;
  const held = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const body = typeof init?.body === "string" ? init.body : "";
    const mine = !isHeld && `${url} ${body}`.includes(text);
    if (mine) isHeld = true;
    const reply = await real(input, init);
    if (!mine) return reply;
    arrived();
    await released;
    return reply;
  }) as typeof fetch;
  return { fetch: held, reached, release };
}

interface Scene {
  readonly begin: () => Promise<unknown>;
  readonly reached: Promise<unknown>;
  readonly reopen: () => Promise<Reopening>;
  readonly release: () => void;
  readonly reload: () => Promise<unknown>;
  readonly alive: () => Promise<readonly string[]>;
  readonly reused: () => readonly string[];
  readonly wanted: readonly string[];
  readonly gone?: string;
}

interface Case {
  readonly name: string;
  readonly writes: string;
  readonly scene: (withLocks: boolean) => Promise<Scene>;
}

const keptOf = (session: Session) => ({ session, since: 1, told: true });

const firstOf = (games: KeptGames, session: Session) => {
  const game = games.list().find((one) => one.session.refresh === session.refresh);
  if (game === undefined) throw new Error("aucune partie gardée");
  return game;
};

function atHome(withLocks: boolean, held: string | null) {
  const server = keptServer();
  server.add("A", { game: 11, harvests: 40 });
  server.add("B", { game: 22, harvests: 7 });
  const [a, b] = [server.issue("A"), server.issue("B")];
  const storage = shelf({ [SESSION_KEY]: JSON.stringify(b) });
  storage.setItem(KEPT_KEY, JSON.stringify([keptOf(a)]));
  const locks = withLocks ? tabLocks() : null;
  const door = gate(server.fetchLike, held ?? b.refresh);
  const tab = (more: Parameters<typeof openPage>[2] = {}) =>
    openPage(server, storage, { locks, ...more });
  const heldTab = (more: Parameters<typeof openPage>[2] = {}) =>
    openPage({ ...server, fetchLike: door.fetch }, storage, { locks, ...more });
  const other = tab();
  const names: Readonly<Record<string, string>> = { A: KEPT, B: HERE };
  const scene = {
    ...{ reached: door.reached, release: door.release, wanted: [KEPT, HERE] },
    reopen: () => other.kept.reopen(firstOf(other.kept, a)),
    reload: () =>
      tab()
        .fetchState()
        .catch(() => undefined),
    alive: () => {
      const text = [...storage.items.values()].join("\n");
      const live = [...server.tokens].filter(([key, { state }]) => {
        return state === "live" && text.includes(`"${key}"`);
      });
      return Promise.resolve(live.map(([, { player }]) => names[player] ?? player));
    },
    reused: () => server.reused,
  };
  return { server, storage, tab, heldTab, a, b, scene };
}

const HOME_CASES: readonly Case[] = [
  {
    name: "la création d'un compte neuf",
    writes: "game/session.ts",
    scene: (withLocks) => {
      const { storage, heldTab, scene } = atHome(withLocks, "/auth/v1/signup");
      storage.setItem(SESSION_KEY, "");
      const page = heldTab();
      return Promise.resolve({ ...scene, begin: () => page.fetchState(), wanted: [KEPT] });
    },
  },
  {
    name: "le renouvellement de la session",
    writes: "game/session.ts",
    scene: (withLocks) => {
      const { server, heldTab, b, scene } = atHome(withLocks, null);
      server.accesses.delete(b.access);
      const page = heldTab();
      return Promise.resolve({ ...scene, begin: () => page.fetchState() });
    },
  },
  {
    name: "la réécriture d'une session que l'appareil avait refusée",
    writes: "game/session.ts",
    scene: async (withLocks) => {
      const { server, storage, tab, a, b, scene } = atHome(withLocks, null);
      const page = tab();
      server.accesses.delete(b.access);
      storage.refuses.add(SESSION_KEY);
      await page.fetchState();
      storage.refuses.clear();
      return {
        ...{ ...scene, begin: () => Promise.resolve(), reached: Promise.resolve() },
        reopen: () => page.kept.reopen(firstOf(page.kept, a)),
        release: () => page.kept.list(),
        reload: async () => {
          await page.fetchState().catch(() => undefined);
          await scene.reload();
        },
      };
    },
  },
  {
    name: "l'arrivée d'un lien",
    writes: "game/session.ts",
    scene: async (withLocks) => {
      const { server, storage, heldTab, scene } = atHome(withLocks, "auth_code");
      server.add("D", { game: 44, harvests: 5, email: "ada@exemple.test" });
      await askLink(server, storage);
      const page = heldTab(BACK);
      const wanted = [KEPT, HERE, "D"];
      return { ...scene, begin: () => page.fetchState(), wanted };
    },
  },
  {
    name: "la suppression du compte",
    writes: "game/session.ts",
    scene: (withLocks) => {
      const { heldTab, scene } = atHome(withLocks, "/supprimer");
      const page = heldTab();
      const begin = () => page.community.deleteAccount();
      return Promise.resolve({ ...scene, begin, wanted: [KEPT], gone: HERE });
    },
  },
  {
    name: "une nouvelle partie après une session perdue",
    writes: "game/session.ts",
    scene: async (withLocks) => {
      const { server, tab, scene } = atHome(withLocks, null);
      const page = tab();
      server.players.delete("B");
      server.accesses.clear();
      await page.fetchState().catch(() => undefined);
      if (!page.session.lost()) throw new Error("la session n'est pas perdue");
      return {
        ...{ ...scene, begin: () => Promise.resolve(), reached: Promise.resolve() },
        ...{ release: page.session.startOver, wanted: [KEPT] },
      };
    },
  },
  {
    name: "la réouverture d'une autre partie",
    writes: "game/keptGames.ts",
    scene: (withLocks) => {
      const { server, storage, heldTab, a, scene } = atHome(withLocks, '"R3"');
      server.add("E", { game: 55, harvests: 3 });
      const e = server.issue("E");
      storage.setItem(KEPT_KEY, JSON.stringify([keptOf(a), keptOf(e)]));
      const page = heldTab();
      const begin = () => page.kept.reopen(firstOf(page.kept, e));
      const reached = withLocks ? scene.reached : Promise.resolve();
      return Promise.resolve({ ...scene, begin, reached, wanted: [KEPT, HERE, "E"] });
    },
  },
];

type World = ReturnType<typeof createWorld>;

const sessionsIn = (storage: ReturnType<World["storageOf"]>): readonly Session[] => {
  const kept: unknown = JSON.parse(storage.getItem(KEPT_KEY) ?? "[]");
  const listed = Array.isArray(kept) ? kept.map((one) => (isRecord(one) ? one.session : null)) : [];
  const leaving = readPending(storage)?.session ?? null;
  return [loadSession(storage, SESSION_KEY), ...listed.map(readSession), leaving].filter(
    (one) => one !== null,
  );
};

function between(withLocks: boolean, at: typeof OLD | typeof NEW, held: string) {
  const world = createWorld();
  const [mine, kept] = [world.server.player(true, 7), world.server.player(true, 40)];
  world.storageOf(OLD).setItem(SESSION_KEY, JSON.stringify(mine));
  world.storageOf(at).setItem(KEPT_KEY, JSON.stringify([keptOf(kept)]));
  const users = [
    [world.server.userOf(kept.access), KEPT],
    [world.server.userOf(mine.access), HERE],
  ] as const;
  const door = gate(world.server.fetch, held);
  const bare = withLocks ? {} : { locks: undefined };
  const visit = (page: string) => world.visit(page, "", bare);
  const heldVisit = (page: string) => world.visit(page, "", { ...bare, fetch: door.fetch });
  const urlAfter = async (page: string): Promise<string> => {
    const seen = await visit(page);
    if (seen.kind !== "went") throw new Error(`pas de départ depuis ${page}`);
    return seen.url;
  };
  const follow = async (page: string): Promise<void> => {
    let seen = await visit(page);
    for (let hop = 0; hop < 6 && seen.kind === "went"; hop += 1) seen = await visit(seen.url);
  };
  const games = createKeptGames({
    storage: world.storageOf(at),
    post: (path, body, token) =>
      world.server.fetch(`https://jeu.test${path}`, {
        body: JSON.stringify(body),
        headers: token === null ? {} : { Authorization: `Bearer ${token}` },
      }),
    now: () => world.clock.now,
    held: () => loadSession(world.storageOf(at), SESSION_KEY),
    former: at === OLD,
    ...(withLocks ? { locks: world.locksOf(at) } : {}),
  });
  const scene = {
    ...{ reached: door.reached, release: door.release, wanted: [KEPT, HERE] },
    reopen: () => games.reopen(firstOf(games, kept)),
    reload: () => follow(`https://${at}/`),
    alive: async () => {
      const found = [NEW, OLD].flatMap((host) => sessionsIn(world.storageOf(host)));
      const alive: string[] = [];
      for (const [user, name] of users) {
        const session = found.find(({ access }) => world.server.userOf(access) === user);
        if ((await world.server.renews(session?.refresh)) === 200) alive.push(name);
      }
      return alive;
    },
    reused: () => world.server.state.reused,
  };
  return { world, mine, visit, heldVisit, urlAfter, scene };
}

const departure = async (urlAfter: (page: string) => Promise<string>): Promise<string> =>
  urlAfter(await urlAfter(`https://${OLD}/`));

async function handingOff(withLocks: boolean, held: string): Promise<Scene> {
  const { world, mine, heldVisit, urlAfter, scene } = between(withLocks, OLD, held);
  const page = await departure(urlAfter);
  if (held === "") throw new Error("rien n'est retenu");
  if (loadSession(world.storageOf(OLD), SESSION_KEY)?.refresh !== mine.refresh)
    throw new Error("la partie est déjà partie");
  return { ...scene, begin: () => heldVisit(page) };
}

async function comingBack(withLocks: boolean, late: boolean): Promise<Scene> {
  const { world, visit, heldVisit, urlAfter, scene } = between(withLocks, OLD, "reprendre");
  const arrival = await urlAfter(await departure(urlAfter));
  if (late) world.advance(6 * 60_000);
  else await visit(arrival);
  if (world.storageOf(OLD).getItem(MOVE_KEY) === "") throw new Error("déménagement déjà soldé");
  const begin = (): Promise<unknown> => {
    const slow = heldVisit(`https://${OLD}/`);
    const quick = scene.reached.then(() => visit(`https://${OLD}/`));
    return Promise.all([slow, quick]);
  };
  return { ...scene, begin };
}

const MOVE_CASES: readonly Case[] = [
  {
    name: "l'arrivée d'une partie à la nouvelle adresse",
    writes: "game/newAddressArrive.ts",
    scene: async (withLocks) => {
      const { world, heldVisit, urlAfter, scene } = between(withLocks, NEW, "prendre");
      const arrival = await urlAfter(await departure(urlAfter));
      world.storageOf(NEW).setItem(SESSION_KEY, JSON.stringify(world.server.player()));
      return { ...scene, begin: () => heldVisit(arrival) };
    },
  },
  {
    name: "l'échange d'un code renvoyé",
    writes: "game/newAddressArrive.ts",
    scene: async (withLocks) => {
      const { world, heldVisit, urlAfter, scene } = between(withLocks, NEW, "prendre");
      await urlAfter(await departure(urlAfter));
      const pending: unknown = JSON.parse(world.storageOf(OLD).getItem(MOVE_KEY) ?? "null");
      const given = isRecord(pending) ? readSession(pending.session) : null;
      world.server.expireAccess(given?.access ?? "");
      const back = await urlAfter(`https://${OLD}/`);
      return { ...scene, begin: () => heldVisit(back) };
    },
  },
  {
    name: "le départ, au renouvellement",
    writes: "game/newAddressMove.ts",
    scene: (withLocks) => handingOff(withLocks, "refresh_token"),
  },
  {
    name: "le départ, au dépôt",
    writes: "game/newAddressMove.ts",
    scene: (withLocks) => handingOff(withLocks, "donner"),
  },
  {
    name: "le retour d'une partie jamais partie",
    writes: "game/newAddressMove.ts",
    scene: (withLocks) => comingBack(withLocks, true),
  },
  {
    name: "le suivi d'une partie arrivée",
    writes: "game/newAddressMove.ts",
    scene: (withLocks) => comingBack(withLocks, false),
  },
];

async function passing(withLocks: boolean, held: string, role: "gives" | "receives") {
  const server = passageServer();
  server.add("A", { game: 11, harvests: 40 });
  server.add("B", { game: 22, harvests: 7 });
  server.add("D", { game: 44, harvests: 5 });
  const [a, b, d] = [server.issue("A"), server.issue("B"), server.issue("D")];
  const [mine, far] = [device(b), device(d)];
  const at = withLocks ? mine : { ...mine, locks: undefined };
  mine.storage.setItem(KEPT_KEY, JSON.stringify([keptOf(a)]));
  const door = gate(server.fetchLike, held);
  const slow = depsOf({ ...server, fetchLike: door.fetch }, at);
  const [taker, giver] = role === "gives" ? [far, mine] : [mine, far];
  const shown = await newCode(depsOf(server, taker), false);
  if (shown.kind !== "code") throw new Error("pas de code");
  const quick = depsOf(server, giver);
  const seen = await lookAt(quick, shown.code);
  if (seen.kind !== "confirm") throw new Error("code refusé");
  const { code, by } = seen;
  const games = createKeptGames({
    ...depsOf(server, at),
    ...{ former: false, held: () => loadSession(mine.storage, SESSION_KEY) },
  });
  const scene = {
    ...{ reached: door.reached, release: door.release },
    reopen: () => games.reopen(firstOf(games, a)),
    reload: () => openGate(server, mine).rest(),
    alive: () => Promise.resolve(reachable(server, mine.storage)),
    reused: () => server.reused,
  };
  return { slow, quick, code, by, server, scene };
}

const PASSAGE_CASES: readonly Case[] = [
  {
    name: "le don d'une partie à l'application",
    writes: "game/passageGive.ts",
    scene: async (withLocks) => {
      const { slow, code, by, scene } = await passing(withLocks, "donner", "gives");
      return { ...scene, begin: () => giveGame(slow, code, by), wanted: ["A", "B"] };
    },
  },
  {
    name: "une partie donnée, puis gardée ici",
    writes: "game/passageCalls.ts",
    scene: async (withLocks) => {
      const { slow, quick, code, by, scene } = await passing(withLocks, "reprendre", "gives");
      await giveGame(quick, code, by);
      return { ...scene, begin: () => cancelGiving(slow), wanted: ["A", "B"] };
    },
  },
  {
    name: "la réception d'une partie",
    writes: "game/passageCalls.ts",
    scene: async (withLocks) => {
      const { slow, quick, code, by, scene } = await passing(
        withLocks,
        '"choisi":true',
        "receives",
      );
      await giveGame(quick, code, by);
      return { ...scene, begin: () => choose(slow, "coming"), wanted: ["A", "D"], gone: "B" };
    },
  },
];

const CASES = [...HOME_CASES, ...MOVE_CASES, ...PASSAGE_CASES];

describe("qui écrit la session de l'appareil (ADR 0238)", () => {
  it("chaque écriture de SESSION_KEY a son cas", () => {
    const written = sources
      .map(({ name, text }) => [name, text.match(WRITE)?.length ?? 0] as const)
      .filter(([, count]) => count > 0);
    expect(Object.fromEntries(written)).toEqual(WRITES);
    const named = sources.filter(({ text }) => text.includes('"o27.session.v1"'));
    expect(named.map(({ name }) => name)).toEqual(["game/session.ts"]);
    for (const [name, count] of Object.entries(WRITES))
      expect(CASES.filter(({ writes }) => writes === name).length).toBeGreaterThanOrEqual(count);
  });

  describe.each([
    ["avec les verrous", true],
    ["sans verrous", false],
  ])("%s", (_, withLocks) => {
    it.each(CASES)("rouvrir pendant $name : aucune partie ne perd sa clé", async ({ scene }) => {
      const run = await scene(withLocks);
      const acting = run.begin();
      await run.reached;
      await turns(10);
      const reopening = run.reopen();
      await Promise.race([reopening, turns(10)]);
      run.release();
      await Promise.allSettled([acting, reopening]);
      await run.reload();
      const alive = await run.alive();
      expect(alive).toEqual(expect.arrayContaining([...run.wanted]));
      if (run.gone !== undefined) expect(alive).not.toContain(run.gone);
      expect(run.reused()).toEqual([]);
    });
  });
});
