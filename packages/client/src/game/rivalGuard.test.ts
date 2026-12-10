import { DAY_MS, createPlayer, nearRivals } from "@o27/core";
import type { HumanIntel, PlayerState, Rival } from "@o27/core";
import { describe, expect, it } from "vitest";
import { translate } from "./text";
import type { TextKey } from "@o27/data";
import { guardLine, guardRangeText } from "./rivalGuard";

const fr = (key: TextKey): string => translate("fr", key);

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 12 * DAY_MS;

function player(): PlayerState {
  return { ...createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 }), tier: 9 };
}

function neighbour(state: PlayerState): Rival {
  const rival = nearRivals(state)[0];
  if (rival === undefined) throw new Error("un voisin attendu");
  return rival;
}

/** Ce qu'un espionnage d'une espèce humaine a rapporté : seule la défense compte ici. */
function intel(defense: number): HumanIntel {
  return {
    at: NOW,
    level: 1,
    total: 0,
    sugar: 0,
    bricks: 0,
    proteins: 0,
    defense,
    troopsLow: 0,
    troopsHigh: 0,
    troops: null,
    shieldUntil: 0,
  };
}

describe("la garde d'un rival, à l'écran", () => {
  it("un organisme non espionné : une fourchette, jamais sous 1", () => {
    const state = player();
    const rival = { ...neighbour(state), human: false };
    expect(guardLine(state, rival, 10, false, fr)).toBe("7–13");
    expect(guardLine(state, rival, 1, false, fr)).toBe("1–2");
  });

  it("la fiche d'un organisme non espionné dit la même fourchette, en phrase", () => {
    expect(guardRangeText("entre {a} et {b}", 10)).toBe("entre 7 et 13");
    expect(guardRangeText("between {a} and {b}", 1)).toBe("between 1 and 2");
  });

  it("un organisme espionné : la garde exacte", () => {
    const state = player();
    const rival = { ...neighbour(state), human: false };
    expect(guardLine(state, rival, 10, true, fr)).toBe("10");
  });

  it("une espèce humaine espionnée : sa défense", () => {
    const base = player();
    const rival = { ...neighbour(base), human: true };
    const state = { ...base, intel: { [rival.id]: intel(42) } };
    expect(guardLine(state, rival, 10, true, fr)).toBe("42");
    expect(guardLine(state, rival, 10, false, fr)).toBe("42");
  });

  it("une espèce humaine sans rapport, ou dont la défense n'est pas révélée : « ? »", () => {
    const base = player();
    const rival = { ...neighbour(base), human: true };
    expect(guardLine(base, rival, 10, true, fr)).toBe("?");
    const hidden = { ...base, intel: { [rival.id]: intel(0) } };
    expect(guardLine(hidden, rival, 10, false, fr)).toBe("?");
  });
});

describe("les signes de la garde viennent des textes", () => {
  it("en anglais comme en français, la même fourchette et le même signe inconnu", () => {
    const base = player();
    const en = (key: TextKey): string => translate("en", key);
    const organism = { ...neighbour(base), human: false };
    const human = { ...neighbour(base), human: true };
    expect(guardLine(base, organism, 10, false, en)).toBe("7–13");
    expect(guardLine(base, human, 10, false, en)).toBe("?");
  });
});
