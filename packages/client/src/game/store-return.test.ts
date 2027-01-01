import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  deserializeState,
  partyOf,
  serializeState,
  stampPresence,
  summarizeAbsence,
} from "@o27/core";
import type { AbsenceNews, PlayerState, Report } from "@o27/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enqueueCombats, NO_COMBATS } from "./combatQueue";
import { duel } from "./sorties.fixture";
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
function fakeServer(options: { old?: boolean; initial?: PlayerState } = {}) {
  let state: PlayerState =
    options.initial ?? stampPresence(createPlayer(99, 0, Date.now()), Date.now());
  let visits = 0;
  let failures = 0;
  const held: ("reply" | "failure")[] = [];
  const waiting: (() => void)[] = [];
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
      const reply = { state, absence };
      const how = held.shift();
      if (how === undefined) return Promise.resolve(reply);
      return new Promise((resolve, reject) => {
        waiting.push(() => {
          if (how === "reply") resolve(reply);
          else reject(new Error("réseau coupé"));
        });
      });
    },
    sendOrder() {
      return Promise.resolve({ state, refused: false });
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
    /** La prochaine visite est lue tout de suite, mais sa réponse attend : rend de quoi la lâcher. */
    holdNext(how: "reply" | "failure" = "reply"): () => void {
      held.push(how);
      return () => {
        waiting.shift()?.();
      };
    },
    failNext(count: number) {
      failures = count;
    },
  };
}

/**
 * Le joueur est là : la centrale vient d'être lancée (3 s de chantier), et des renforts attendent
 * chez un allié le combat que le serveur jouera — l'appareil le lui redemande toutes les 15 s.
 */
function presentWithEscort(at: number): PlayerState {
  const start = createPlayer(99, 0, at);
  const ordered = applyOrder(
    {
      ...start,
      tier: 1,
      counters: { ...start.counters, harvests: 10 },
      resources: { ...start.resources, sugar: 40 * MICRO },
    },
    { type: "build", organelle: "mitochondrion" },
    at,
  );
  if (!ordered.ok) throw new Error("chantier attendu");
  const escort = {
    attack: "a-1",
    slot: 4,
    party: partyOf({ hunter: 1 }),
    startedAt: at - 2_000,
    arrivesAt: at - 1_000,
    returnsAt: null,
    losses: partyOf({}),
    held: false,
  };
  return stampPresence({ ...ordered.state, escort }, at);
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

  describe("un bilan illisible ne perd pas les cartes des combats de l'absence (F-04)", () => {
    const left = 10 * HOUR;
    const unread = (server: ReturnType<typeof fakeServer>, saved?: PlayerState) => {
      const remote: Remote = {
        ...server.remote,
        fetchState: async () => ({ ...(await server.remote.fetchState()), absence: null }),
      };
      const storage = memory(saved && { [SAVE_KEY]: serializeState(saved) });
      return createStore({ clock: () => Date.now(), storage, newSeed: () => 1, remote });
    };
    const cards = (store: ReturnType<typeof unread>) =>
      enqueueCombats(NO_COMBATS, store.getState().reports, store.getFreshSince()).waiting.length;

    it("à l'ouverture, le repère part de la partie gardée ; au retour, il ne bouge pas", async () => {
      const saved = stampPresence(createPlayer(99, 0, left), left);
      const server = fakeServer({ initial: saved });
      vi.setSystemTime(left + HOUR);
      server.attack();
      vi.setSystemTime(left + 2 * HOUR);
      const store = unread(server, saved);
      const stop = store.start();
      expect(store.send({ type: "choosePigment", pigment: "madder" }).ok).toBe(true);
      await vi.advanceTimersByTimeAsync(5_000);
      expect(server.presence()).toBeGreaterThan(left + HOUR);
      expect(store.getFreshSince()).toBe(left);
      expect(cards(store)).toBe(1);
      expect(store.getAbsence()).toBeNull();

      store.leave();
      await vi.advanceTimersByTimeAsync(HOUR);
      server.attack();
      store.back();
      await vi.advanceTimersByTimeAsync(10);
      expect(store.getFreshSince()).toBe(left);
      expect(cards(store)).toBe(2);
      expect(store.getAbsence()).toBeNull();
      stop();
    });

    it("une présence gardée dans le futur : le repère part de l'heure du serveur, et le combat suivant a sa carte", async () => {
      const ahead = left + 24 * HOUR;
      const server = fakeServer();
      vi.setSystemTime(left + 2 * HOUR);
      const store = unread(server, stampPresence(createPlayer(99, 0, ahead), ahead));
      const stop = store.start();
      await vi.advanceTimersByTimeAsync(10);
      expect(store.getFreshSince()).toBe(left + 2 * HOUR);
      expect(cards(store)).toBe(0);

      store.leave();
      await vi.advanceTimersByTimeAsync(HOUR);
      server.attack();
      store.back();
      await vi.advanceTimersByTimeAsync(10);
      expect(store.getFreshSince()).toBe(left + 2 * HOUR);
      expect(cards(store)).toBe(1);
      stop();
    });

    it("sans partie gardée, aucun ancien combat ne s'ouvre", async () => {
      const server = fakeServer();
      server.attack();
      vi.setSystemTime(left + HOUR);
      const store = unread(server);
      const stop = store.start();
      expect(store.awaitsFirstVisit()).toBe(true);
      await vi.advanceTimersByTimeAsync(10);
      expect(store.isReady()).toBe(true);
      expect(store.awaitsFirstVisit()).toBe(false);
      expect(store.getFreshSince()).toBe(left + HOUR);
      expect(store.getState().reports).toHaveLength(1);
      expect(cards(store)).toBe(0);
      expect(store.getAbsence()).toBeNull();
      stop();
    });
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

describe("avec le serveur : le suivi pendant que le joueur est là", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(10 * HOUR);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("des renforts en attente : le suivi ne raconte pas de bilan, mais la carte du combat arrive", async () => {
    const server = fakeServer({ initial: presentWithEscort(Date.now()) });
    const store = setup(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    expect(store.getState().escort).not.toBeNull();
    const before = server.visits();

    // Le chantier finit, puis une attaque est jouée, entre deux appels de suivi.
    await vi.advanceTimersByTimeAsync(5_000);
    server.attack();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(server.visits()).toBeGreaterThan(before);
    expect(store.getAbsence()).toBeNull();
    const cards = enqueueCombats(NO_COMBATS, store.getState().reports, store.getFreshSince());
    expect(cards.waiting).toHaveLength(1);
    stop();
  });

  it("un rafraîchissement redemande l'état, et l'écran l'adopte", async () => {
    const server = fakeServer();
    const store = setup(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(1_000);
    const before = server.visits();
    server.attack();
    store.refresh();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(server.visits()).toBe(before + 1);
    expect(store.getState().reports).toHaveLength(1);
    stop();
  });

  it("un rafraîchissement demandé avant la réponse du retour l'attend, et le bilan se raconte", async () => {
    const server = fakeServer({ initial: presentWithEscort(Date.now()) });
    const store = setup(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    store.leave();
    await vi.advanceTimersByTimeAsync(20_000);
    server.attack();
    await vi.advanceTimersByTimeAsync(1_000);
    server.failNext(1);
    store.back();
    store.refresh();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(store.getAbsence()?.attacksSuffered).toBe(1);
    stop();
  });

  it("page ouverte à minuit de saison : l'état est redemandé une fois, les quêtes sont celles du serveur", async () => {
    vi.setSystemTime(DAY_MS - 30_000);
    const born = createPlayer(99, 0, Date.now());
    const initial = stampPresence(advance({ ...born, tier: 4 }, Date.now()).state, Date.now());
    const server = fakeServer({ initial });
    const kept = serializeState({ ...initial, seed: 5 });
    const store = createStore({
      clock: () => Date.now(),
      storage: memory({ [SAVE_KEY]: kept }),
      newSeed: () => 1,
      remote: server.remote,
    });
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(server.visits()).toBe(1);
    await vi.advanceTimersByTimeAsync(40_000);
    expect(server.visits()).toBe(2);
    expect(store.getState().quests?.day).toBe(2);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(server.visits()).toBe(2);
    stop();
  });

  it("à l'ouverture, aucun suivi ne part avant la réponse de la visite qui raconte", async () => {
    // La partie gardée sur l'appareil montre déjà les renforts qui attendent.
    const left = presentWithEscort(Date.now() - 60_000);
    const server = fakeServer({ initial: left });
    const answer = server.holdNext();
    const store = createStore({
      clock: () => Date.now(),
      storage: memory({ [SAVE_KEY]: serializeState(left) }),
      newSeed: () => 1,
      remote: server.remote,
    });
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(server.visits()).toBe(1);
    answer();
    await vi.advanceTimersByTimeAsync(10);
    expect(store.getFreshSince()).not.toBeNull();
    stop();
  });

  it("au retour de la page, aucun suivi ne part avant la réponse de la visite qui raconte", async () => {
    const server = fakeServer({ initial: presentWithEscort(Date.now()) });
    const store = setup(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    store.leave();
    await vi.advanceTimersByTimeAsync(20_000);
    server.attack();
    const answer = server.holdNext();
    store.back();
    const asked = server.visits();
    await vi.advanceTimersByTimeAsync(20_000);
    // Un suivi parti avant elle aurait pu poser le cliché sans rien raconter.
    expect(server.visits()).toBe(asked);
    answer();
    await vi.advanceTimersByTimeAsync(10);
    expect(store.getAbsence()?.attacksSuffered).toBe(1);
    stop();
  });

  it("de retour, on sait que les nouvelles sont demandées, jusqu'à la réponse ou la panne", async () => {
    const server = fakeServer();
    const store = setup(server);
    expect(store.awaitsNews()).toBe(false);
    const stop = store.start();
    expect(store.awaitsNews()).toBe(true);
    await vi.advanceTimersByTimeAsync(10);
    expect(store.awaitsNews()).toBe(false);
    store.leave();
    await vi.advanceTimersByTimeAsync(10);
    const answer = server.holdNext();
    store.back();
    await vi.advanceTimersByTimeAsync(2000);
    expect(store.awaitsNews()).toBe(true);
    answer();
    await vi.advanceTimersByTimeAsync(10);
    expect(store.awaitsNews()).toBe(false);
    server.failNext(3);
    store.back();
    expect(store.awaitsNews()).toBe(true);
    await vi.advanceTimersByTimeAsync(10);
    expect(store.awaitsNews()).toBe(false);
    await vi.advanceTimersByTimeAsync(3000);
    expect(store.awaitsNews()).toBe(false);
    stop();
  });

  it("un départ qui échoue après le retour ne fait pas croire que les nouvelles sont là", async () => {
    const server = fakeServer();
    const store = setup(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    const failLeave = server.holdNext("failure");
    const answer = server.holdNext();
    store.leave();
    store.back();
    failLeave();
    await vi.advanceTimersByTimeAsync(10);
    expect(store.awaitsNews()).toBe(true);
    answer();
    await vi.advanceTimersByTimeAsync(10);
    expect(store.awaitsNews()).toBe(false);
    stop();
  });

  it("deux retours de suite : la première réponse ne vaut pas pour la seconde", async () => {
    const server = fakeServer();
    const store = setup(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    const answer = server.holdNext();
    server.holdNext();
    store.back();
    store.back();
    answer();
    await vi.advanceTimersByTimeAsync(10);
    expect(store.awaitsNews()).toBe(true);
    answer();
    await vi.advanceTimersByTimeAsync(10);
    expect(store.awaitsNews()).toBe(false);
    stop();
  });

  it("au retour, l'écran apprend aussitôt que les nouvelles sont demandées", async () => {
    const server = fakeServer();
    const store = setup(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    store.leave();
    await vi.advanceTimersByTimeAsync(10);
    const told: boolean[] = [];
    store.subscribe(() => told.push(store.awaitsNews()));
    store.back();
    expect(told).toEqual([true]);
    stop();
  });

  it("la page revenue raconte toujours le bilan, renforts ou pas", async () => {
    const server = fakeServer({ initial: presentWithEscort(Date.now()) });
    const store = setup(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    store.leave();
    await vi.advanceTimersByTimeAsync(10);
    server.attack();
    store.back();
    await vi.advanceTimersByTimeAsync(10);
    expect(store.getAbsence()?.attacksSuffered).toBe(1);
    stop();
  });
});

describe("un duel réglé pendant que le joueur est là (R-142g)", () => {
  const begun = duel();
  const FRIEND = 12;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(begun.now);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  async function played(answered: PlayerState) {
    let state = duel({ resolveAt: begun.now + 1_000 });
    let raiding: readonly number[] = [];
    let visits = 0;
    const store = createStore({
      ...{ clock: () => Date.now(), storage: memory(), newSeed: () => 1 },
      remote: {
        fetchState: () => {
          visits += 1;
          const absence = summarizeAbsence(state, state);
          return Promise.resolve({
            state,
            absence,
            friendRaids: { raiding: [...raiding], raidedBy: [] },
          });
        },
        sendOrder: () => {
          state = answered;
          raiding = [FRIEND];
          return Promise.resolve({ state, refused: false });
        },
      },
    });
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    store.send({ type: "choosePigment", pigment: "madder" });
    await vi.advanceTimersByTimeAsync(5_000);
    const early = { visits, raiding: store.getRaiding() };
    await vi.advanceTimersByTimeAsync(11_000);
    const late = { visits, raiding: store.getRaiding() };
    await vi.advanceTimersByTimeAsync(40_000);
    stop();
    return { early, late, end: visits };
  }

  it("un duel réglé par la réponse d'un ordre : une visite suit, et l'avertissement arrive", async () => {
    const outcome = { won: true, struck: true, losses: partyOf() };
    const done = duel({ outcome, resolveAt: begun.now + 1_000, returnsAt: begun.now + HOUR });
    expect(await played(done)).toEqual({
      early: { visits: 1, raiding: [] },
      late: { visits: 2, raiding: [FRIEND] },
      end: 2,
    });
  });

  it("aucune visite de plus quand l'ordre n'apporte aucune issue", async () => {
    const waiting = duel({ resolveAt: begun.now + HOUR });
    expect(await played(waiting)).toMatchObject({ late: { visits: 1 }, end: 1 });
  });
});

describe("avec le serveur injoignable", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(10 * HOUR);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("une première visite ratée n'arrête pas l'écran ; la suivante pose le repère", async () => {
    const server = fakeServer();
    server.failNext(1);
    const store = setup(server);
    const stop = store.start();
    expect(store.awaitsFirstVisit()).toBe(true);
    await vi.advanceTimersByTimeAsync(10);
    expect(store.awaitsFirstVisit()).toBe(false);
    expect(store.getFreshSince()).toBeNull();
    await vi.advanceTimersByTimeAsync(4_000);
    expect(store.getFreshSince()).not.toBeNull();
    stop();
  });
});
