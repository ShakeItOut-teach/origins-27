import { describe, expect, it } from "vitest";
import { en, fr } from "./index";
import { BALANCE } from "./balance";
import { HEROES } from "./heroes";
import { ORGANELLES } from "./organelles";
import { BIRTH_ORGANELLES, UNLOCKS } from "./unlocks";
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

  it("une note dit les mots du jeu, jamais leurs doublons (G-34)", () => {
    for (const note of UPDATES) {
      for (const text of [fr[`update.${note.id}`], en[`update.${note.id}`]]) {
        expect(text, note.id).not.toMatch(
          /troupe|soldat|armée|sorties|expédition|joueur|bâtiment|troop|soldier|army|player|building/i,
        );
      }
    }
  });

  it("la grande mise à jour : une note par idée, chacune au palier de ce dont elle parle (F-03)", () => {
    const notes = UPDATES.filter((note) => note.date === "2026-12-24");
    expect(Object.fromEntries(notes.map((note) => [note.id, note.shows]))).toEqual({
      oceanAbove: "worldMap",
      threeMarches: "map",
      quickParty: "hunt",
      humanGuard: "worldMap",
      birthTray: "troops",
      heroFights: "heroGrowth",
      heroHumans: "worldMap",
      heroGiant: "zoneEvents",
      heroStars: "heroGrowth",
      heroMeal: "heroGrowth",
      heroHome: "upgradeButton",
      wildPredators: "predators",
      chestParty: "heroes",
      battleReport: "hunt",
      earlyQueue: "buildQueue",
      genesPage: "mutationChoice",
      sparedCells: "genome",
      lossCuts: "genome",
      evolutionPrice: "evolutions",
      clearTabs: "ranking",
    });
  });

  it("les nombres écrits en lettres dans une note sont ceux du jeu (B-24)", () => {
    expect(fr["update.threeMarches"]).toMatch(/^Trois marches/);
    expect(BALANCE.sorties.places).toBe(3);
    expect(fr["update.heroHumans"]).toContain("dix fois");
    expect(HEROES.experience.timesHuman).toBe(10);
    expect(fr["update.heroGiant"]).toContain("deux fois");
    expect(HEROES.experience.timesLeviathan).toBe(2 * HEROES.experience.timesPve);
    expect(fr["update.heroMeal"]).toContain("un tiers");
    expect(HEROES.devourLevelDivisor).toBe(3);
  });

  it("ce qu'une note tient à l'écart avant son palier : l'ambre, les espèces humaines, le Léviathan", () => {
    const tierOf = (element: string) =>
      UNLOCKS.find((unlock) => (unlock.ui as readonly string[]).includes(element))?.tier ?? -1;
    const first = (words: RegExp) =>
      Math.min(
        ...UPDATES.filter((note) => words.test(fr[`update.${note.id}`])).map((note) =>
          tierOf(note.shows),
        ),
      );
    expect(first(/ambre/)).toBe(HEROES.growTier);
    expect(first(/espèce humaine/)).toBe(BALANCE.rivals.versus.tier);
    expect(first(/Léviathan/)).toBe(tierOf("zoneEvents"));
    expect(first(/apprivois|compagnon/)).toBe(tierOf("predators"));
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

  it("les trois organites qui s'ouvrent après la naissance ont chacun leur note, à leur palier (ADR 0104)", () => {
    const named = UPDATES.filter((note) => note.id.endsWith("Arrives")).map((note) => [
      note.organelle,
      note.shows,
    ]);
    expect(named).toEqual([
      ["plasmid", "hunt"],
      ["reticulum", "militaryResearch"],
      ["junctions", "alliances"],
    ]);
  });

  it("aucune note n'annonce comme nouveau un organite né avec la cellule (ADR 0170)", () => {
    const announced = UPDATES.filter((note) => note.id.endsWith("Arrives"));
    expect(announced).not.toEqual([]);
    for (const { id, organelle } of announced)
      expect(organelle !== undefined && BIRTH_ORGANELLES.includes(organelle), id).toBe(false);
  });

  it("le lot 3 : la rotation du Noyau dès qu'on le monte, les rangs au palier des rangs", () => {
    const shown = Object.fromEntries(UPDATES.map((note) => [note.id, note.shows]));
    expect(shown.nucleusRotation).toBe("upgradeButton");
    expect(shown.rankResearch).toBe("rank2Troops");
  });
});
