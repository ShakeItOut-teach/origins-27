import { UPDATES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { updateDayLabel, updateDays } from "./updates";

describe("la page « Nouveautés »", () => {
  it("un jour s'écrit en toutes lettres, dans la langue du joueur", () => {
    expect(updateDayLabel("2026-12-14", "fr")).toBe("14 décembre 2026");
    expect(updateDayLabel("2026-12-14", "en")).toBe("14 December 2026");
  });

  it("un groupe par jour, le plus récent d'abord, et aucune note perdue", () => {
    const days = updateDays("fr");
    expect(new Set(days.map((day) => day.date)).size).toBe(days.length);
    expect(days.flatMap((day) => day.ids)).toEqual(UPDATES.map((note) => note.id));
    expect(days[0]?.date).toBe(UPDATES[0].date);
  });
});
