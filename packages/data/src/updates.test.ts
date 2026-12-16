import { describe, expect, it } from "vitest";
import { en, fr } from "./index";
import { BALANCE } from "./balance";
import { ORGANELLES } from "./organelles";
import { UNLOCKS } from "./unlocks";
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

  it("le nouvel APEX n'est annoncé qu'à qui a la course (BP-04, F-03)", () => {
    const note = UPDATES.find((entry) => entry.id === "apexAllLevels");
    expect(note?.shows).toBe("apexRace");
    // Ce que gagne un APEX (ADR 0115) : annoncé à qui a la course, comme elle.
    expect(UPDATES.find((entry) => entry.id === "apexLand")?.shows).toBe("apexRace");
    const tier = UNLOCKS.find((unlock) => (unlock.ui as readonly string[]).includes("apexRace"));
    expect(tier?.tier).toBe(BALANCE.apex.tier);
  });

  it("une note qui présente un organite le nomme par sa clé, jamais en dur (G-34)", () => {
    for (const note of UPDATES) {
      for (const text of [fr[`update.${note.id}`], en[`update.${note.id}`]]) {
        expect(text.includes("{organelle}"), note.id).toBe(note.organelle !== undefined);
      }
    }
  });

  it("une note ne présente pas un organite avant son palier (règle n° 1, F-03)", () => {
    const tierOf = (element: string) =>
      UNLOCKS.find((unlock) => (unlock.ui as readonly string[]).includes(element))?.tier ?? -1;
    for (const note of UPDATES) {
      if (note.organelle === undefined) continue;
      expect(ORGANELLES[note.organelle].tier, note.id).toBeLessThanOrEqual(tierOf(note.shows));
    }
  });

  it("les quatre organites de l'ADR 0104 ont chacun leur note, à leur palier", () => {
    const named = UPDATES.filter((note) => note.id.endsWith("Arrives")).map((note) => [
      note.organelle,
      note.shows,
    ]);
    expect(named).toEqual([
      ["plasmid", "buildQueue"],
      ["reticulum", "militaryResearch"],
      ["symbiosome", "companion"],
      ["junctions", "alliances"],
    ]);
  });

  it("le lot 3 : la rotation du Noyau dès qu'on le monte, les rangs au palier des rangs", () => {
    const shown = Object.fromEntries(UPDATES.map((note) => [note.id, note.shows]));
    expect(shown.nucleusRotation).toBe("upgradeButton");
    expect(shown.rankResearch).toBe("rank2Troops");
  });
});
