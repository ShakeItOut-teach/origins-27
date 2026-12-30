import {
  DAY_MS,
  ZONE_COUNT,
  createPlayer,
  migrateBlocked,
  stampPresence,
  visiblePlaces,
  zoneAt,
  zoneOpenDay,
} from "@o27/core";
import type { MoveOffer, MoveRefusal, PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  descentRefusalKey,
  formatArrival,
  migrateRefusal,
  surfaceText,
  moveRefusalKey,
  moveTripText,
  richWatersText,
  weekRichWaters,
} from "./move";
import { translate } from "./text";

const SEASON = 1_800_000_000_000;
const STATE = createPlayer(7, SEASON, SEASON);
const { max: MAX, autoKept: KEPT } = BALANCE.energy;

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
      const key = moveRefusalKey(code, STATE);
      if (key === null) throw new Error(code);
      return translate("fr", key);
    });
    expect(new Set(texts).size).toBe(codes.length);
    expect(texts[1]).toContain("flèche");
    expect(texts[2]).toContain("attaque");
    expect(moveRefusalKey(null, STATE)).toBeNull();
  });

  it("des renforts partis ne se rappellent pas : le refus ne dit pas de le faire", () => {
    const text = translate("fr", moveRefusalKey("busy", STATE) ?? "state.missing");
    expect(text).toContain("allié");
    expect(text).not.toContain("rappelez");
  });
});

describe("des cellules filles dehors (T1-17)", () => {
  const now = SEASON + 26 * DAY_MS;
  const born = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
  const [place] = visiblePlaces(27, 4);
  if (place === undefined) throw new Error("lieu attendu");
  const trip: PlayerState["sorties"][number] = {
    ...{ type: "expedition", place: place.id, kind: place.kind, auto: true },
    ...{ loot: 1, energy: 1, restMs: 0, startedAt: now, returnsAt: now + 60_000, cancelled: false },
  };
  const out = (autoHarvest: boolean, cancelled = false, energy: number = MAX): PlayerState =>
    stampPresence(
      {
        ...born,
        ...{ tier: 9, zone: 1, autoHarvest, energy, energyAt: now, firstHour: null },
        nextRaidAt: now + 9 * DAY_MS,
        sorties: [{ ...trip, cancelled }],
      },
      now,
    );
  const told = (state: PlayerState): readonly (string | null)[] => [
    translate("fr", descentRefusalKey(state, false) ?? "state.missing"),
    migrateRefusal(state, "fr"),
    translate("fr", moveRefusalKey("busy", state) ?? "state.missing"),
  ];
  const three = (key: "state.busyAuto" | "state.migrateBusy"): readonly string[] =>
    [0, 1, 2].map(() => translate("fr", key));

  it("récolte automatique allumée : le refus ne dit pas d'attendre le retour", () => {
    expect(told(out(true))).toEqual(three("state.busyAuto"));
    expect(translate("fr", "state.busyAuto")).toContain("La récolte automatique");
    expect(translate("fr", "state.busyAuto")).not.toContain("attendez");
  });

  it("à la réserve gardée, la récolte ne repart pas : le refus dit d'attendre le retour", () => {
    expect(told(out(true, false, KEPT + 2))).toEqual(three("state.busyAuto"));
    expect(told(out(true, false, KEPT))).toEqual(three("state.migrateBusy"));
  });

  it("éteinte, ou la récolte déjà rappelée : on attend le retour", () => {
    expect(told(out(false))).toEqual(three("state.migrateBusy"));
    expect(told(out(true, true))).toEqual(three("state.migrateBusy"));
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
    expect(moveTripText(offer(1), noon, "en")).toMatch(/^1 spot · .+ · arrives at /);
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
