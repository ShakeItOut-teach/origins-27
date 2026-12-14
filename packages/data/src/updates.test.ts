import { describe, expect, it } from "vitest";
import { en, fr } from "./index";
import { UPDATES } from "./updates";

describe("les notes de mise à jour (ADR 0100, point 8)", () => {
  it("chaque note a une date réelle, de la plus récente à la plus ancienne", () => {
    for (const note of UPDATES) {
      expect(note.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(`${note.date}T00:00:00Z`).toISOString().slice(0, 10)).toBe(note.date);
    }
    const dates = UPDATES.map((note) => note.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("chaque note a son texte en français et en anglais, et deux notes n'ont pas le même nom", () => {
    expect(new Set(UPDATES.map((note) => note.id)).size).toBe(UPDATES.length);
    for (const note of UPDATES) {
      const key = `update.${note.id}` as const;
      expect(fr[key]).toBeTruthy();
      expect(en[key]).toBeTruthy();
    }
  });

  it("aucun texte de note sans note : une note retirée emporte son texte", () => {
    const ids = new Set<string>(UPDATES.map((note) => note.id));
    const orphans = Object.keys(fr)
      .filter((key) => key.startsWith("update."))
      .filter((key) => !ids.has(key.slice("update.".length)));
    expect(orphans).toEqual([]);
  });
});
