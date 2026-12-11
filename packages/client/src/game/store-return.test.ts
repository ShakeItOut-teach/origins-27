import {
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  deserializeState,
  serializeState,
  stampPresence,
  summarizeAbsence,
} from "@o27/core";
import type { AbsenceNews, PlayerState, Report } from "@o27/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SAVE_KEY, createStore } from "./store";
import type { Remote } from "./store";

/**
 * Le retour dans le jeu sans recharger la page (demande du propriétaire du 11/12/2026) : la page
 * cachée dit au serveur que le joueur part ; revenue, elle redemande ce qui s'est passé.
 */
function memory(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

const HOUR = 3_600_000;

/** Une partie quittée à l'instant 1000, la centrale en chantier. */
function savedBuilding(): string {
  const start = createPlayer(7, 0, 1000);
  const ordered = applyOrder(
    {
      ...start,
      tier: 1,
      counters: { ...start.counters, harvests: 10 },
      resources: { ...start.resources, sugar: 40 * MICRO },
    },
    { type: "build", organelle: "mitochondrion" },
    1000,
  );
  if (!ordered.ok) throw new Error("chantier attendu");
  return serializeState(ordered.state);
}

describe("sans serveur : la page cachée, puis revenue", () => {
  it("le repère part de l'ouverture ; la page cachée pose le cliché ; revenue, elle raconte", () => {
    const time = { now: 1000 };
    const storage = memory({ [SAVE_KEY]: savedBuilding() });
    const store = createStore({ clock: () => time.now, storage, newSeed: () => 1 });
    store.back();
    expect(store.getFreshSince()).toBeNull();
    const stop = store.start();
    expect(store.getAbsence()).toBeNull();
    expect(store.getFreshSince()).toBe(1000);

    time.now += 1000;
    store.leave();
    expect(deserializeState(storage.getItem(SAVE_KEY) ?? "").presence?.at).toBe(time.now);

    time.now += 8 * HOUR;
    store.back();
    expect(store.getAbsence()?.constructionsDone).toEqual([
      { organelle: "mitochondrion", level: 1 },
    ]);
    expect(store.getAbsence()?.elapsedMs).toBe(8 * HOUR);
    expect(store.getFreshSince()).toBe(2000);

    store.dismissAbsence();
    expect(store.getAbsence()).toBeNull();
    stop();
  });

  it("un retour sans rien de neuf garde le bilan pas encore lu", () => {
    const time = { now: 1000 };
    const storage = memory({ [SAVE_KEY]: savedBuilding() });
    const store = createStore({ clock: () => time.now, storage, newSeed: () => 1 });
    const stop = store.start();
    store.leave();
    time.now += 8 * HOUR;
    store.back();
    store.leave();
    time.now += 2 * HOUR;
    store.back();
    expect(store.getAbsence()?.since).toBe(1000);
    expect(store.getAbsence()?.elapsedMs).toBe(8 * HOUR);
    stop();
  });
});

/** Le rapport d'une attaque subie à cet instant. */
function hit(at: number): Report {
  return {
    at,
    kind: "defense",
    won: false,
    who: "o:3",
    sugar: 0,
    bricks: 0,
    proteins: 0,
    lost: 0,
    troops: 0,
  };
}

/** Un faux serveur qui, comme le vrai, raconte depuis le cliché puis le repose à chaque visite. */
function fakeServer(options: { old?: boolean } = {}) {
  let state: PlayerState = stampPresence(createPlayer(99, 0, Date.now()), Date.now());
  let visits = 0;
  let failures = 0;
  const remote: Remote = {
    fetchState() {
      visits += 1;
      if (failures > 0) {
        failures -= 1;
        return Promise.reject(new Error("réseau coupé"));
      }
      const before = state;
      state = advance(state, Math.max(Date.now(), state.now)).state;
      const full = summarizeAbsence(state, before);
      state = stampPresence(state, state.now);
      const absence: AbsenceNews = options.old
        ? {
            elapsedMs: full.elapsedMs,
            gained: full.gained,
            constructionsDone: full.constructionsDone,
            tiersReached: full.tiersReached,
            expeditionsBack: full.expeditionsBack,
            attacksRepelled: full.attacksRepelled,
            attacksSuffered: full.attacksSuffered,
            troopsStarved: full.troopsStarved,
          }
        : full;
      return Promise.resolve({ state, absence });
    },
    sendOrder() {
      return Promise.resolve({ state });
    },
  };
  return {
    remote,
    visits: () => visits,
    presence: () => state.presence?.at,
    /** Un duel joué par la file du serveur : il ne touche pas au cliché. */
    attack() {
      state = { ...state, reports: [hit(Date.now()), ...state.reports] };
    },
    failNext(count: number) {
      failures = count;
    },
  };
}

function setup(server: ReturnType<typeof fakeServer>) {
  return createStore({
    clock: () => Date.now(),
    storage: memory(),
    newSeed: () => 1,
    remote: server.remote,
  });
}

describe("avec le serveur : la page cachée, puis revenue", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(10 * HOUR);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("aucun repère avant la première réponse ; ensuite, le départ du bilan", async () => {
    const server = fakeServer();
    const store = setup(server);
    const stop = store.start();
    expect(store.getFreshSince()).toBeNull();
    await vi.advanceTimersByTimeAsync(10);
    expect(store.getFreshSince()).toBe(10 * HOUR);
    stop();
  });

  it("la page cachée prévient le serveur sans rien raconter ; revenue, l'attaque subie arrive", async () => {
    const server = fakeServer();
    const store = setup(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    server.attack();
    await vi.advanceTimersByTimeAsync(5);
    store.leave();
    await vi.advanceTimersByTimeAsync(10);
    expect(server.presence()).toBe(Date.now() - 10);
    expect(store.getAbsence()).toBeNull();

    await vi.advanceTimersByTimeAsync(HOUR);
    server.attack();
    store.back();
    await vi.advanceTimersByTimeAsync(10);
    expect(store.getAbsence()?.attacksSuffered).toBe(1);
    expect(store.getState().reports).toHaveLength(2);
    // Le repère suit la visite du départ : l'attaque d'après est neuve.
    const latest = store.getState().reports[0]?.at ?? 0;
    expect(store.getFreshSince()).toBeLessThanOrEqual(latest);
    stop();
  });

  it("un départ que le réseau n'a pas porté est redit, tant que la page reste cachée", async () => {
    const server = fakeServer();
    const store = setup(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    const before = server.visits();
    server.failNext(1);
    store.leave();
    await vi.advanceTimersByTimeAsync(4_000);
    expect(server.visits()).toBe(before + 2);

    server.failNext(1);
    store.leave();
    store.back();
    await vi.advanceTimersByTimeAsync(4_000);
    // Le départ raté n'est pas redit après le retour : seule la visite du retour repart.
    expect(server.visits()).toBe(before + 4);
    stop();
  });

  it("un serveur d'avant : le bilan se complète sans casser (règle C-16)", async () => {
    const server = fakeServer({ old: true });
    const store = setup(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    server.attack();
    store.back();
    await vi.advanceTimersByTimeAsync(10);
    expect(store.getAbsence()?.attacksSuffered).toBe(1);
    expect(store.getAbsence()?.lost).toEqual({ sugar: 0, bricks: 0, proteins: 0 });
    stop();
  });
});
