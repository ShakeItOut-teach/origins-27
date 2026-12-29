import { describe, expect, it } from "vitest";
import {
  APEX_LINEAGES,
  FIGURE_IDS,
  GESTURES,
  HERO_IDS,
  OUTLINE_IDS,
  PIGMENT_IDS,
  PLAIN_PORTRAIT,
  PORTRAIT,
  PortraitRulesSchema,
  PortraitSchema,
  BOOST_GESTURES,
  AUTO_BACK_GESTURES,
  FIRST_HOUR_GESTURES,
  FIRST_RAID_GESTURES,
  OTHER_QUEST_GESTURE,
  QUEST_GESTURES,
  DONATION_GESTURES,
  SORTIE_GESTURES,
  WATER_IDS,
  portraitGestures,
} from "./index";

const EVERY_CHOICE = [
  ...FIGURE_IDS.map((figure) => ({ ...PLAIN_PORTRAIT, figure })),
  ...WATER_IDS.map((water) => ({ ...PLAIN_PORTRAIT, water })),
  ...OUTLINE_IDS.map((outline) => ({ ...PLAIN_PORTRAIT, outline })),
];

describe("la photo de profil : trois listes fermées (ADR 0187)", () => {
  it("la figure : sa cellule, un héros ou un APEX, sans doublon", () => {
    expect(FIGURE_IDS).toEqual(["cell", ...HERO_IDS, ...APEX_LINEAGES]);
    expect(new Set(FIGURE_IDS).size).toBe(FIGURE_IDS.length);
  });

  it("l'eau : la nuit et les six pigments", () => {
    expect(WATER_IDS).toEqual(["night", ...PIGMENT_IDS]);
  });

  it("le contour : membrane, cils, cuirasse, fougères", () => {
    expect(OUTLINE_IDS).toEqual(["membrane", "cilia", "cuirass", "ferns"]);
  });

  it("sans choix, on voit sa cellule, dans la nuit, avec sa membrane", () => {
    expect(PLAIN_PORTRAIT).toEqual({ figure: "cell", water: "night", outline: "membrane" });
  });

  it("un portrait a ses trois mots, connus, et rien d'autre", () => {
    for (const portrait of EVERY_CHOICE) {
      expect(PortraitSchema.safeParse(portrait).success).toBe(true);
    }
    for (const broken of [
      { ...PLAIN_PORTRAIT, figure: "licorne" },
      { ...PLAIN_PORTRAIT, water: "or" },
      { ...PLAIN_PORTRAIT, outline: 3 },
      { ...PLAIN_PORTRAIT, photo: "https://exemple.fr/moi.png" },
      { figure: "cell", water: "night" },
    ]) {
      expect(PortraitSchema.safeParse(broken).success).toBe(false);
    }
  });

  it("la cuirasse se gagne en repoussant dix attaques", () => {
    expect(PORTRAIT).toEqual({ cuirassRepelled: 10 });
    expect(PortraitRulesSchema.safeParse({ cuirassRepelled: 0 }).success).toBe(false);
    expect(PortraitRulesSchema.safeParse({ cuirassRepelled: 10, more: 1 }).success).toBe(false);
  });

  it("chaque choix se compte sous un nom que la base accepte, jamais deux fois le même", () => {
    expect(portraitGestures(PLAIN_PORTRAIT)).toEqual([
      "figureCell",
      "waterNight",
      "outlineMembrane",
    ]);
    const names = new Set(EVERY_CHOICE.flatMap(portraitGestures));
    expect(names.size).toBe(FIGURE_IDS.length + WATER_IDS.length + OUTLINE_IDS.length);
    const known: ReadonlySet<string> = new Set([
      ...GESTURES,
      ...SORTIE_GESTURES,
      ...DONATION_GESTURES,
      ...BOOST_GESTURES,
      ...FIRST_RAID_GESTURES,
      ...Object.values(QUEST_GESTURES),
      OTHER_QUEST_GESTURE,
      ...FIRST_HOUR_GESTURES,
      ...AUTO_BACK_GESTURES,
    ]);
    for (const name of names) {
      expect(name).toMatch(/^[a-zA-Z]{1,24}$/);
      expect(known.has(name)).toBe(false);
    }
  });
});
