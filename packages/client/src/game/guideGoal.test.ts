import { DAY_MS, createPlayer, ranking } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { goalDays, placeSays } from "./guideGoal";
import { guideText } from "./guideText";
import { organismName } from "./organismName";
import { elementTier } from "./unlock";

const born = createPlayer(7, 0, 1_000, { worldSeed: 27, slot: 4 });
const open: PlayerState = { ...born, tier: elementTier("ranking"), now: 5 * DAY_MS };

describe("la fin du guide dit comment on gagne (ADR 0289)", () => {
  it("les jours qui restent, pas la longueur de la saison", () => {
    expect(goalDays(born)).toBe(SEASON_DAYS);
    expect(goalDays({ ...born, now: born.seasonStart + 10 * DAY_MS })).toBe(SEASON_DAYS - 10);
    expect(goalDays({ ...born, now: born.seasonStart + 99 * DAY_MS })).toBe(1);
  });

  it("le classement fermé, rien de lui ne se dit (règle n° 1, B-18)", () => {
    expect(placeSays({ ...open, tier: open.tier - 1 }, "fr")).toBeNull();
  });

  it("ouvert : la place du classement de puissance, et celle juste devant, avec son nom", () => {
    const { rows, mine } = ranking(open, "power");
    const next = rows[mine.rank - 2];
    if (next === undefined) throw new Error("un organisme devant attendu");
    for (const lang of ["fr", "en"] as const) {
      const said = placeSays(open, lang);
      if (said === null) throw new Error("une place attendue");
      const text = guideText(lang, said.say, said.fill);
      expect(text).toContain(String(mine.rank));
      expect(text).toContain(String(rows.length));
      expect(text).toContain(organismName(lang, next.name));
      expect(text).not.toMatch(/[{}]/);
    }
  });

  it("premier, il n'a plus de place à prendre", () => {
    const { rows, mine } = ranking(open, "power");
    expect(placeSays(open, "fr", { rows, mine: { ...mine, rank: 1 } })?.say).toBe(
      "guide.placeFirst",
    );
  });
});
