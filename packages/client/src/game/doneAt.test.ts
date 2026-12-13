import { describe, expect, it } from "vitest";
import { doneAtText, leftHoles } from "./doneAt";

const ZONE = "Europe/Paris";
// Le lundi 7 décembre 2026, 10 h 00 à Paris (9 h 00 en temps universel).
const NOW = Date.UTC(2026, 11, 7, 9, 0);
const HOUR = 3_600_000;

describe("l'heure de fin (QV-01)", () => {
  it("le même jour : l'heure seule", () => {
    expect(doneAtText(NOW + 4.5 * HOUR, NOW, "fr", ZONE)).toBe("14:30");
    expect(doneAtText(NOW + 4.5 * HOUR, NOW, "en", ZONE)).toBe("14:30");
  });

  it("le lendemain : « demain », même juste après minuit", () => {
    expect(doneAtText(NOW + 14.5 * HOUR, NOW, "fr", ZONE)).toBe("demain 00:30");
    expect(doneAtText(NOW + 21.5 * HOUR, NOW, "en", ZONE)).toBe("tomorrow 07:30");
  });

  it("plus tard : le jour de la semaine", () => {
    expect(doneAtText(NOW + 72 * HOUR, NOW, "fr", ZONE)).toBe("jeu. 10:00");
    expect(doneAtText(NOW + 72 * HOUR, NOW, "en", ZONE)).toBe("Thu 10:00");
  });

  it("une fin déjà passée reste à son heure", () => {
    expect(doneAtText(NOW - HOUR, NOW, "fr", ZONE)).toBe("09:00");
  });

  it("les trous d'une phrase : le temps qui reste et l'heure de fin", () => {
    const holes = leftHoles(NOW + 2 * HOUR, NOW, "fr", ZONE);
    expect(holes.at).toBe("12:00");
    expect(holes.d).toBe("120 min");
  });
});
