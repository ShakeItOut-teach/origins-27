import { orderTier } from "@o27/core";
import type { RewardChest } from "@o27/core";
import { translate } from "./text";
import { describe, expect, it } from "vitest";
import {
  NOTHING_SEEN,
  STOCK_SEEN_KEY,
  chestIds,
  chestName,
  stockLabel,
  freshInStock,
  readSeen,
  saveSeen,
  settleSeen,
  stockItems,
} from "./stock";

function memory(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

const blocked = {
  getItem: (): string | null => {
    throw new Error("bloqué");
  },
  setItem: () => {
    throw new Error("plein");
  },
};

function chest(kind: RewardChest["kind"], at: number, level = 0): RewardChest {
  return { kind, at, level, sugar: 0, bricks: 0, proteins: 0, energy: 0, boosts: 0 };
}

const BOOST_TIER = orderTier("useBoost");

describe("ce que le stock contient", () => {
  it("chaque coffre a son identifiant, même deux coffres pareils", () => {
    const twins = [chest("quest", 10), chest("quest", 10), chest("league", 10, 2)];
    expect(chestIds(twins)).toEqual(["quest-10-0", "quest-10-0-2", "league-10-2"]);
  });

  it("les accélérateurs n'y sont qu'à partir du palier où ils servent", () => {
    const chests = [chest("quest", 1)];
    expect(stockItems({ tier: BOOST_TIER - 1, chests, boosts: 3 })).toEqual({
      chests: ["quest-1-0"],
      boosts: 0,
    });
    expect(stockItems({ tier: BOOST_TIER, chests, boosts: 3 })).toEqual({
      chests: ["quest-1-0"],
      boosts: 3,
    });
  });
});

describe("ce que le stock dit", () => {
  const fr = (key: Parameters<typeof translate>[1]) => translate("fr", key, false);
  const en = (key: Parameters<typeof translate>[1]) => translate("en", key, false);

  it("le nom d'un coffre, et celui d'une ligue dit laquelle", () => {
    expect(chestName(chest("quest", 1), fr)).toBe("Coffre de quête");
    expect(chestName(chest("league", 1, 2), fr)).toBe("Coffre de ligue · Chasseur");
    expect(chestName(chest("league", 1, 0), en)).toMatch(/^League chest · /);
  });

  it("le bouton dit le total et les nouveaux, au singulier comme au pluriel", () => {
    expect(stockLabel(1, 0, fr)).toBe("Stock, 1 objet");
    expect(stockLabel(1, 1, fr)).toBe("Stock, 1 objet, nouveau");
    expect(stockLabel(5, 0, fr)).toBe("Stock, 5 objets");
    expect(stockLabel(5, 1, fr)).toBe("Stock, 5 objets, dont 1 nouveau");
    expect(stockLabel(5, 3, fr)).toBe("Stock, 5 objets, dont 3 nouveaux");
    expect(stockLabel(5, 3, en)).toBe("Stock, 5 items, 3 new");
  });
});

describe("le point rouge : ce qui est nouveau", () => {
  const items = { chests: ["quest-1-0", "league-2-1"], boosts: 3 };

  it("rien de vu : tout est nouveau", () => {
    const fresh = freshInStock(items, { chests: [], boosts: 0 });
    expect(fresh).toEqual({ chests: ["quest-1-0", "league-2-1"], boosts: 3, count: 5 });
  });

  it("vu : plus rien de nouveau, jusqu'au prochain objet", () => {
    const seen = { chests: [...items.chests], boosts: items.boosts };
    expect(freshInStock(items, seen).count).toBe(0);
    const more = { chests: [...items.chests, "quest-9-0"], boosts: 4 };
    expect(freshInStock(more, seen)).toEqual({ chests: ["quest-9-0"], boosts: 1, count: 2 });
  });

  it("un accélérateur dépensé, puis un autre gagné : le gagné est nouveau", () => {
    // Deux dépensés : ce qui est vu descend avec ce qui reste.
    const settled = settleSeen({ chests: [], boosts: 3 }, { chests: [], boosts: 1 });
    expect(settled.boosts).toBe(1);
    expect(freshInStock({ chests: [], boosts: 2 }, settled).boosts).toBe(1);
  });

  it("un coffre ouvert n'est plus gardé parmi les vus : la liste ne grossit pas", () => {
    const seen = { chests: ["quest-1-0", "quest-2-0"], boosts: 0 };
    expect(settleSeen(seen, { chests: ["quest-2-0"], boosts: 0 }).chests).toEqual(["quest-2-0"]);
  });

  it("rien à remettre au pas : la même valeur, rien à écrire", () => {
    const seen = { chests: ["quest-1-0"], boosts: 1 };
    expect(settleSeen(seen, { chests: ["quest-1-0", "quest-2-0"], boosts: 4 })).toBe(seen);
  });

  it("sur un autre appareil, les points reviennent une fois", () => {
    const here = memory();
    saveSeen(here, { chests: [...items.chests], boosts: items.boosts });
    expect(freshInStock(items, readSeen(here)).count).toBe(0);
    expect(freshInStock(items, readSeen(memory())).count).toBe(5);
  });
});

describe("la clé du stock vu sur l'appareil (règle F-19)", () => {
  it("absente : rien de vu", () => {
    expect(readSeen(memory())).toEqual(NOTHING_SEEN);
  });

  it("abîmée : rien de vu, sans exception", () => {
    for (const value of ["{", "null", "[]", '"vu"', "3", '{"chests": "a", "boosts": "3"}']) {
      expect(readSeen(memory({ [STOCK_SEEN_KEY]: value }))).toEqual({ chests: [], boosts: 0 });
    }
  });

  it("en partie abîmée : on garde ce qui se lit", () => {
    const mixed = JSON.stringify({ chests: ["quest-1-0", 4, null], boosts: -2 });
    expect(readSeen(memory({ [STOCK_SEEN_KEY]: mixed }))).toEqual({
      chests: ["quest-1-0"],
      boosts: 0,
    });
    const half = JSON.stringify({ chests: [], boosts: 2.5 });
    expect(readSeen(memory({ [STOCK_SEEN_KEY]: half })).boosts).toBe(0);
  });

  it("ancienne, avec des champs qu'on ne connaît plus : ils sont laissés", () => {
    const old = JSON.stringify({ chests: ["quest-1-0"], boosts: 1, teleports: ["x"] });
    expect(readSeen(memory({ [STOCK_SEEN_KEY]: old }))).toEqual({
      chests: ["quest-1-0"],
      boosts: 1,
    });
  });

  it("une liste démesurée n'est lue qu'en partie", () => {
    const huge = JSON.stringify({
      chests: Array.from({ length: 5000 }, (_, i) => `c-${String(i)}`),
    });
    expect(readSeen(memory({ [STOCK_SEEN_KEY]: huge })).chests.length).toBeLessThanOrEqual(500);
  });

  it("gardée, puis relue telle quelle", () => {
    const storage = memory();
    expect(saveSeen(storage, { chests: ["quest-1-0"], boosts: 2 })).toBe(true);
    expect(readSeen(storage)).toEqual({ chests: ["quest-1-0"], boosts: 2 });
  });

  it("un stockage bloqué ou plein ne casse pas le jeu, et le dit", () => {
    expect(readSeen(blocked)).toEqual({ chests: [], boosts: 0 });
    expect(saveSeen(blocked, { chests: [], boosts: 1 })).toBe(false);
  });
});
