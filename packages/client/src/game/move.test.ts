import { DAY_MS, ZONE_COUNT, createPlayer, zoneAt } from "@o27/core";
import type { OrderErrorCode } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { formatArrival, moveRefusalKey, weekRichWaters } from "./move";
import { translate } from "./text";
import { cellAtPoint, project } from "./worldView";

const SEASON = 1_800_000_000_000;

describe("les refus d'un déplacement", () => {
  it("chaque refus du moteur a son texte, qui dit quoi faire", () => {
    const codes: OrderErrorCode[] = [
      "moving",
      "otherZone",
      "underAttack",
      "busy",
      "cellTaken",
      "insufficient",
    ];
    const texts = codes.map((code) => {
      const key = moveRefusalKey(code);
      if (key === null) throw new Error(code);
      return translate("fr", key);
    });
    expect(new Set(texts).size).toBe(codes.length);
    expect(texts[1]).toContain("Remonter");
    expect(texts[2]).toContain("attaque");
    expect(moveRefusalKey(null)).toBeNull();
  });
});

describe("l'heure d'arrivée", () => {
  // 12:00 UTC le jour même.
  const noon = Date.UTC(2026, 11, 4, 12, 0);

  it("le même jour : l'heure seule", () => {
    expect(formatArrival(noon + 2 * 3_600_000 + 32 * 60_000, noon, "fr", "UTC")).toBe("14:32");
    expect(formatArrival(noon + 2 * 3_600_000 + 32 * 60_000, noon, "en", "UTC")).toBe("14:32");
  });

  it("un autre jour : le jour de la semaine devant l'heure", () => {
    const night = noon + 14 * 3_600_000 + 14 * 60_000;
    expect(formatArrival(night, noon, "fr", "UTC")).toMatch(/^sam\.? 02:14$/);
    expect(formatArrival(night, noon, "en", "UTC")).toBe("Sat 02:14");
  });
});

describe("les eaux riches à dessiner", () => {
  it("chaque zone d'eau a les siennes, les mêmes pour tout le monde, et elles changent chaque semaine", () => {
    const one = createPlayer(7, SEASON, SEASON + DAY_MS, { worldSeed: 27, slot: 4 });
    const other = createPlayer(8, SEASON, SEASON + DAY_MS, { worldSeed: 27, slot: 90 });
    const waters = weekRichWaters(one);
    expect(waters).toHaveLength(ZONE_COUNT * BALANCE.ocean.richWaters.sectors);
    for (const water of waters) expect(zoneAt(water.x, water.y)).toBe(water.zone);
    expect(weekRichWaters(other)).toEqual(waters);
    const later = { ...one, now: SEASON + BALANCE.ocean.richWaters.days * DAY_MS + 1 };
    expect(weekRichWaters(later)).not.toEqual(waters);
  });
});

describe("la case sous le doigt", () => {
  it("rend la case qu'on voit à cet endroit, quelle que soit la forme de l'écran", () => {
    const camera = { x: 12, y: -40, span: 30 };
    for (const aspect of [0.5, 1, 2.1]) {
      for (const cell of [
        { x: 12, y: -40 },
        { x: 20, y: -35 },
        { x: 5, y: -52 },
      ]) {
        const point = project(camera, cell.x, cell.y, aspect);
        expect(cellAtPoint(camera, point.x, point.y, aspect)).toEqual(cell);
      }
    }
    expect(cellAtPoint(camera, 0.5, 0.5)).toEqual({ x: 12, y: -40 });
  });
});
