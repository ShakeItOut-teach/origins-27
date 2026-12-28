import { createPlayer, summarizeAbsence } from "@o27/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApi } from "./api";
import { FRIEND_KEY, keptFriend } from "./friendLink";
import { countGesturesOn, pendingGestures } from "./gestures";
import { ACCOUNT_RETRY_MS, RETRY_MS } from "./retry";
import { duel } from "./sorties.fixture";
import { SESSION_KEY } from "./session";
import { createStore } from "./store";

const START = 1_000_000;
const state = createPlayer(5, START, START);
const visited = { state, absence: summarizeAbsence(state, state), created: true, friend: "near" };

const PLAYER = { [SESSION_KEY]: JSON.stringify({ access: "A0", refresh: "R0" }) };

type Answer = "full" | "down" | "off" | "broken" | "open";

function shelf(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

function visitor(first: Answer, initial: Record<string, string> = {}, storage = shelf(initial)) {
  const line = { answer: first, visits: true, mute: false, lost: false, state };
  const signups: number[] = [];
  const bodies: unknown[] = [];
  const reply = (path: string): Response => {
    if (!path.includes("signup"))
      return line.visits
        ? new Response(JSON.stringify({ ...visited, state: line.state }))
        : new Response("{}", { status: 503 });
    signups.push(Date.now() - START);
    if (line.answer === "open")
      return new Response(JSON.stringify({ access_token: "A", refresh_token: "R" }));
    if (line.answer === "broken") return new Response("{}");
    const [status, error_code] =
      line.answer === "full"
        ? [429, "over_request_rate_limit"]
        : [line.answer === "off" ? 422 : 503, "autre"];
    return new Response(JSON.stringify({ error_code }), { status });
  };
  const fetchLike = ((path: string, init: RequestInit) => {
    if (path.includes("/etat")) bodies.push(JSON.parse(init.body as string));
    if (line.lost) return Promise.resolve(new Response("{}", { status: 401 }));
    return line.mute && path.includes("/etat")
      ? new Promise<Response>(() => undefined)
      : Promise.resolve(reply(path));
  }) as typeof fetch;
  const api = createApi({
    former: false,
    ...{ url: "https://serveur.test", key: "k", fetch: fetchLike, storage },
    now: () => Date.now(),
  });
  const page = new EventTarget();
  const store = createStore({
    ...{ clock: () => Date.now(), storage, newSeed: () => 1, remote: api, page },
  });
  return { api, store, storage, line, signups, bodies, page };
}

let stop = (): void => undefined;
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});
afterEach(() => {
  stop();
  countGesturesOn(null);
  vi.useRealTimers();
});

describe("trop de comptes créés sur cette connexion (ADR 0214, 0218)", () => {
  it("le refus se dit, et le jeu redemande au rythme des places, pas toutes les trois secondes", async () => {
    const t = visitor("full");
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(t.api.session.crowded()).toBe(true);
    expect(t.store.isReady()).toBe(false);
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS * 4);
    expect(t.signups).toEqual([0, 1, 2, 3, 4].map((turn) => turn * ACCOUNT_RETRY_MS));
  });

  it("une place se libère : le jeu s'ouvre seul, près de l'ami dont le lien a attendu", async () => {
    const t = visitor("full", { [FRIEND_KEY]: "K7PM2Q" });
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS);
    expect(keptFriend(t.storage)).toBe("K7PM2Q");
    t.line.answer = "open";
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS);
    expect(t.store.isReady()).toBe(true);
    expect(t.api.session.crowded()).toBe(false);
    expect(t.bodies).toEqual([{ ami: "K7PM2Q", retour: true }]);
    expect(t.store.getInvited()).toEqual({ code: "K7PM2Q", arrival: "near" });
    const asked = t.signups.length;
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS * 4);
    expect(t.signups).toHaveLength(asked);
  });

  it.each(["down", "off", "broken"] as const)(
    "une panne n'est pas ce refus : « %s » ne le dit pas, et se réessaie comme avant",
    async (answer) => {
      const t = visitor(answer);
      stop = t.store.start();
      await vi.advanceTimersByTimeAsync(RETRY_MS * 2);
      expect(t.api.session.crowded()).toBe(false);
      expect(t.signups).toEqual([0, RETRY_MS, RETRY_MS * 2]);
    },
  );

  it("une panne pendant l'attente laisse le message, sans page vide entre deux essais", async () => {
    const t = visitor("full");
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(0);
    t.line.answer = "down";
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS + RETRY_MS);
    expect(t.api.session.crowded()).toBe(true);
  });

  it("le compte créé, une panne du jeu ne passe plus pour ce refus", async () => {
    const t = visitor("full");
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(0);
    Object.assign(t.line, { answer: "open", visits: false });
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS);
    expect(t.store.isReady()).toBe(false);
    expect(t.api.session.crowded()).toBe(false);
    expect(t.store.isSilent()).toBe(true);
    t.line.visits = true;
    await vi.advanceTimersByTimeAsync(RETRY_MS);
    expect(t.store.isReady()).toBe(true);
    expect(t.store.isSilent()).toBe(false);
  });

  it("le compte créé, sa première visite en route ne passe pas pour une panne", async () => {
    const t = visitor("full");
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(t.store.isSilent()).toBe(false);
    Object.assign(t.line, { answer: "open", mute: true });
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS);
    expect(t.bodies).toHaveLength(1);
    expect(t.api.session.crowded()).toBe(false);
    expect(t.store.isSilent()).toBe(false);
  });

  it("une session perdue ne passe pas pour une panne : sa fiche parle", async () => {
    const t = visitor("open", PLAYER);
    t.line.lost = true;
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(RETRY_MS);
    expect(t.api.session.lost()).toBe(true);
    expect(t.store.isSilent()).toBe(false);
  });

  it("aller et revenir redemande tout de suite, sans multiplier les essais suivants", async () => {
    const t = visitor("full");
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(1_000);
    for (let turn = 0; turn < 5; turn++) {
      t.store.leave();
      await vi.advanceTimersByTimeAsync(100);
      t.store.back();
      await vi.advanceTimersByTimeAsync(100);
    }
    expect(t.signups).toContain(1_100);
    const asked = t.signups.length;
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS * 3);
    expect(t.signups).toHaveLength(asked + 3);
  });

  it("aller et revenir pendant une panne ne multiplie pas les essais", async () => {
    const t = visitor("full");
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(1_000);
    t.line.answer = "down";
    for (let turn = 0; turn < 5; turn++) {
      t.store.leave();
      await vi.advanceTimersByTimeAsync(100);
      t.store.back();
      await vi.advanceTimersByTimeAsync(100);
    }
    const asked = t.signups.length;
    await vi.advanceTimersByTimeAsync(RETRY_MS * 3);
    expect(t.signups).toHaveLength(asked + 3);
  });

  it("la place libérée au retour n'envoie qu'une visite", async () => {
    const t = visitor("full");
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(1_000);
    t.line.answer = "open";
    t.store.back();
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS * 2);
    expect(t.store.isReady()).toBe(true);
    expect(t.bodies).toHaveLength(1);
  });

  it("des visites qui échouent ensemble ne laissent qu'une attente", async () => {
    const t = visitor("open", PLAYER);
    t.line.visits = false;
    stop = t.store.start();
    for (let turn = 0; turn < 3; turn++) t.store.back();
    await vi.advanceTimersByTimeAsync(0);
    const asked = t.bodies.length;
    await vi.advanceTimersByTimeAsync(RETRY_MS);
    expect(t.bodies).toHaveLength(asked + 1);
  });

  it("le refus remplace les attentes de toutes les visites", async () => {
    const t = visitor("down");
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(1_000);
    t.store.leave();
    await vi.advanceTimersByTimeAsync(500);
    t.line.answer = "full";
    await vi.advanceTimersByTimeAsync(RETRY_MS + ACCOUNT_RETRY_MS);
    expect(t.signups).toEqual([0, 1_000, RETRY_MS, RETRY_MS + ACCOUNT_RETRY_MS]);
  });

  it("le réseau revient deux fois : une seule demande à chaque fois", async () => {
    const t = visitor("open", PLAYER);
    t.line.visits = false;
    stop = t.store.start();
    for (const asked of [1, 2, 3]) {
      await vi.advanceTimersByTimeAsync(500);
      expect(t.bodies).toHaveLength(asked);
      t.page.dispatchEvent(new Event("online"));
    }
  });

  it("le réseau revient : le jeu redemande tout de suite, une seule fois", async () => {
    const t = visitor("full");
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(1_000);
    t.page.dispatchEvent(new Event("online"));
    await vi.advanceTimersByTimeAsync(0);
    expect(t.signups).toEqual([0, 1_000]);
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS * 2);
    expect(t.signups).toEqual([0, 1_000, 1_000 + ACCOUNT_RETRY_MS, 1_000 + ACCOUNT_RETRY_MS * 2]);
    stop();
    t.page.dispatchEvent(new Event("online"));
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS);
    expect(t.signups).toHaveLength(4);
  });

  it("un autre onglet a obtenu le compte : ce refus ne se dit plus, même si le jeu est en panne", async () => {
    const first = visitor("full");
    const second = visitor("full", {}, first.storage);
    const stops = [first.store.start(), second.store.start()];
    stop = () => {
      for (const each of stops) each();
    };
    await vi.advanceTimersByTimeAsync(1_000);
    Object.assign(first.line, { answer: "open", visits: false });
    second.line.visits = false;
    first.store.back();
    await vi.advanceTimersByTimeAsync(0);
    expect(second.api.session.crowded()).toBe(true);
    second.page.dispatchEvent(Object.assign(new Event("storage"), { key: SESSION_KEY }));
    await vi.advanceTimersByTimeAsync(0);
    expect(second.api.session.crowded()).toBe(false);
    expect(second.store.isSilent()).toBe(true);
    expect(second.signups).toEqual([0]);
  });

  it("après cette attente, le suivi des combats du serveur marche comme avant", async () => {
    const t = visitor("full");
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(1_000);
    t.store.leave();
    t.store.back();
    await vi.advanceTimersByTimeAsync(1_000);
    const begun = duel();
    Object.assign(t.line, { answer: "open", state: duel({ resolveAt: begun.now + 1_000 }) });
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS);
    expect(t.store.isReady()).toBe(true);
    const asked = t.bodies.length;
    await vi.advanceTimersByTimeAsync(31_000);
    expect(t.bodies.length).toBeGreaterThan(asked);
  });

  it("après des allers-retours en panne, le suivi des combats repart", async () => {
    const t = visitor("down");
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(1_000);
    for (let turn = 0; turn < 5; turn++) {
      t.store.leave();
      t.store.back();
      await vi.advanceTimersByTimeAsync(100);
    }
    const begun = duel();
    Object.assign(t.line, { answer: "open", state: duel({ resolveAt: begun.now + 1_000 }) });
    await vi.advanceTimersByTimeAsync(RETRY_MS);
    expect(t.store.isReady()).toBe(true);
    const asked = t.bodies.length;
    await vi.advanceTimersByTimeAsync(31_000);
    expect(t.bodies.length).toBeGreaterThan(asked);
  });

  it("compté une fois par ouverture, et envoyé avec la première visite (C-17)", async () => {
    const t = visitor("full");
    countGesturesOn(t.storage);
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS * 2);
    expect(pendingGestures(t.storage)).toEqual({ crowdedSeen: 1 });
    t.line.answer = "open";
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS);
    expect(t.bodies).toEqual([{ retour: true, gestures: { crowdedSeen: 1 } }]);
    expect(pendingGestures(t.storage)).toEqual({});
  });
});
