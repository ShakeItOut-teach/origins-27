import { describe, expect, it } from "vitest";
import {
  BALANCE,
  GESTURES,
  MAX_RELEASED_TIER,
  ORGANELLE_IDS,
  RESOURCE_IDS,
  TUTORIALS,
  TUTORIAL_IDS,
  TUTORIAL_VALUES,
  UNLOCKS,
  chapterDay,
  en,
  fr,
  tutorialChapter,
} from "./index";

const french: Readonly<Record<string, string>> = fr;
const english: Readonly<Record<string, string>> = en;
const texts = [french, english];
const words = (text: string): number => text.split(/\s+/).filter(Boolean).length;

describe("les tutos", () => {
  it("tout ce qui s'ouvre à l'écran a son tuto, un seul", () => {
    const shown = UNLOCKS.filter((unlock) => unlock.tier <= MAX_RELEASED_TIER).flatMap(
      (unlock) => unlock.ui,
    );
    const taught = TUTORIALS.flatMap((tutorial) => tutorial.ui);
    for (const element of shown) {
      expect(
        taught.filter((entry) => entry === element),
        `tuto pour ${element}`,
      ).toHaveLength(1);
    }
  });

  it("la file des chantiers s'apprend juste après le Noyau, au même palier", () => {
    const queue = TUTORIALS.find((tutorial) => tutorial.id === "BuildQueue");
    const build = TUTORIALS.find((tutorial) => tutorial.id === "Nucleus");
    if (queue === undefined || build === undefined) throw new Error("tuto absent");
    expect(tutorialChapter(queue)).toBe(tutorialChapter(build));
    expect(TUTORIAL_IDS.indexOf("BuildQueue")).toBe(TUTORIAL_IDS.indexOf("Nucleus") + 1);
    expect(queue.steps).toContainEqual({
      touch: "sheetAction",
      times: 2,
      via: ["slotFree", "slotNucleus"],
    });
  });

  it("chaque tuto est dans la liste, une fois, et dans son ordre", () => {
    expect(TUTORIALS.map((tutorial) => tutorial.id)).toEqual([...TUTORIAL_IDS]);
  });

  it("chaque tuto a un chapitre : le palier de ce qu'il apprend, ou le sien s'il n'apprend rien", () => {
    for (const tutorial of TUTORIALS) {
      if (tutorial.ui.length === 0) expect(tutorial.chapter, tutorial.id).toBeDefined();
      const chapter = tutorialChapter(tutorial);
      expect(chapter, tutorial.id).toBeGreaterThanOrEqual(0);
      expect(chapter, tutorial.id).toBeLessThanOrEqual(MAX_RELEASED_TIER);
    }
    expect(TUTORIALS.map(tutorialChapter)[0]).toBe(0);
  });

  it("les tutos viennent dans l'ordre des chapitres", () => {
    const chapters = TUTORIALS.map(tutorialChapter);
    expect(chapters).toEqual([...chapters].sort((a, b) => a - b));
  });

  it("le premier tuto d'un chapitre : construire, le Noyau, les troupes, la carte, les héros (ADR 0279)", () => {
    const first = (chapter: number): string | undefined =>
      TUTORIALS.find((tutorial) => tutorialChapter(tutorial) === chapter)?.id;
    expect([0, 1, 2, 3, 4].map(first)).toEqual([
      "Build",
      "Nucleus",
      "Divide",
      "Expedition",
      "Heroes",
    ]);
  });

  it("un chapitre à date fixe dit son jour ; un chapitre qui s'ouvre en jouant n'en a pas", () => {
    expect(chapterDay(1)).toBeNull();
    expect(chapterDay(6)).toBe(3);
    // La terre ferme n'a plus de date à elle (2A) : son chapitre vient avec le palier 11.
    expect(chapterDay(12)).toBe(chapterDay(11));
    expect(chapterDay(11)).toBe(17);
  });

  it("chaque tuto a son nom, son objectif et « À savoir », courts, en français et en anglais", () => {
    for (const id of TUTORIAL_IDS) {
      for (const lang of texts) {
        const title = lang[`tuto.${id}.title`] ?? "";
        const goal = lang[`tuto.${id}.goal`] ?? "";
        const know = lang[`tuto.${id}.know`] ?? "";
        expect(title, `${id} : nom`).not.toBe("");
        expect(words(goal), `${id} : objectif`).toBeGreaterThan(0);
        expect(words(goal), `${id} : objectif en une ligne`).toBeLessThanOrEqual(8);
        expect(words(know), `${id} : à savoir`).toBeGreaterThan(0);
        expect(words(know), `${id} : à savoir court`).toBeLessThanOrEqual(25);
      }
    }
  });

  it("« Ouvrir un coffre » dit où attendent les coffres de héros, et un coffre oublié à minuit", () => {
    for (const lang of texts) {
      const know = lang["tuto.Chest.know"] ?? "";
      expect(know).toContain("{o:symbiosome}");
      expect(know).toContain("{o:vacuole}");
    }
  });

  it("la récolte automatique dit sa limite d'énergie dans le tuto, et sa première heure dans l'aide", () => {
    for (const lang of texts) expect(lang["tuto.AutoHarvest.know"]).toContain("{energyAuto}");
    expect(french["faq.Auto.a"]).toContain("Passé votre première heure");
    expect(english["faq.Auto.a"]).toContain("After your first hour");
  });

  it("« Espionner » accorde sa phrase au nom de l'organite", () => {
    const know = french["tuto.Spy.know"]?.replace("{o:receptor}", fr["organelle.receptor.name"]);
    expect(know).toBe("Plus vos Récepteurs sont hauts, plus le rapport est précis.");
  });

  it("chaque chapitre a son nom", () => {
    for (let chapter = 0; chapter <= MAX_RELEASED_TIER; chapter++) {
      for (const lang of texts) expect(lang[`chapter.${String(chapter)}.name`]).toBeTruthy();
    }
  });

  it("les trous des textes existent : organites, ressources, chiffres de l'équilibrage", () => {
    for (const id of TUTORIAL_IDS) {
      for (const lang of texts) {
        const text = `${lang[`tuto.${id}.goal`] ?? ""} ${lang[`tuto.${id}.know`] ?? ""}`;
        for (const [, kind, name] of text.matchAll(/\{(?:(o|r|h):)?(\w+)\}/g)) {
          if (kind === "o") expect(ORGANELLE_IDS, `${id} : ${String(name)}`).toContain(name);
          else if (kind === "r") expect(RESOURCE_IDS, `${id} : ${String(name)}`).toContain(name);
          else expect(TUTORIAL_VALUES[name ?? ""], `${id} : ${String(name)}`).toBeTypeOf("number");
        }
      }
    }
  });

  it("le français et l'anglais ont les mêmes trous (règle B-24)", () => {
    const holes = (text: string | undefined): string[] =>
      [...(text ?? "").matchAll(/\{[^}]*\}/g)].map(([hole]) => hole).sort();
    for (const id of TUTORIAL_IDS) {
      for (const part of ["goal", "know"]) {
        const key = `tuto.${id}.${part}`;
        expect(holes(english[key]), key).toEqual(holes(french[key]));
      }
    }
  });

  it("la course à l'APEX demande tous les organites au niveau de l'APEX, plus le Noyau seul (BP-04)", () => {
    expect(TUTORIAL_VALUES.apexLevel).toBe(BALANCE.apex.allBuildingsLevel);
    for (const lang of texts) {
      expect(lang["tuto.Apex.know"]).toContain("{apexLevel}");
      expect(lang["tuto.Apex.know"]).not.toContain("{o:nucleus}");
    }
  });

  it("les minutes d'énergie tombent juste : un arrondi rendrait le texte faux", () => {
    expect(BALANCE.energy.regenSeconds % 60).toBe(0);
    expect(TUTORIAL_VALUES).toMatchObject({
      energyMinutes: 20,
      energyMax: 10,
      energyKept: 6,
      energyAuto: 4,
    });
  });

  it("aucun chiffre écrit en dur dans un objectif ou « À savoir » : il passe par un trou", () => {
    for (const id of TUTORIAL_IDS) {
      for (const lang of texts) {
        const text = `${lang[`tuto.${id}.goal`] ?? ""} ${lang[`tuto.${id}.know`] ?? ""}`;
        const bare = text
          .replace(/\{[^}]*\}/g, "")
          .replace(
            /de niveau \d|niveau \d des cellules|level \d daughter|daughter cell level \d|1 toutes|1 every/g,
            "",
          );
        expect(bare, id).not.toMatch(/\d/);
        // Écrit en lettres, un réglage deviendrait faux au premier rééquilibrage (règle B-24).
        expect(bare, id).not.toMatch(
          /\b(deux|trois|quatre|cinq|dix|double|triple|moitié|two|three|four|five|ten|twice|half)\b/i,
        );
      }
    }
  });

  it("chaque tuto a ses gestes comptés, et leurs noms tiennent dans la base", () => {
    for (const id of TUTORIAL_IDS) {
      for (const kind of ["Go", "Ok", "No"]) expect(GESTURES).toContain(`tuto${kind}${id}`);
    }
    for (const gesture of GESTURES) expect(gesture).toMatch(/^[a-zA-Z]{1,24}$/);
    expect(new Set(GESTURES).size).toBe(GESTURES.length);
  });
});
