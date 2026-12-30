import { MICRO } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ChestLoot } from "../game/chestLoot";
import type { Lang } from "../game/text";
import { readTokens } from "../game/tokenSheet.fixture";
import { ChestItems } from "./ChestItems";
import { sceneOf } from "./capsuleScene.fixture";
import { revealFor } from "./reveals.fixture";

const FULL: ChestLoot = {
  sugar: 120 * MICRO,
  bricks: 80 * MICRO,
  proteins: 40 * MICRO,
  energy: 10,
  boosts: 2,
};
const NOTHING: ChestLoot = { sugar: 0, bricks: 0, proteins: 0, energy: 0, boosts: 0 };

function items(loot: ChestLoot, lang: Lang = "fr"): string {
  return renderToStaticMarkup(createElement(ChestItems, { loot, lang, list: { current: null } }));
}

describe("les gains du champignon (G-35, G-60, ADR 0166)", () => {
  it("deux accélérateurs : une icône, +2, et leur nom dit au pluriel", () => {
    const html = items({ ...NOTHING, boosts: 2 });
    expect(html).toContain('data-icon="boost"');
    expect(html).toContain("+2");
    expect(html).toContain('aria-label="Accélérateurs gagnés\u00a0: 2"');
    expect(html.replace(/<[^>]*>/g, "")).toBe("+2");
    expect(items({ ...NOTHING, boosts: 2 }, "en")).toContain('aria-label="Boosters gained: 2"');
  });

  it("un accélérateur a la même icône que dans une capsule, dans la même pastille", () => {
    const capsule = sceneOf({ ...revealFor("rare", "cells"), boosts: 1 });
    for (const html of [items({ ...NOTHING, boosts: 1 }), capsule]) {
      expect(html).toContain('data-icon="boost"');
      expect(html).toMatch(/<li class="chest-gain"/);
    }
  });

  it("l'énergie et les ressources s'envolent, l'accélérateur reste ; chacune se dit", () => {
    const html = items(FULL);
    const flying = [...html.matchAll(/data-flight="(\w+)"/g)].map(([, kind]) => kind);
    expect(flying).toEqual(["sugar", "bricks", "proteins", "energy"]);
    expect(html).toContain('aria-label="Énergie\u00a0: +5"');
    expect(html).toContain('aria-label="ATP\u00a0: +120"');
  });

  it("un coffre de ligue des premiers dit ses coffres de héros, au singulier comme au pluriel", () => {
    const html = items({ ...FULL, heroChests: 5 });
    expect(html).toContain('aria-label="+5 coffres de héros"');
    expect(html.match(/data-icon="chest"/g)).toHaveLength(1);
    expect(html.replace(/<[^>]*>/g, " ").trim()).toMatch(/\+5$/);
    expect(items({ ...NOTHING, heroChests: 1 })).toContain('aria-label="+1 coffre de héros"');
    expect(items({ ...NOTHING, heroChests: 1 }, "en")).toContain('aria-label="+1 hero chest"');
    expect(items({ ...NOTHING, heroChests: 4 }, "en")).toContain('aria-label="+4 hero chests"');
    expect(items(FULL)).not.toContain('data-icon="chest"');
  });

  it("les gains du champignon sont posés en moins d'une seconde", () => {
    const { seconds } = readTokens();
    const orders = [...items(FULL).matchAll(/--chest-order:([\d.]+)/g)].map(([, n]) => Number(n));
    expect(orders).toHaveLength(5);
    expect(seconds("--dur-chest") + seconds("--dur-press") * Math.max(...orders)).toBeLessThan(1);
  });
});
