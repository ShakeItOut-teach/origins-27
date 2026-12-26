import { afterEach, describe, expect, it, vi } from "vitest";
import { centrosomeText } from "./centrosomeText";
import { doneAtText, leftHoles } from "./doneAt";
import { fillText } from "./text";

const ZONE = "Europe/Paris";
// Le lundi 7 décembre 2026, 10 h 00 à Paris (9 h 00 en temps universel).
const NOW = Date.UTC(2026, 11, 7, 9, 0);
const HOUR = 3_600_000;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("l'heure de fin (QV-01)", () => {
  it("le même jour : l'heure seule", () => {
    expect(doneAtText(NOW + 4.5 * HOUR, NOW, "fr", ZONE)).toBe("14:30");
    expect(doneAtText(NOW + 4.5 * HOUR, NOW, "en", ZONE)).toBe("14:30");
  });

  it("le lendemain : « demain », même juste après minuit", () => {
    expect(doneAtText(NOW + 14.5 * HOUR, NOW, "fr", ZONE)).toBe("demain\u00A000:30");
    expect(doneAtText(NOW + 21.5 * HOUR, NOW, "en", ZONE)).toBe("tomorrow\u00A007:30");
  });

  it("plus tard : le jour de la semaine", () => {
    expect(doneAtText(NOW + 72 * HOUR, NOW, "fr", ZONE)).toBe("jeu.\u00A010:00");
    expect(doneAtText(NOW + 72 * HOUR, NOW, "en", ZONE)).toBe("Thu\u00A010:00");
  });

  it("une fin déjà passée reste à son heure", () => {
    expect(doneAtText(NOW - HOUR, NOW, "fr", ZONE)).toBe("09:00");
  });

  it("l'heure de fin ne se coupe pas : le jour et l'heure restent ensemble", () => {
    for (const lang of ["fr", "en"] as const)
      for (const hours of [2, 20, 72]) {
        const { at } = leftHoles(NOW + hours * HOUR, NOW, lang, ZONE);
        const line = fillText(centrosomeText(lang, "centro.born.left"), { d: "2 h", at });
        expect(line.split("· ")[1], line).not.toMatch(/[ \t]/);
        expect(line).toMatch(/ · /);
      }
  });

  it("l'heure de fin ne refait pas ses formateurs à chaque appel (F-16)", () => {
    const at = [1, 20, 72].map((hours) => NOW + hours * HOUR);
    const said = at.map((end) => doneAtText(end, NOW, "fr", ZONE));
    const made = [vi.spyOn(Intl, "DateTimeFormat"), vi.spyOn(Intl, "RelativeTimeFormat")];
    expect(at.map((end) => doneAtText(end + 250, NOW + 250, "fr", ZONE))).toEqual(said);
    for (const spy of made) expect(spy).not.toHaveBeenCalled();
    doneAtText(NOW + 72 * HOUR, NOW, "fr", "Asia/Tokyo");
    expect(made[0]).toHaveBeenCalled();
  });

  it("les trous d'une phrase : le temps qui reste et l'heure de fin", () => {
    const holes = leftHoles(NOW + 2 * HOUR, NOW, "fr", ZONE);
    expect(holes.at).toBe("12:00");
    expect(holes.d).toBe("2 h");
  });
});
