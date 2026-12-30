import { newHeroes } from "@o27/core";
import type { GameEvent, OwnedHero, PlayerState, Report } from "@o27/core";
import type { HeroId } from "@o27/data";
import type * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NOW, fighter } from "./essences.fixture";
import { SEEN_PARTIES_KEY, formedIn } from "./formedHeroes";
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

const having = (
  heroes: readonly HeroId[],
  formed: readonly HeroId[] = [],
  reports: readonly Report[] = [],
): PlayerState => {
  const owned = Object.fromEntries(heroes.map((hero) => [hero, one]));
  const fight = fighter({ formed: [...formed].sort() }, { heroes: { owned } });
  return { ...fight, reports: [...reports] };
};
const paid = (hero: HeroId): Report => ({
  ...{ at: NOW, kind: "raid", won: true, who: "o:12", sugar: 0, bricks: 0, proteins: 0 },
  ...{ lost: 0, troops: 0, essences: { hero, gains: { revenge: 4 }, waiting: 0 } },
});
const gained = (hero: HeroId, byFights = false): GameEvent => ({
  ...{ type: "heroGained", at: NOW, hero, ...(byFights ? { byFights } : {}) },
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
  const store = { isReady: () => ready };
  const Shown = (props: { readonly state: PlayerState }) => useFormedHeroes(store, props.state);
  const view = mountLive(Shown, { state: first });
  const read = () => view.tree() as readonly [HeroId | null, () => void];
  return {
    hero: () => read()[0],
    done: () => {
      read()[1]();
    },
    become: (state: PlayerState) => {
      view.set({ state });
    },
  };
}

describe("la fête d'un héros formé par les combats, sans coffre (ADR 0256)", () => {
  it("la première fois, les héros déjà formés sont tenus pour vus : aucune fête", () => {
    expect(screen(having([OLD], [OLD])).hero()).toBeNull();
  });

  it("formé pendant l'absence : la fête vient, une seule fois", () => {
    screen(having([OLD]));
    const back = screen(having([OLD, FORMED], [FORMED]));
    expect(back.hero()).toBe(FORMED);
    back.done();
    expect(back.hero()).toBeNull();
    expect(screen(having([OLD, FORMED], [FORMED])).hero()).toBeNull();
  });

  it("formé par le choix, page fermée avant la fête : elle attend la visite d'après", () => {
    const shown = screen(having([OLD]));
    shown.become(having([OLD, FORMED], [FORMED]));
    expect(shown.hero()).toBe(FORMED);
    expect(screen(having([OLD, FORMED], [FORMED])).hero()).toBe(FORMED);
  });

  it("payé par un combat puis sorti d'un coffre ailleurs : jamais cette fête", () => {
    screen(having([OLD]));
    expect(screen(having([OLD, FORMED], [], [paid(FORMED)])).hero()).toBeNull();
  });

  it("Un héros de coffre arrivé en même temps ne fait pas perdre la fête", () => {
    const shown = screen(having([OLD]));
    shown.become(having([OLD, FORMED], [FORMED], [paid(FORMED)]));
    shown.become(having([OLD, FORMED, FROM_CHEST], [FORMED], [paid(FORMED)]));
    expect(shown.hero()).toBe(FORMED);
    expect(screen(having([OLD, FORMED, FROM_CHEST], [FORMED])).hero()).toBe(FORMED);
  });

  it("deux héros formés : l'un après l'autre", () => {
    const shown = screen(having([OLD]));
    shown.become(having([OLD, FORMED, FROM_CHEST], [FORMED, FROM_CHEST]));
    expect(shown.hero()).toBe(FROM_CHEST);
    shown.done();
    expect(shown.hero()).toBe(FORMED);
    shown.done();
    expect(shown.hero()).toBeNull();
  });

  it("une autre saison repart sans rien fêter, et rien ne se lit avant le serveur", () => {
    const shown = screen(having([OLD]));
    const next = having([FORMED], [FORMED]);
    const reborn = { ...next, seasonStart: next.seasonStart + 1 };
    expect(screen(reborn).hero()).toBeNull();
    shown.become(reborn);
    expect(shown.hero()).toBeNull();
    kept.clear();
    expect(screen(next, false).hero()).toBeNull();
    expect(kept.size).toBe(0);
  });

  it("une mémoire abîmée ou refusée ne fête rien et ne casse rien (F-19)", () => {
    const now = having([OLD, FORMED], [FORMED]);
    for (const broken of ["{", "[]", '{"game":3}', '{"game":"7/0","heroes":"tous"}']) {
      kept.set(SEEN_PARTIES_KEY, broken);
      expect(screen(now).hero()).toBeNull();
      expect(JSON.parse(kept.get(SEEN_PARTIES_KEY) ?? "")).toMatchObject({ heroes: [FORMED] });
    }
    const refuse = (): never => {
      throw new Error("refusé");
    };
    vi.stubGlobal("window", { localStorage: { getItem: refuse, setItem: refuse } });
    const shown = screen(having([OLD]));
    shown.become(now);
    expect(shown.hero()).toBe(FORMED);
    shown.done();
    expect(shown.hero()).toBeNull();
  });

  it("écriture refusée, lecture permise : fermée, elle ne revient pas dans la visite", () => {
    screen(having([OLD]));
    const setItem = (): never => {
      throw new Error("plein");
    };
    const getItem = (key: string) => kept.get(key) ?? null;
    vi.stubGlobal("window", { localStorage: { getItem, setItem } });
    const shown = screen(having([OLD, FORMED], [FORMED]));
    expect(shown.hero()).toBe(FORMED);
    shown.done();
    shown.become(having([OLD, FORMED], [FORMED], [paid(FORMED)]));
    expect(shown.hero()).toBeNull();
  });

  it("l'ouverture des coffres ignore un héros venu des combats", () => {
    const before = { heroes: newHeroes(), tier: 9 };
    expect(revealsOf([gained(FORMED, true)], before)).toEqual([]);
    expect(formedIn([gained(FORMED, true), gained(OLD)])).toEqual([FORMED]);
  });
});
