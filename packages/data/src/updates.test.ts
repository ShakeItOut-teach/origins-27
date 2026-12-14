import { describe, expect, it } from "vitest";
import { en, fr } from "./index";
import { UPDATES, UpdatesSchema } from "./updates";

describe("les notes de mise à jour (ADR 0100, point 8)", () => {
  it("le schéma refuse une date fausse, deux notes du même nom, et le désordre", () => {
    const note = { id: "stillMotion", date: "2026-12-14", shows: "cell" } as const;
    expect(UpdatesSchema.safeParse([note]).success).toBe(true);
    expect(UpdatesSchema.safeParse([{ ...note, date: "2026-02-30" }]).success).toBe(false);
    expect(UpdatesSchema.safeParse([{ ...note, date: "14/12/2026" }]).success).toBe(false);
    expect(UpdatesSchema.safeParse([{ ...note, shows: "nothing" }]).success).toBe(false);
    expect(UpdatesSchema.safeParse([note, note]).success).toBe(false);
    const older = { id: "vesicles", date: "2026-12-11", shows: "cell" } as const;
    expect(UpdatesSchema.safeParse([note, older]).success).toBe(true);
    expect(UpdatesSchema.safeParse([older, note]).success).toBe(false);
  });

  it("chaque note a son texte en français et en anglais", () => {
    const keys = UPDATES.map((note) => `update.${note.id}`);
    for (const key of keys) {
      expect(Object.hasOwn(fr, key) && Object.hasOwn(en, key)).toBe(true);
    }
  });

  it("aucun texte de note sans note : une note retirée emporte son texte", () => {
    const ids = new Set<string>(UPDATES.map((note) => note.id));
    const orphans = Object.keys(fr)
      .filter((key) => key.startsWith("update."))
      .filter((key) => !ids.has(key.slice("update.".length)));
    expect(orphans).toEqual([]);
  });

  it("une note ne nomme ni organite ni chiffre d'équilibrage (G-34, B-24)", () => {
    const texts = UPDATES.flatMap((note) => [fr[`update.${note.id}`], en[`update.${note.id}`]]);
    for (const text of texts)
      expect(text).not.toMatch(/\d|Centrosome|Pouponnière|Nursery|Noyau|Nucleus|réserve|store/i);
  });
});
