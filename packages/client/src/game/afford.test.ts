import { createPlayer, levelCost } from "@o27/core";
import { describe, expect, it } from "vitest";
import { canAfford } from "./afford";

describe("de quoi payer un bâtiment", () => {
  const start = createPlayer(7, 0, 0);

  it("oui quand chaque ressource couvre le prix, non dès qu'une manque", () => {
    const cost = levelCost(start, "plasmid", 1);
    const rich = { ...start, resources: { ...start.resources, ...cost } };
    expect(canAfford(rich, "plasmid", 1)).toBe(true);
    const poor = { ...rich, resources: { ...rich.resources, bricks: cost.bricks - 1 } };
    expect(canAfford(poor, "plasmid", 1)).toBe(cost.bricks === 0);
  });
});
