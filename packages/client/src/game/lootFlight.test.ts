import { describe, expect, it } from "vitest";
import { lootLaunches, lootLines, onLootHome, sendLootHome } from "./lootFlight";
import { fillText } from "./researchTree";
import { translate } from "./text";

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

describe("le butin d'un coffre se lit dans les deux langues (2e relecture du gardien)", () => {
  const chest = { sugar: 2_000_000, bricks: 0, proteins: 0, energy: 3, boosts: 1 };

  it("chaque ligne vient d'une phrase à trou, pas d'un « + » collé au nombre", () => {
    expect(lootLines(chest, "fr")).toEqual([
      { kind: "sugar", text: fillText(translate("fr", "chest.gain"), { n: "2" }), flies: true },
      {
        kind: "energy",
        text: fillText(translate("fr", "chest.gainEnergy"), { n: "3" }),
        flies: true,
      },
      {
        kind: "boosts",
        text: fillText(translate("fr", "chest.gainBoost"), { n: "1" }),
        flies: false,
      },
    ]);
    expect(lootLines(chest, "en")[2]?.text).toBe(
      fillText(translate("en", "chest.gainBoost"), { n: "1" }),
    );
  });

  it("ce qui n'est pas dans le coffre n'a pas de ligne", () => {
    expect(lootLines({ sugar: 0, bricks: 0, proteins: 0, energy: 0, boosts: 0 }, "fr")).toEqual([]);
  });
});
