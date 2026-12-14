import { DAY_MS, ZONE_COUNT, createPlayer, migrateBlocked, zoneAt, zoneOpenDay } from "@o27/core";
import type { MoveOffer, MoveRefusal } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  formatArrival,
  leaning,
  migrateRefusal,
  surfaceText,
  moveRefusalKey,
  moveTripText,
  richWatersText,
  touchedAt,
  weekRichWaters,
} from "./move";
import { translate } from "./text";
import { cellAtPoint, project, visibleSpot } from "./worldView";

const SEASON = 1_800_000_000_000;

describe("les refus d'un déplacement", () => {
  it("chaque refus du moteur a son texte, qui dit quoi faire", () => {
    const codes: MoveRefusal[] = [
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

describe("la ligne du trajet", () => {
  const noon = Date.UTC(2026, 11, 4, 12, 0);
  const offer = (distance: number): MoveOffer => ({
    distance,
    cost: { sugar: 0, bricks: 0 },
    durationMs: 3_600_000,
    arrivesAt: noon + 3_600_000,
  });

  it("dit la distance, la durée et l'heure d'arrivée en un seul texte, au singulier pour une case", () => {
    // L'heure est celle de l'appareil : le test la demande à la même fonction.
    const at = formatArrival(noon + 3_600_000, noon, "fr");
    expect(moveTripText(offer(12), noon, "fr")).toBe(`12 cases · 1 h 00 · arrivée à ${at}`);
    expect(moveTripText(offer(1), noon, "fr")).toMatch(/^1 case · /);
    expect(moveTripText(offer(1), noon, "en")).toMatch(/^1 cell · .+ · arrives at /);
  });
});

describe("le texte des eaux riches", () => {
  it("prend ses chiffres dans l'équilibrage", () => {
    const { loadPercent, days } = BALANCE.ocean.richWaters;
    const text = richWatersText("fr");
    expect(text).toContain(`${String(loadPercent - 100)} % en plus`);
    expect(text).toContain(`tous les ${String(days)} jours`);
    expect(richWatersText("en")).not.toContain("{");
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

describe("remonter vers la zone suivante", () => {
  const at = (day: number) =>
    createPlayer(7, SEASON, SEASON + day * DAY_MS, { worldSeed: 27, slot: 4 });

  it("la zone pas encore ouverte dit son jour d'ouverture", () => {
    const early = at(0);
    expect(migrateBlocked(early)).toBe("zoneClosed");
    expect(migrateRefusal(early, "fr")).toBe(
      `Cette zone n’est pas encore ouverte. (ouvre au jour ${String(zoneOpenDay(early.zone + 1))})`,
    );
  });

  it("pendant un trajet, on attend l'arrivée", () => {
    const late = { ...at(26) };
    const moving = { ...late, move: { x: 1, y: 1, startsAt: late.now, arrivesAt: late.now + 1 } };
    expect(migrateRefusal(moving, "fr")).toBe(translate("fr", "state.moving"));
  });

  it("sans de quoi payer, en route, ou tout en haut : le refus du moteur, dit en clair", () => {
    const late = at(26);
    const poor = { ...late, resources: { sugar: 0, bricks: 0, proteins: 0 } };
    expect(migrateRefusal(poor, "fr")).toBe(translate("fr", "state.missing"));
    const top = { ...late, zone: ZONE_COUNT - 1 };
    expect(migrateRefusal(top, "fr")).toBe(surfaceText(top, "fr"));
  });

  it("tout en haut : la sortie des eaux n'est nommée qu'une fois la course à l'APEX ouverte (règle F-03)", () => {
    const top = { ...at(26), zone: ZONE_COUNT - 1 };
    const before = { ...top, tier: 11 };
    expect(migrateRefusal(before, "fr")).toBe(translate("fr", "state.surfaceSoon"));
    expect(surfaceText(before, "en")).toBe(translate("en", "state.surfaceSoon"));
    expect(surfaceText(before, "fr")).not.toMatch(/APEX|sortant des eaux/);
    const after = { ...top, tier: 12 };
    expect(migrateRefusal(after, "fr")).toBe(translate("fr", "state.surface"));
    expect(surfaceText(after, "fr")).toContain("APEX");
  });
});

describe("une étiquette près d'un bord", () => {
  it("penche vers l'intérieur de la carte", () => {
    expect(leaning(0.9)).toBe("west");
    expect(leaning(0.1)).toBe("east");
    expect(leaning(0.5)).toBeNull();
    expect(leaning(0.7)).toBeNull();
    expect(leaning(0.3)).toBeNull();
  });
});

describe("l'endroit touché", () => {
  const box = { left: 100, top: 50, width: 200, height: 100 };

  it("se mesure de 0 à 1 dans le cadre", () => {
    expect(touchedAt(box, { clientX: 150, clientY: 75, detail: 1 })).toEqual({ x: 0.25, y: 0.25 });
  });

  it("au clavier, ou sans taille, c'est le centre", () => {
    expect(touchedAt(box, { clientX: 150, clientY: 75, detail: 0 })).toEqual({ x: 0.5, y: 0.5 });
    expect(touchedAt({ ...box, width: 0 }, { clientX: 150, clientY: 75, detail: 1 })).toEqual({
      x: 0.5,
      y: 0.5,
    });
  });
});

describe("une marque sur la carte", () => {
  it("se montre loin des bords, et pas au ras", () => {
    const camera = { x: 0, y: 0, span: 30 };
    expect(visibleSpot(camera, 0, 0)).toEqual(project(camera, 0, 0, 1));
    expect(visibleSpot(camera, 15, 0)).toBeNull();
    expect(visibleSpot(camera, 0, -15)).toBeNull();
  });
});
