import { describe, expect, it } from "vitest";
import { lootLaunches, onLootHome, sendLootHome } from "./lootFlight";

const UNIT = 1_000_000;
const loot = { sugar: 500 * UNIT, bricks: 0, proteins: 3 * UNIT, energy: 2, boosts: 1 };

describe("le butin d'un coffre qui vole vers les compteurs", () => {
  it("part pour chaque ressource gagnée et pour l'énergie, d'où le gain est écrit", () => {
    const launches = lootLaunches(loot, (kind) => ({ x: kind.length, y: 10 }));
    expect(launches.map((launch) => launch.kind)).toEqual(["sugar", "proteins", "energy"]);
    expect(launches[0]).toMatchObject({ x: 5, y: 10 });
    for (const launch of launches) expect(launch.grains).toBeGreaterThanOrEqual(3);
  });

  it("ne fait rien partir de ce qui n'est plus à l'écran", () => {
    expect(lootLaunches(loot, (kind) => (kind === "energy" ? { x: 0, y: 0 } : null))).toEqual([
      { kind: "energy", x: 0, y: 0, grains: 3 },
    ]);
  });

  it("cinq points d'énergie lancent quatre grains, comme avant les demi-points (ADR 0272)", () => {
    const chest = { ...loot, sugar: 0, proteins: 0, energy: 10 };
    expect(lootLaunches(chest, () => ({ x: 0, y: 0 })).map(({ grains }) => grains)).toEqual([4]);
  });

  it("prévient ceux qui écoutent, et plus après qu'ils ont cessé", () => {
    const heard: number[] = [];
    const stop = onLootHome((launches) => heard.push(launches.length));
    sendLootHome([{ kind: "sugar", x: 0, y: 0, grains: 3 }]);
    sendLootHome([]);
    stop();
    sendLootHome([{ kind: "sugar", x: 0, y: 0, grains: 3 }]);
    expect(heard).toEqual([1]);
  });
});
