import { MAX_RELEASED_TIER, UPDATES } from "@o27/data";
import { afterEach, describe, expect, it } from "vitest";
import { countGesturesOn, pendingGestures } from "./gestures";
import { isVisible } from "./unlock";
import { openUpdates, updateDayLabel, updateDays } from "./updates";

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

afterEach(() => {
  countGesturesOn(null);
});

describe("la page « Nouveautés »", () => {
  it("un jour s'écrit en toutes lettres, dans la langue du joueur", () => {
    expect(updateDayLabel("2026-12-14", "fr")).toBe("14 décembre 2026");
    expect(updateDayLabel("2026-12-14", "en")).toBe("14 December 2026");
  });

  it("tout débloqué : un groupe par jour, le plus récent d'abord, et aucune note perdue", () => {
    const days = updateDays("fr", MAX_RELEASED_TIER);
    expect(new Set(days.map((day) => day.date)).size).toBe(days.length);
    expect(days.flatMap((day) => day.ids)).toEqual(UPDATES.map((note) => note.id));
  });

  it("à chaque palier, seulement les notes de ce qui est débloqué (règle F-03)", () => {
    for (let tier = 0; tier <= MAX_RELEASED_TIER; tier += 1) {
      const shown = updateDays("fr", tier).flatMap((day) => day.ids);
      const expected = UPDATES.filter((note) => isVisible(note.shows, tier)).map((note) => note.id);
      expect(shown).toEqual(expected);
    }
    expect(updateDays("fr", 0).flatMap((day) => day.ids)).not.toContain("birthQueue");
    expect(updateDays("fr", 0).flatMap((day) => day.ids)).toContain("stillMotion");
  });
  it("l'entrée du menu ouvre la page et compte son ouverture (règle C-17)", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const opened: string[] = [];
    openUpdates((panel) => opened.push(panel));
    expect(opened).toEqual(["updates"]);
    expect(pendingGestures(shelf)).toEqual({ updatesOpen: 1 });
  });
});
