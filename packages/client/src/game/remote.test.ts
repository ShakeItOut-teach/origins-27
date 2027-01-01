import {
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  deserializeState,
  drawQuests,
  seasonEndsAt,
  serializeState,
  summarizeAbsence,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { PLAIN_PORTRAIT } from "@o27/data";
import type { Order, SanctionNoticeRead } from "@o27/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApi } from "./api";
import { SAVE_KEY, createStore } from "./store";
import type { Remote } from "./store";

function memory(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
    removeItem: (key: string) => {
      items.delete(key);
    },
  };
}

const START = 1_000_000;
const HOUR = 3_600_000;

/** Un faux serveur : le vrai moteur, sa propre horloge, et la liste de ce qu'il a reçu. */
function fakeServer(
  options: {
    clockAhead?: number;
    sugarBonus?: number;
    sanction?: SanctionNoticeRead;
    state?: PlayerState;
  } = {},
) {
  const ahead = options.clockAhead ?? 0;
  let state: PlayerState = options.state ?? createPlayer(99, START, START + ahead);
  const received: { id: string; order: Order }[] = [];
  const seen = new Map<string, boolean>();
  let failures = 0;
  const serverNow = (): number => Date.now() + ahead;
  const remote: Remote = {
    fetchState() {
      const before = state;
      const step = advance(state, Math.max(serverNow(), state.now));
      state = step.state;
      const absence = summarizeAbsence(state, before);
      return Promise.resolve({ state, absence, sanction: options.sanction ?? null });
    },
    sendOrder(id, order) {
      if (failures > 0) {
        failures -= 1;
        return Promise.reject(new Error("réseau coupé"));
      }
      received.push({ id, order });
      if (!seen.has(id)) {
        const now = Math.max(serverNow(), state.now);
        const result = applyOrder(advance(state, now).state, order, now);
        seen.set(id, result.ok);
        if (result.ok) state = result.state;
        if (options.sugarBonus !== undefined) {
          state = {
            ...state,
            resources: { ...state.resources, sugar: state.resources.sugar + options.sugarBonus },
          };
        }
      }
      return Promise.resolve({ state, refused: seen.get(id) === false });
    },
  };
  return {
    remote,
    received,
    failNext: (count: number) => {
      failures = count;
    },
    become: (next: PlayerState) => {
      state = next;
    },
    getState: () => state,
  };
}

function setup(
  server: ReturnType<typeof fakeServer>,
  saved?: Record<string, string>,
  storage = memory(saved),
) {
  let n = 0;
  const store = createStore({
    clock: () => Date.now(),
    storage,
    newSeed: () => 1,
    remote: server.remote,
    newId: () => `ordre-${String((n += 1))}`,
  });
  return store;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});
afterEach(() => {
  vi.useRealTimers();
});

describe("un ordre lié au précédent (ADR 0177)", () => {
  const claim: Order = { type: "claimQuest", index: 0 };
  const open: Order = { type: "openHeroChest", count: 1 };
  const game = (claimed: boolean, chests: number): PlayerState => {
    const born = createPlayer(99, START, START);
    const drawn = drawQuests({ ...born, tier: 8 }, 0);
    const items = drawn.items.map((quest, index) =>
      index === 0 ? { ...quest, progress: quest.target, claimed } : quest,
    );
    const heroes = { ...born.heroes, chests, arrival: 0 };
    return {
      ...born,
      tier: 8,
      organelles: { ...born.organelles, symbiosome: 1 },
      quests: { ...drawn, items },
      heroes,
    };
  };
  const play = async (server: ReturnType<typeof fakeServer>, device: PlayerState) => {
    const store = setup(server, { [SAVE_KEY]: serializeState(device) });
    expect(store.send(claim).ok).toBe(true);
    expect(store.send(open, true).ok).toBe(true);
    await vi.advanceTimersByTimeAsync(10_000);
    return store;
  };

  it("une quête refusée par le serveur n'ouvre aucun coffre en attente", async () => {
    const server = fakeServer({ state: game(true, 3) });
    const store = await play(server, game(false, 3));
    expect(server.received.map((entry) => entry.order.type)).toEqual(["claimQuest"]);
    expect(server.getState().heroes.chests).toBe(3);
    expect(store.getState().heroes.chests).toBe(3);
  });

  it("la quête acceptée : le coffre s'ouvre, même après un envoi raté", async () => {
    const server = fakeServer({ state: game(false, 3) });
    server.failNext(1);
    await play(server, game(false, 3));
    expect(server.received.map((entry) => entry.order.type)).toEqual([
      "claimQuest",
      "openHeroChest",
    ]);
    expect(server.getState().heroes.chests).toBe(3);
  });
});

describe("jeu branché sur le serveur", () => {
  it("attend le serveur avant de montrer la cellule d'un nouveau joueur", async () => {
    const server = fakeServer();
    const store = setup(server);
    expect(store.isReady()).toBe(false);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    expect(store.isReady()).toBe(true);
    expect(store.getState().seed).toBe(99);
    stop();
  });

  it("le toucher est compté tout de suite, puis envoyé en un seul ordre groupé", async () => {
    const server = fakeServer();
    const store = setup(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);

    for (let tap = 0; tap < 5; tap += 1) {
      await vi.advanceTimersByTimeAsync(120);
      expect(store.send({ type: "harvest", taps: 1 }).ok).toBe(true);
    }
    expect(store.getState().resources.sugar).toBe((5 * MICRO) / 10);

    await vi.advanceTimersByTimeAsync(1500);
    const taps = server.received.map((entry) =>
      entry.order.type === "harvest" ? entry.order.taps : 0,
    );
    expect(taps.reduce((sum, value) => sum + value, 0)).toBe(5);
    expect(server.received.length).toBeLessThan(5);
    expect(server.getState().counters.harvests).toBe(5);
    stop();
  });

  it("garde la sanction pas encore vue que la visite apporte, et rien sans elle (R-142d2)", async () => {
    const sanction = { id: 3, sorte: "avertissement" };
    const warned = setup(fakeServer({ sanction }));
    expect(warned.getSanction()).toBeNull();
    const stop = warned.start();
    await vi.advanceTimersByTimeAsync(10);
    expect(warned.getSanction()).toEqual(sanction);
    stop();
    const plain = setup(fakeServer());
    const stopPlain = plain.start();
    await vi.advanceTimersByTimeAsync(10);
    expect(plain.getSanction()).toBeNull();
    stopPlain();
  });

  it("si le serveur répond autre chose que la prévision, l'écran suit le serveur", async () => {
    const server = fakeServer({ sugarBonus: 7 * MICRO });
    const store = setup(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(200);

    store.send({ type: "harvest", taps: 1 });
    expect(store.getState().resources.sugar).toBe(MICRO / 10);
    await vi.advanceTimersByTimeAsync(1500);
    expect(store.getState().resources.sugar).toBe(7 * MICRO + MICRO / 10);
    stop();
  });

  it("un envoi raté est réessayé avec le même identifiant, et compté une seule fois", async () => {
    const server = fakeServer();
    const store = setup(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(200);

    server.failNext(2);
    store.send({ type: "harvest", taps: 1 });
    await vi.advanceTimersByTimeAsync(12_000);
    expect(server.received.map((entry) => entry.id)).toEqual(["ordre-1"]);
    expect(server.getState().counters.harvests).toBe(1);
    expect(store.getState().counters.harvests).toBe(1);
    stop();
  });

  it("garde la prévision tant que des ordres attendent, sans retour en arrière à l'écran", async () => {
    const server = fakeServer();
    const store = setup(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(200);

    server.failNext(1);
    store.send({ type: "harvest", taps: 1 });
    await vi.advanceTimersByTimeAsync(1000);
    store.send({ type: "harvest", taps: 1 });
    expect(store.getState().resources.sugar).toBe((2 * MICRO) / 10);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(store.getState().resources.sugar).toBe((2 * MICRO) / 10);
    expect(server.getState().counters.harvests).toBe(2);
    stop();
  });

  it("se cale sur l'horloge du serveur quand celle de l'appareil est fausse", async () => {
    const server = fakeServer({ clockAhead: 3_600_000 });
    const store = setup(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(500);
    expect(store.getState().now).toBeGreaterThanOrEqual(START + 3_600_000);
    expect(store.send({ type: "harvest", taps: 1 }).ok).toBe(true);
    stop();
  });
});

describe("dialogue avec le serveur", () => {
  function fakeFetch(handler: (url: string, token: string | null) => [number, unknown]) {
    const calls: string[] = [];
    const fetchLike = ((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const headers = new Headers(init?.headers);
      const token = headers.get("Authorization")?.replace("Bearer ", "") ?? null;
      calls.push(url.replace("https://serveur.test", ""));
      const [status, body] = handler(url, token);
      return Promise.resolve(new Response(JSON.stringify(body), { status }));
    }) as typeof fetch;
    return { fetchLike, calls };
  }

  const state = createPlayer(5, START, START);
  const absence = summarizeAbsence(state, state);

  it("crée un compte anonyme à la première visite et le garde sur l'appareil", async () => {
    const storage = memory();
    const { fetchLike, calls } = fakeFetch((url, token) => {
      if (url.includes("/auth/v1/signup")) return [200, { access_token: "A", refresh_token: "R" }];
      return token === "A" ? [200, { state, absence }] : [401, {}];
    });
    const api = createApi({
      former: false,
      url: "https://serveur.test",
      key: "k",
      fetch: fetchLike,
      storage,
      now: () => START,
    });
    expect((await api.fetchState()).state.seed).toBe(5);
    await api.fetchState();
    expect(calls.filter((call) => call.includes("signup")).length).toBe(1);
    expect(storage.getItem("o27.session.v1")).toContain('"refresh":"R"');
  });

  it("garde les autres humains envoyés avec l'état, et ignore une vitrine abîmée", async () => {
    const storage = memory({ "o27.session.v1": JSON.stringify({ access: "A", refresh: "R" }) });
    const card = {
      slot: 9,
      name: "Humanus",
      hue: 10,
      tier: 3,
      zone: 0,
      scores: { power: 1, cell: 1, troops: 0, loot: 0, defense: 0, duel: 0 },
      week: 0,
      contest: 0,
      seenAt: START,
      family: null,
      banner: null,
      given: 0,
      shield: 0,
    };
    const shared = { ...state, crowd: { cards: [card, { slot: "x" }] } };
    const { fetchLike } = fakeFetch(() => [200, { state: shared, absence }]);
    const api = createApi({
      former: false,
      url: "https://serveur.test",
      key: "k",
      fetch: fetchLike,
      storage,
      now: () => START,
    });
    const cards = [{ ...card, portrait: PLAIN_PORTRAIT }];
    expect((await api.fetchState()).state.crowd?.cards).toEqual(cards);
  });

  it("lit la sanction jointe à l'état ; rien d'un serveur d'avant qui ne l'envoie pas", async () => {
    const storage = memory({ "o27.session.v1": JSON.stringify({ access: "A", refresh: "R" }) });
    const sanction = { id: 3, sorte: "avertissement" };
    let reply: unknown = { state, absence, sanction };
    const { fetchLike } = fakeFetch(() => [200, reply]);
    const api = createApi({
      former: false,
      url: "https://serveur.test",
      key: "k",
      fetch: fetchLike,
      storage,
      now: () => START,
    });
    expect((await api.fetchState()).sanction).toEqual(sanction);
    reply = { state, absence };
    expect((await api.fetchState()).sanction).toBeNull();
  });

  const adopted = { ready: true, seed: 5, absence: null };
  const visited = async (more: object) => {
    const { fetchLike } = fakeFetch(() => [200, { state, ...more }]);
    const storage = memory({ "o27.session.v1": JSON.stringify({ access: "A", refresh: "R" }) });
    const api = createApi({
      former: false,
      ...{ url: "https://serveur.test", key: "k", fetch: fetchLike, storage, now: () => START },
    });
    const deps = { clock: () => START, storage: memory(), newSeed: () => 1 };
    const store = createStore({ ...deps, remote: api });
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    stop();
    return { ready: store.isReady(), seed: store.getState().seed, absence: store.getAbsence() };
  };

  it("un bilan absent ou abîmé n'empêche pas d'adopter la partie (F-04)", async () => {
    const holed = { ...absence, troops: { ...absence.troops, hunter: null } };
    for (const broken of [undefined, null, {}, "x", 3, [], { ...absence, troops: 4 }, holed])
      expect(await visited({ absence: broken })).toEqual(adopted);
    const raided = { ...absence, attacksSuffered: 2 };
    expect(await visited({ absence: raided })).toEqual({ ...adopted, absence: raided });
    const { since, lost, raidsWon, raidsLost, escortsFought, lostOther, troops, ...old } = raided;
    expect(await visited({ absence: old })).toMatchObject({
      absence: { since, lost, raidsWon, raidsLost, escortsFought, lostOther, troops, ...old },
    });
  });

  it("un bilan sans une sorte de cellule, d'un serveur d'avant, se lit avec zéro (C-16)", async () => {
    const armored = { home: 3, away: 1, lost: 2 };
    const { hunter, ...others } = { ...absence.troops, armored };
    expect(hunter).toBeDefined();
    const raided = { ...absence, attacksSuffered: 2 };
    expect(await visited({ absence: { ...raided, troops: others } })).toEqual({
      ...adopted,
      absence: { ...raided, troops: { ...others, hunter: { home: 0, away: 0, lost: 0 } } },
    });
  });

  it("un refus « dormant » d'un serveur d'avant RJ-03 : la partie suit le serveur (C-16)", async () => {
    // Le nouveau site exprime une évolution que l'ancien tirage endormait ; un serveur pas encore
    // à jour la refuse. Sa réponse se lit : la partie reprend l'état du serveur, sans panne.
    const storage = memory({ "o27.session.v1": JSON.stringify({ access: "A", refresh: "R" }) });
    const outcome = { ok: false, error: "dormant" };
    const { fetchLike, calls } = fakeFetch(() => [200, { status: "done", outcome, state }]);
    const api = createApi({
      former: false,
      url: "https://serveur.test",
      key: "k",
      fetch: fetchLike,
      storage,
      now: () => START,
    });
    const order: Order = { type: "research", evolution: "pursuit" };
    expect(await api.sendOrder("o-1", order)).toEqual({
      state,
      refused: true,
      code: "dormant",
    });
    expect(calls).toEqual(["/functions/v1/jeu/ordre"]);
  });

  it("un ordre accepté n'est pas dit refusé ; une demande rejetée pour de bon, si", async () => {
    const storage = memory({ "o27.session.v1": JSON.stringify({ access: "A", refresh: "R" }) });
    let status = 200;
    const { fetchLike } = fakeFetch((url) =>
      url.endsWith("/etat") || status === 200
        ? [200, { status: "done", outcome: { ok: true, events: [] }, state, absence }]
        : [status, {}],
    );
    const api = createApi({
      former: false,
      url: "https://serveur.test",
      key: "k",
      fetch: fetchLike,
      storage,
      now: () => START,
    });
    const order: Order = { type: "claimQuest", index: 0 };
    expect((await api.sendOrder("o-1", order)).refused).toBe(false);
    for (status of [400, 403]) expect((await api.sendOrder("o-2", order)).refused).toBe(true);
  });

  it("renouvelle un jeton périmé sans créer un nouveau compte", async () => {
    const storage = memory({ "o27.session.v1": JSON.stringify({ access: "vieux", refresh: "R" }) });
    const { fetchLike, calls } = fakeFetch((url, token) => {
      if (url.includes("grant_type=refresh_token")) {
        return [200, { access_token: "neuf", refresh_token: "R2" }];
      }
      if (url.includes("signup")) return [200, { access_token: "autre", refresh_token: "X" }];
      return token === "neuf" ? [200, { state, absence }] : [401, {}];
    });
    const api = createApi({
      former: false,
      url: "https://serveur.test",
      key: "k",
      fetch: fetchLike,
      storage,
      now: () => START,
    });
    await api.fetchState();
    expect(calls.some((call) => call.includes("signup"))).toBe(false);
    expect(storage.getItem("o27.session.v1")).toContain("R2");
  });

  it("ne crée pas de nouveau compte quand le serveur est en panne", async () => {
    const storage = memory({ "o27.session.v1": JSON.stringify({ access: "vieux", refresh: "R" }) });
    const { fetchLike, calls } = fakeFetch((url) =>
      url.includes("/auth/") ? [503, {}] : [401, {}],
    );
    const api = createApi({
      former: false,
      url: "https://serveur.test",
      key: "k",
      fetch: fetchLike,
      storage,
      now: () => START,
    });
    await expect(api.fetchState()).rejects.toThrow();
    expect(calls.some((call) => call.includes("signup"))).toBe(false);
    expect(storage.getItem("o27.session.v1")).toContain('"refresh":"R"');
  });

  it("trop de demandes (429) : l'ordre et l'état échouent sans autre appel, pour réessayer plus tard", async () => {
    const storage = memory({ "o27.session.v1": JSON.stringify({ access: "A", refresh: "R" }) });
    const { fetchLike, calls } = fakeFetch(() => [429, { status: "tooMany" }]);
    const api = createApi({
      former: false,
      url: "https://serveur.test",
      key: "k",
      fetch: fetchLike,
      storage,
      now: () => START,
    });
    await expect(api.sendOrder("ordre-1", { type: "harvest", taps: 1 })).rejects.toThrow();
    expect(calls).toEqual(["/functions/v1/jeu/ordre"]);
    await expect(api.fetchState()).rejects.toThrow();
    expect(calls).toEqual(["/functions/v1/jeu/ordre", "/functions/v1/jeu/etat"]);
    expect(storage.getItem("o27.session.v1")).toContain('"access":"A"');
  });
});

describe("le serveur refuse pour trop de demandes", () => {
  it("l'ordre attend 3 s puis repart avec le même identifiant : rien n'est perdu ni compté deux fois", async () => {
    const server = fakeServer();
    const store = setup(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(200);
    // Un 429 arrive ici comme un envoi rejeté (test précédent) : trois refus de suite.
    server.failNext(3);
    store.send({ type: "harvest", taps: 2 });
    // Touchers groupés (0,8 s), puis trois refus : un essai toutes les 3 s, pas en boucle serrée.
    await vi.advanceTimersByTimeAsync(800 + 3 * 3000 - 100);
    expect(server.received).toEqual([]);
    await vi.advanceTimersByTimeAsync(200);
    expect(server.received.map((entry) => entry.id)).toEqual(["ordre-1"]);
    expect(server.getState().counters.harvests).toBe(2);
    stop();
  });
});

describe("retrouver sa partie par e-mail", () => {
  interface Call {
    readonly method: string;
    readonly path: string;
    readonly body: unknown;
  }

  function accountApi(reply: (call: Call) => [number, unknown]) {
    const calls: Call[] = [];
    const fetchLike = ((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const call: Call = {
        method: init?.method ?? "GET",
        path: url.replace("https://serveur.test", ""),
        body: typeof init?.body === "string" ? (JSON.parse(init.body) as unknown) : null,
      };
      calls.push(call);
      const [status, body] = reply(call);
      return Promise.resolve(new Response(JSON.stringify(body), { status }));
    }) as typeof fetch;
    const storage = memory({ "o27.session.v1": JSON.stringify({ access: "A", refresh: "R" }) });
    const api = createApi({
      former: false,
      url: "https://serveur.test",
      key: "k",
      fetch: fetchLike,
      storage,
      now: () => START,
    });
    return { account: api.account, calls };
  }

  it("attache la partie en cours à une adresse nouvelle", async () => {
    const { account, calls } = accountApi(() => [200, {}]);
    expect(await account.linkEmail("ada@exemple.test", "https://jeu.test")).toBe("sent");
    expect(calls).toHaveLength(1);
    expect(calls[0]?.method).toBe("PUT");
    expect(calls[0]?.path).toBe("/auth/v1/user?redirect_to=https%3A%2F%2Fjeu.test");
    expect(calls[0]?.body).toMatchObject({
      email: "ada@exemple.test",
      code_challenge_method: "s256",
    });
  });

  it("si l'adresse a déjà une partie, envoie un lien pour l'ouvrir, sans créer de compte", async () => {
    const { account, calls } = accountApi((call) =>
      call.method === "PUT" ? [422, { error_code: "email_exists" }] : [200, {}],
    );
    expect(await account.linkEmail("ada@exemple.test", "https://jeu.test")).toBe("sent");
    expect(calls[1]?.path).toBe("/auth/v1/otp?redirect_to=https%3A%2F%2Fjeu.test");
    expect(calls[1]?.body).toMatchObject({ email: "ada@exemple.test", create_user: false });
    expect(calls[1]?.body).toHaveProperty("code_challenge");
  });

  it.each([
    [422, { error_code: "email_address_invalid" }, "invalid"],
    [429, { error_code: "over_email_send_rate_limit" }, "tooMany"],
    [500, {}, "failed"],
  ])("réponse %i du serveur → message adapté", async (status, body, expected) => {
    const { account } = accountApi(() => [status, body]);
    expect(await account.linkEmail("ada@exemple.test", "https://jeu.test")).toBe(expected);
  });

  it("dit à quelle adresse la partie est liée, ou rien pour un compte anonyme", async () => {
    const linked = accountApi(() => [200, { email: "ada@exemple.test" }]);
    expect(await linked.account.whoAmI()).toBe("ada@exemple.test");
    const anonymous = accountApi(() => [200, { email: "", is_anonymous: true }]);
    expect(await anonymous.account.whoAmI()).toBeNull();
  });
});

describe("la partie en cours suit le joueur qui se connecte à un compte", () => {
  const state = createPlayer(5, START, START);
  const absence = summarizeAbsence(state, state);

  function setupLink(options: { transferStatus?: number; oldSessionDead?: boolean } = {}) {
    // Le lien demandé ici vient d'ouvrir le compte : la session d'avant est gardée de côté.
    const storage = memory({
      "o27.session.v1": JSON.stringify({ access: "compte", refresh: "Rcompte" }),
      "o27.session.precedente": JSON.stringify({ access: "anon", refresh: "Ranon" }),
    });
    const calls: { path: string; token: string | null; body: unknown }[] = [];
    const fetchLike = ((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const path = url.replace("https://serveur.test", "");
      const token = new Headers(init?.headers).get("Authorization")?.replace("Bearer ", "") ?? null;
      const body: unknown = typeof init?.body === "string" ? JSON.parse(init.body) : null;
      calls.push({ path, token, body });
      const reply = (status: number, payload: unknown) =>
        Promise.resolve(new Response(JSON.stringify(payload), { status }));
      if (path.includes("grant_type=refresh_token")) {
        return options.oldSessionDead === true
          ? reply(400, {})
          : reply(200, { access_token: "anon2", refresh_token: "Ranon2" });
      }
      if (path.endsWith("/reprendre")) return reply(options.transferStatus ?? 200, { moved: true });
      return reply(200, { state, absence });
    }) as typeof fetch;
    const api = createApi({
      former: false,
      url: "https://serveur.test",
      key: "k",
      fetch: fetchLike,
      storage,
      now: () => START,
    });
    return { api, calls, storage };
  }

  it("demande le transfert avant de lire l'état, avec le jeton du compte et celui de l'anonyme", async () => {
    const { api, calls, storage } = setupLink();
    await api.fetchState();
    const paths = calls.map((call) => call.path.replace(/^.*\//, ""));
    expect(paths.indexOf("reprendre")).toBeGreaterThan(-1);
    expect(paths.indexOf("reprendre")).toBeLessThan(paths.indexOf("etat"));
    const transfer = calls.find((call) => call.path.endsWith("/reprendre"));
    expect(transfer?.token).toBe("compte");
    expect(transfer?.body).toEqual({ ancien: "anon2" });
    expect(storage.getItem("o27.session.precedente")).toBe("");

    await api.fetchState();
    expect(calls.filter((call) => call.path.endsWith("/reprendre"))).toHaveLength(1);
  });

  it("en cas de panne, garde l'ancienne session pour réessayer, sans afficher la partie vide", async () => {
    const { api, storage } = setupLink({ transferStatus: 500 });
    await expect(api.fetchState()).rejects.toThrow();
    expect(storage.getItem("o27.session.precedente")).toContain("Ranon2");
  });

  it("si l'ancienne session n'existe plus, n'insiste pas", async () => {
    const { api, calls, storage } = setupLink({ oldSessionDead: true });
    expect((await api.fetchState()).state.seed).toBe(5);
    expect(calls.some((call) => call.path.endsWith("/reprendre"))).toBe(false);
    expect(storage.getItem("o27.session.precedente")).toBe("");
  });
});

describe("après la fermeture de la saison", () => {
  it("une partie gardée sur l'appareil reprend celle que le serveur a figée", async () => {
    const end = seasonEndsAt(createPlayer(99, START, START));
    vi.setSystemTime(end + HOUR);
    const server = fakeServer();
    // L'appareil a gardé une autre partie, avancée par lui jusqu'à la fermeture.
    const kept = advance(createPlayer(7, START, START), end + HOUR).state;
    const store = setup(server, { [SAVE_KEY]: serializeState(kept) });
    expect(store.isReady()).toBe(true);
    expect(store.getState().seed).toBe(7);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    expect(store.getState().seed).toBe(99);
    expect(store.getState().now).toBe(end);
    stop();
  });
});

describe("la partie gardée, retirée ou remplacée par un autre onglet (ADR 0222)", () => {
  const game = (seed: number): string => serializeState(createPlayer(seed, START, START));
  const tap: Order = { type: "harvest", taps: 1 };
  const open = async (servers: readonly ReturnType<typeof fakeServer>[]) => {
    const storage = memory({ [SAVE_KEY]: game(99) });
    const stores = servers.map((server) => setup(server, undefined, storage));
    const stops = stores.map((store) => store.start());
    await vi.advanceTimersByTimeAsync(10);
    return {
      storage,
      stores,
      kept: () => storage.getItem(SAVE_KEY),
      stop: () => {
        for (const each of stops) each();
      },
    };
  };

  it("une partie effacée par un autre onglet n'est pas réécrite, jusqu'à la réponse du serveur", async () => {
    const mute = fakeServer();
    const tabs = await open([fakeServer(), mute]);
    mute.failNext(3);
    tabs.storage.removeItem(SAVE_KEY);
    await vi.advanceTimersByTimeAsync(6_000);
    expect(tabs.kept()).toBeNull();
    expect(tabs.stores[1]?.send(tap).ok).toBe(true);
    await vi.advanceTimersByTimeAsync(6_000);
    expect(tabs.kept()).toBeNull();
    mute.become(createPlayer(5, START, START));
    await vi.advanceTimersByTimeAsync(6_000);
    expect(mute.received).toHaveLength(1);
    const received = tabs.kept();
    expect(deserializeState(received ?? "").seed).toBe(5);
    await vi.advanceTimersByTimeAsync(6_000);
    expect(tabs.kept()).not.toBe(received);
    tabs.stop();
  });

  it.each([
    ["la partie neuve reste", game(5)],
    ["rien ne revient", null],
  ])(
    "une réponse de l'ancien compte, arrivée après l'effacement, n'est pas rangée : %s",
    async (_, fresh) => {
      const server = fakeServer();
      let answer = (): void => undefined;
      const held = new Promise<void>((resolve) => {
        answer = resolve;
      });
      const fetchState: Remote["fetchState"] = () => held.then(() => server.remote.fetchState());
      const tabs = await open([{ ...server, remote: { ...server.remote, fetchState } }]);
      tabs.storage.removeItem(SAVE_KEY);
      if (fresh !== null) tabs.storage.setItem(SAVE_KEY, fresh);
      answer();
      await vi.advanceTimersByTimeAsync(6_000);
      expect(tabs.stores[0]?.awaitsFirstVisit()).toBe(false);
      expect(tabs.kept()).toBe(fresh);
      tabs.stop();
    },
  );

  it("l'onglet qui efface ne réécrit rien avant d'être rechargé, même en s'arrêtant", async () => {
    const tabs = await open([fakeServer()]);
    tabs.storage.removeItem(SAVE_KEY);
    await vi.advanceTimersByTimeAsync(6_000);
    expect(tabs.kept()).toBeNull();
    tabs.stop();
    expect(tabs.kept()).toBeNull();
  });

  it("la partie d'un compte neuf n'est pas remplacée par celle de l'onglet resté ouvert", async () => {
    const mute = fakeServer();
    const tabs = await open([mute]);
    mute.failNext(9);
    tabs.storage.removeItem(SAVE_KEY);
    tabs.storage.setItem(SAVE_KEY, game(5));
    tabs.stores[0]?.send(tap);
    await vi.advanceTimersByTimeAsync(6_000);
    expect(tabs.kept()).toBe(game(5));
    tabs.stop();
  });

  it("tant qu'aucun autre onglet n'y touche, la partie se range sans attendre le serveur", async () => {
    const server = fakeServer();
    const tabs = await open([server]);
    server.failNext(9);
    const before = tabs.kept();
    await vi.advanceTimersByTimeAsync(6_000);
    const later = tabs.kept();
    expect(later).not.toBe(before);
    tabs.stores[0]?.send(tap);
    expect(tabs.kept()).not.toBe(later);
    tabs.stop();
  });

  it("deux onglets de la même partie : chaque réponse du serveur la range", async () => {
    const tabs = await open([fakeServer(), fakeServer()]);
    for (const [index, store] of tabs.stores.entries()) {
      store.send({ type: "harvest", taps: index + 1 });
      await vi.advanceTimersByTimeAsync(1_000);
      const { sugar } = deserializeState(tabs.kept() ?? "").resources;
      expect(sugar).toBe(((index + 1) * MICRO) / 10);
    }
    tabs.stop();
  });
});

it("un appareil qui refuse d'écrire : le jeu s'ouvre, l'écran suit et les ordres partent", async () => {
  const kept = serializeState(createPlayer(99, START, START));
  const shelf = memory({ [SAVE_KEY]: kept });
  let full = true;
  const storage = {
    ...shelf,
    setItem: (key: string, value: string) => {
      if (full) throw new Error("plein");
      shelf.setItem(key, value);
    },
  };
  const server = fakeServer({ sugarBonus: 5 * MICRO });
  const store = setup(server, undefined, storage);
  const told = vi.fn();
  store.subscribe(told);
  const stop = store.start();
  expect(told).toHaveBeenCalled();
  for (const sent of [1, 2]) {
    expect(store.send({ type: "harvest", taps: 1 }).ok).toBe(true);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(server.received).toHaveLength(sent);
    expect(store.getState().resources).toEqual(server.getState().resources);
  }
  expect(shelf.getItem(SAVE_KEY)).toBe(kept);
  full = false;
  await vi.advanceTimersByTimeAsync(6_000);
  expect(server.received).toHaveLength(2);
  expect(deserializeState(shelf.getItem(SAVE_KEY) ?? "").resources).toEqual(
    server.getState().resources,
  );
  stop();
});
