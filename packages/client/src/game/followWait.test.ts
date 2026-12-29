import { describe, expect, it } from "vitest";
import { NOW, fighter } from "./essences.fixture";
import { followSeen, followWaits } from "./followWait";
import type { Shelf } from "./shelf";

function shelf(): Shelf {
  const kept = new Map<string, string>();
  return {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => {
      kept.set(key, value);
    },
  };
}

describe("des essences attendent un choix (ADR 0256)", () => {
  it("la pastille s'allume, s'éteint au toucher, et se rallume quand il en arrive d'autres", () => {
    const device = shelf();
    const state = fighter({ waiting: 4 });
    expect(followWaits(state, device)).toBe(true);
    followSeen(state, device);
    expect(followWaits(state, device)).toBe(false);
    expect(followWaits({ ...state, now: NOW + 1000 }, device)).toBe(false);
    expect(followWaits(fighter({ waiting: 6, paid: { newFoe: 1 } }), device)).toBe(true);
    expect(followWaits(fighter({ waiting: 4, day: 11 }), device)).toBe(true);
  });

  it("un choix qui laisse un reste ne rallume pas la pastille (T1-21)", () => {
    const device = shelf();
    followSeen(fighter({ waiting: 10, paid: { revenge: 1 } }), device);
    expect(followWaits(fighter({ waiting: 4, paid: { revenge: 1 } }), device)).toBe(false);
    expect(followWaits(fighter({ waiting: 6, paid: { revenge: 1, newFoe: 1 } }), device)).toBe(
      true,
    );
  });

  it("une autre partie, une autre saison : la pastille revient", () => {
    const device = shelf();
    const state = fighter({ waiting: 4 });
    followSeen(state, device);
    expect(followWaits({ ...state, seed: state.seed + 1 }, device)).toBe(true);
    expect(followWaits({ ...state, seasonStart: state.seasonStart + 1 }, device)).toBe(true);
  });

  it("rien n'attend, ou le palier n'est pas venu : pas de pastille, et rien de retenu", () => {
    const device = shelf();
    expect(followWaits(fighter({ waiting: 0 }), device)).toBe(false);
    const early = fighter({ waiting: 4 }, { tier: 7 });
    expect(followWaits(early, device)).toBe(false);
    followSeen(early, device);
    expect(followWaits(fighter({ waiting: 4 }), device)).toBe(true);
  });

  it("un appareil qui n'écrit rien garde la pastille, sans erreur", () => {
    const state = fighter({ waiting: 4 });
    followSeen(state, null);
    expect(followWaits(state, null)).toBe(true);
  });
});
