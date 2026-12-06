import { describe, expect, it } from "vitest";
import type { CalendarEntry } from "@o27/core";
import { translate } from "../game/text";
import { openingName } from "./CalendarSheet";

/** Le nom de chaque ouverture du calendrier : un chapitre, une zone, ou la fin. */
const entry = (kind: CalendarEntry["kind"], index: number): CalendarEntry => ({
  kind,
  index,
  day: 3,
  at: 0,
  open: false,
});

describe("le calendrier de la saison", () => {
  it("un palier qui s'ouvre porte le nom de son chapitre", () => {
    expect(openingName("fr", entry("tier", 6))).toBe(translate("fr", "chapter.6.name"));
    expect(openingName("en", entry("tier", 7))).toBe(translate("en", "chapter.7.name"));
  });

  it("une zone porte son nom, et la fin de saison le sien", () => {
    expect(openingName("fr", entry("zone", 1))).toBe(translate("fr", "zone.1.name"));
    expect(openingName("fr", entry("end", 0))).toBe(translate("fr", "calendar.end"));
  });
});
