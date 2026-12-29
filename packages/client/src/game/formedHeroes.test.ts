import { newHeroes } from "@o27/core";
import type { GameEvent, OwnedHero, PlayerState, Report } from "@o27/core";
import type { HeroId } from "@o27/data";
import type * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NOW, fighter } from "./essences.fixture";
import { KNOWN_HEROES_KEY, gainedIn } from "./formedHeroes";
import { revealsOf } from "./heroReveal";
import { mountLive } from "./liveHooks.fixture";
import { useFormedHeroes } from "./useFormedHeroes";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

const FORMED: HeroId = "heros-mosasaure";
const OLD: HeroId = "heros-ammonite";
const FROM_CHEST: HeroId = "heros-limule";
const one: OwnedHero = { level: 1, stars: 0, experience: 0 };

const having = (heroes: readonly HeroId[], reports: readonly Report[] = []): PlayerState => {
  const owned = Object.fromEntries(heroes.map((hero) => [hero, one]));
  return { ...fighter({}, { heroes: { owned } }), reports: [...reports] };
};
const paid = (hero: HeroId | null, at = NOW): Report => ({
  ...{ at, kind: "raid", won: true, who: "o:12", sugar: 0, bricks: 0, proteins: 0 },
  ...{ lost: 0, troops: 0, essences: { hero, gains: { revenge: 4 }, waiting: 0 } },
});
const gained = (hero: HeroId, byFights = false): GameEvent => ({
  type: "heroGained",
  at: NOW,
  hero,
  ...(byFights ? { byFights } : {}),
});

const kept = new Map<string, string>();

beforeEach(() => {
  kept.clear();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

function screen(first: PlayerState, ready = true) {
  let state = first;
  let tell: ((events: readonly GameEvent[]) => void) | null = null;
  const store = {
    getState: () => state,
    isReady: () => ready,
    onEvents: (listener: (events: readonly GameEvent[]) => void) => {
      tell = listener;
      return () => undefined;
    },
  };
  const Shown = (props: { readonly state: PlayerState }) => useFormedHeroes(store, props.state);
  const view = mountLive(Shown, { state });
  const read = () => view.tree() as readonly [HeroId | null, () => void];
  return {
    hero: () => read()[0],
    done: () => {
      read()[1]();
    },
    become: (next: PlayerState, events: readonly GameEvent[] = []) => {
      state = next;
      tell?.(events);
      view.set({ state: next });
    },
  };
}

describe("la fête d'un héros formé par les combats, sans coffre (ADR 0256)", () => {
  it("la première fois, les héros déjà là sont connus : aucune fête", () => {
    expect(screen(having([OLD], [paid(OLD)])).hero()).toBeNull();
  });

  it("formé pendant l'absence : le rapport le dit, la fête vient, une seule fois", () => {
    screen(having([OLD]));
    const back = screen(having([OLD, FORMED], [paid(FORMED)]));
    expect(back.hero()).toBe(FORMED);
    back.done();
    expect(back.hero()).toBeNull();
    expect(screen(having([OLD, FORMED], [paid(FORMED)])).hero()).toBeNull();
  });

  it("fermé avant de voir la fête : elle attend la visite d'après", () => {
    screen(having([OLD]));
    expect(screen(having([OLD, FORMED], [paid(FORMED)])).hero()).toBe(FORMED);
    expect(screen(having([OLD, FORMED], [paid(FORMED)])).hero()).toBe(FORMED);
  });

  it("formé par le choix du héros, sans rapport : l'événement suffit", () => {
    const shown = screen(having([OLD]));
    shown.become(having([OLD, FORMED]), [gained(FORMED, true)]);
    expect(shown.hero()).toBe(FORMED);
  });

  it("sorti d'un coffre : jamais cette fête, même s'il est suivi", () => {
    const shown = screen(having([OLD]));
    const next = having([OLD, FROM_CHEST], [paid(FROM_CHEST)]);
    shown.become(next, [gained(FROM_CHEST)]);
    expect(shown.hero()).toBeNull();
    expect(screen(next).hero()).toBeNull();
  });

  it("trouvé ailleurs, sans rapport qui le paie : il devient connu, sans fête", () => {
    screen(having([OLD]));
    expect(screen(having([OLD, FORMED], [paid(OLD), paid(null)])).hero()).toBeNull();
    expect(kept.get(KNOWN_HEROES_KEY)).toContain(FORMED);
  });

  it("un vieux rapport ne fête pas un héros trouvé depuis dans un coffre", () => {
    screen(having([OLD]));
    const late = having([OLD, FORMED], [paid(FORMED, NOW - 60_000)]);
    expect(screen(late).hero()).toBeNull();
  });

  it("deux héros formés : l'un après l'autre", () => {
    const shown = screen(having([OLD]));
    const both = having([OLD, FORMED, FROM_CHEST]);
    shown.become(both, [gained(FORMED, true), gained(FROM_CHEST, true)]);
    expect(shown.hero()).toBe(FORMED);
    shown.done();
    expect(shown.hero()).toBe(FROM_CHEST);
  });

  it("une autre saison repart sans rien fêter, et rien ne se lit avant le serveur", () => {
    screen(having([OLD]));
    const next = having([FORMED], [paid(FORMED)]);
    expect(screen({ ...next, seasonStart: next.seasonStart + 1 }).hero()).toBeNull();
    kept.clear();
    expect(screen(having([OLD]), false).hero()).toBeNull();
    expect(kept.size).toBe(0);
  });

  it("une mémoire abîmée ou refusée ne fête rien et ne casse rien (F-19)", () => {
    const now = having([OLD, FORMED], [paid(FORMED)]);
    for (const broken of ["{", "[]", '{"game":3}', '{"game":"7/0","heroes":"tous"}']) {
      kept.set(KNOWN_HEROES_KEY, broken);
      expect(screen(now).hero()).toBeNull();
      expect(JSON.parse(kept.get(KNOWN_HEROES_KEY) ?? "")).toMatchObject({ heroes: [OLD, FORMED] });
    }
    const refuse = (): never => {
      throw new Error("refusé");
    };
    vi.stubGlobal("window", { localStorage: { getItem: refuse, setItem: refuse } });
    const shown = screen(having([OLD]));
    shown.become(having([OLD, FORMED]), [gained(FORMED, true)]);
    expect(shown.hero()).toBe(FORMED);
    shown.done();
    expect(shown.hero()).toBeNull();
  });

  it("l'ouverture des coffres ignore un héros venu des combats", () => {
    const before = { heroes: newHeroes(), tier: 9 };
    expect(revealsOf([gained(FORMED, true)], before)).toEqual([]);
    expect(gainedIn([gained(FORMED, true), gained(OLD)])).toEqual({
      byFights: [FORMED],
      byChests: [OLD],
    });
  });
});
