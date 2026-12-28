import { describe, expect, it } from "vitest";
import { TUTORIALS, TUTORIAL_VALUES, fr, tutorialChapter } from "@o27/data";
import type { TextKey, TutorialPlace } from "@o27/data";
import {
  TUTORIALS_KEY,
  TUTORIAL_GAP_MS,
  currentStep,
  firstGestureGesture,
  knowGesture,
  nextTutorial,
  notePlaceReached,
  pendingTutorials,
  readTutorialMemory,
  rememberTutorial,
  ringTarget,
  saveTutorialMemory,
  skipStepGesture,
  startTutorial,
  stepProgress,
  touchMark,
  tutorialOf,
  tutorialText,
} from "./tutorial";
import type { TutorialMemory } from "./tutorial";
import { formatHours } from "./text";

function shelf(initial: string | null = null) {
  let value = initial;
  return {
    getItem: (key: string) => (key === TUTORIALS_KEY ? value : null),
    setItem: (key: string, next: string) => {
      if (key === TUTORIALS_KEY) value = next;
    },
    read: () => value,
  };
}

const none: TutorialMemory = { done: new Set(), skipped: new Set() };
const atPlace =
  (here: TutorialPlace) =>
  (place: TutorialPlace): boolean =>
    place === here;
const harvests = TUTORIAL_VALUES.harvests ?? 1;
const t = (key: TextKey): string => fr[key];

describe("ce que l'appareil retient des tutos", () => {
  it("relit ce qu'il a gardé, et ignore les noms inconnus", () => {
    const stored = shelf(JSON.stringify({ done: ["Harvest", "Inconnu", 3], skipped: ["Build"] }));
    const memory = readTutorialMemory(stored, 0);
    expect([...memory.done]).toEqual(["Harvest"]);
    expect([...memory.skipped]).toEqual(["Build"]);
  });

  it("la première fois, les chapitres déjà passés comptent comme faits", () => {
    const memory = readTutorialMemory(shelf(), 2);
    expect(memory.done.has("Harvest")).toBe(true);
    expect(memory.done.has("Build")).toBe(true);
    expect(memory.done.has("Mutate")).toBe(false);
    expect(readTutorialMemory(shelf("{abîmé"), 0).done.size).toBe(0);
    const refused = {
      getItem: () => {
        throw new Error("refusé");
      },
      setItem: () => undefined,
    };
    expect(readTutorialMemory(refused, 1).done.has("Harvest")).toBe(true);
  });

  it("garde et relit la même chose ; dit non quand l'appareil refuse d'écrire", () => {
    const stored = shelf();
    const memory: TutorialMemory = { done: new Set(["Build", "Harvest"]), skipped: new Set() };
    expect(saveTutorialMemory(stored, memory)).toBe(true);
    expect(stored.read()).toBe(JSON.stringify({ done: ["Build", "Harvest"], skipped: [] }));
    expect([...readTutorialMemory(stored, 5).done].sort()).toEqual(["Build", "Harvest"]);
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error("plein");
      },
    };
    expect(saveTutorialMemory(full, memory)).toBe(false);
  });

  it("une récompense due se garde même avant la première saison", () => {
    const stored = shelf();
    const memory: TutorialMemory = {
      ...none,
      done: new Set(["Report"]),
      owed: new Set(["Report"]),
    };
    expect(saveTutorialMemory(stored, memory)).toBe(true);
    expect(readTutorialMemory(stored, 5)).toEqual(memory);
  });

  it("un tuto fini ou passé est retenu ; un tuto rejoué ne change rien", () => {
    const done = rememberTutorial(none, startTutorial("Harvest", 0), "done");
    expect(done.done.has("Harvest")).toBe(true);
    const skipped = rememberTutorial(done, startTutorial("Build", 0), "skipped");
    expect(skipped.skipped.has("Build")).toBe(true);
    const finished = rememberTutorial(skipped, startTutorial("Build", 0), "done");
    expect(finished.done.has("Build")).toBe(true);
    expect(finished.skipped.has("Build")).toBe(false);
    expect(rememberTutorial(finished, startTutorial("Build", 0), "skipped").skipped.size).toBe(0);
    expect(rememberTutorial(none, startTutorial("Mutate", 0, true), "done")).toBe(none);
  });
});

describe("quel tuto commence", () => {
  it("le premier tuto d'un chapitre neuf commence tout de suite", () => {
    expect(nextTutorial({ tier: 0, memory: none, since: 0, now: 0 })?.id).toBe("Heroes");
    const memory: TutorialMemory = { done: new Set(["Harvest", "Heroes"]), skipped: new Set() };
    expect(nextTutorial({ tier: 1, memory, since: 0, now: 1 })?.id).toBe("Build");
  });

  it("l'arrivée s'enchaîne : après les coffres, la récolte commence sans attendre (ADR 0147)", () => {
    const memory: TutorialMemory = { done: new Set(["Heroes"]), skipped: new Set() };
    expect(nextTutorial({ tier: 0, memory, since: 1000, now: 1000 })?.id).toBe("Harvest");
  });

  it("les autres attendent une minute de jeu après le tuto d'avant", () => {
    const memory: TutorialMemory = {
      done: new Set(["Harvest", "Heroes", "Build", "BuildQueue", "Mutate"]),
      skipped: new Set(),
    };
    expect(nextTutorial({ tier: 2, memory, since: 1000, now: 1000 })).toBeNull();
    expect(nextTutorial({ tier: 2, memory, since: 1000, now: 1000 + TUTORIAL_GAP_MS })?.id).toBe(
      "Bricks",
    );
  });

  it("jamais un chapitre à rebours : le palier suivant ouvert, le chapitre d'avant finit d'abord", () => {
    // La mutation choisie ouvre la carte (chapitre IV) avant « Réticulum » et « Noyau » (III).
    const memory: TutorialMemory = {
      done: new Set(["Harvest", "Heroes", "Build", "BuildQueue", "Mutate"]),
      skipped: new Set(),
    };
    expect(nextTutorial({ tier: 3, memory, since: 1000, now: 1000 })).toBeNull();
    expect(nextTutorial({ tier: 3, memory, since: 1000, now: 1000 + TUTORIAL_GAP_MS })?.id).toBe(
      "Bricks",
    );
    const later: TutorialMemory = {
      done: new Set(["Harvest", "Heroes", "Build", "BuildQueue", "Mutate", "Bricks", "Nucleus"]),
      skipped: new Set(),
    };
    expect(nextTutorial({ tier: 3, memory: later, since: 1000, now: 1000 })?.id).toBe("Expedition");
  });

  it("la table des tutos est rangée par chapitre", () => {
    const chapters = TUTORIALS.map((tutorial) => tutorialChapter(tutorial));
    expect(chapters).toEqual([...chapters].sort((a, b) => a - b));
  });

  it("les briques d'abord : monter le Noyau en demande, et rien d'autre n'en fabrique", () => {
    const ids = TUTORIALS.map((tutorial) => tutorial.id);
    expect(ids.indexOf("Bricks")).toBeLessThan(ids.indexOf("Nucleus"));
  });

  it("un tuto passé ne revient pas ; rien d'un chapitre pas encore ouvert", () => {
    const memory: TutorialMemory = {
      done: new Set(["Harvest", "Heroes"]),
      skipped: new Set(["Build", "BuildQueue"]),
    };
    expect(pendingTutorials(1, memory)).toEqual([]);
    expect(nextTutorial({ tier: 1, memory, since: 0, now: TUTORIAL_GAP_MS })).toBeNull();
    expect(pendingTutorials(0, none).map((tutorial) => tutorial.id)).toEqual(["Heroes", "Harvest"]);
  });

  it("un tuto qui ne peut pas commencer laisse passer le suivant", () => {
    const memory: TutorialMemory = {
      done: new Set(["Harvest", "Heroes", "Build", "BuildQueue", "Mutate"]),
      skipped: new Set(),
    };
    const later = { tier: 2, memory, since: 0, now: TUTORIAL_GAP_MS };
    const notBricks = (tutorial: { readonly id: string }) => tutorial.id !== "Bricks";
    expect(nextTutorial({ ...later, canStart: notBricks })?.id).toBe("Nucleus");
    expect(nextTutorial({ ...later, canStart: () => false })).toBeNull();
  });

  it("connaît chaque tuto de la table", () => {
    for (const tutorial of TUTORIALS) expect(tutorialOf(tutorial.id)).toBe(tutorial);
  });
});

describe("les étapes d'un tuto", () => {
  it("compte les touchers d'un geste répété, puis le tuto est fait", () => {
    let running = startTutorial("Harvest", 100);
    const context = { isAt: atPlace("cell"), now: 150 };
    for (let tap = 1; tap < harvests; tap++) {
      running = touchMark(running, "cell", context);
      expect(stepProgress(running, context.isAt)).toEqual({ done: 1, total: 2, taps: tap });
    }
    expect(running.firstAt).toBe(harvests > 1 ? 150 : null);
    running = touchMark(running, "cell", context);
    expect(currentStep(running, context.isAt)).toBeNull();
    expect(stepProgress(running, context.isAt)).toEqual({ done: 2, total: 2, taps: null });
  });

  it("« Récolter » rejoué depuis un autre onglet mène d’abord à la cellule, jamais derrière la page", () => {
    const running = startTutorial("Harvest", 0, true);
    expect(currentStep(running, atPlace("quests"))).toEqual({ index: 0, step: { at: "cell" } });
  });

  it("une étape « être à un endroit » reste en cours tant qu'on n'y est pas", () => {
    const running = startTutorial("Build", 0);
    expect(currentStep(running, atPlace("map"))).toEqual({ index: 0, step: { at: "cell" } });
    expect(currentStep(running, atPlace("cell"))).toEqual({
      index: 1,
      step: { touch: "slotFree" },
    });
  });

  it("un toucher hors de l'étape en cours ne fait rien", () => {
    const running = startTutorial("Build", 0);
    expect(touchMark(running, "sheetAction", { isAt: atPlace("cell"), now: 5 })).toBe(running);
    expect(touchMark(running, "slotFree", { isAt: atPlace("map"), now: 5 })).toBe(running);
    const next = touchMark(running, "slotFree", { isAt: atPlace("cell"), now: 5 });
    expect(next.touched).toBe(1);
    expect(stepProgress(next, atPlace("cell"))).toEqual({ done: 2, total: 3, taps: null });
  });

  it("arriver à l'endroit compte comme premier geste, une seule fois", () => {
    const running = notePlaceReached(startTutorial("Build", 0), 40);
    expect(running.firstAt).toBe(40);
    expect(notePlaceReached(running, 90)).toBe(running);
  });

  it("l'anneau vise le repère, sinon le chemin qui y mène, sinon rien", () => {
    const step = { touch: "sheetAction", via: ["slotFree"] } as const;
    expect(ringTarget({ at: "map" }, () => true)).toEqual({ kind: "place", place: "map" });
    expect(ringTarget(step, () => true)).toEqual({ kind: "mark", mark: "sheetAction" });
    expect(ringTarget(step, (mark) => mark === "slotFree")).toEqual({
      kind: "mark",
      mark: "slotFree",
    });
    expect(ringTarget(step, () => false)).toBeNull();
  });

  it("« Évoluer » et « Recherche militaire » mènent d'abord à bâtir l'organite qui manque (ADR 0104)", () => {
    for (const [id, act, node] of [
      ["Evolve", "express", "evolution"],
      ["Drill", "drillBuy", "drill"],
    ] as const) {
      const step = tutorialOf(id).steps.find((one) => "touch" in one);
      if (step === undefined) throw new Error(id);
      // L'organite bâti : le bouton qui agit.
      expect(ringTarget(step, (mark) => mark === act || mark === node)).toEqual({
        kind: "mark",
        mark: act,
      });
      // Il manque : le lien du refus, qui ouvre la fiche de l'organite…
      expect(ringTarget(step, (mark) => mark === "missingOrganelle" || mark === node)).toEqual({
        kind: "mark",
        mark: "missingOrganelle",
      });
      // … puis, sa fiche ouverte, le bouton qui le bâtit.
      expect(ringTarget(step, (mark) => mark === "openSheetAction")).toEqual({
        kind: "mark",
        mark: "openSheetAction",
      });
      // Sinon, l'arbre : la case qui ouvre le détail.
      expect(ringTarget(step, (mark) => mark === node)).toEqual({ kind: "mark", mark: node });
    }
  });
});

describe("les mesures et les textes", () => {
  it("range le temps jusqu'au premier geste et le temps sur « À savoir »", () => {
    expect([0, 5_000, 15_000, 60_000].map(firstGestureGesture)).toEqual([
      "tutoFirstFast",
      "tutoFirstSoon",
      "tutoFirstSlow",
      "tutoFirstLate",
    ]);
    expect([2_999, 3_000, 10_000, 10_001].map(knowGesture)).toEqual([
      "knowQuick",
      "knowCalm",
      "knowCalm",
      "knowLong",
    ]);
    expect([0, 1, 2, 3, 7].map(skipStepGesture)).toEqual([
      "tutoNoStepOne",
      "tutoNoStepTwo",
      "tutoNoStepThree",
      "tutoNoStepMore",
      "tutoNoStepMore",
    ]);
  });

  it("remplit les trous : organite, ressource, chiffre ; laisse un trou inconnu", () => {
    expect(tutorialText("{o:nucleus} {r:sugar} {harvests}", t)).toBe(
      `${fr["organelle.nucleus.name"]} ${fr["resource.sugar"]} ${String(harvests)}`,
    );
    expect(tutorialText("{o:rien} {r:rien} {rien}", t)).toBe("{o:rien} {r:rien} {rien}");
  });

  it("écrit une durée en heures et minutes : « 7 h 45 », « 8 h 30 », jamais « 7.75 »", () => {
    expect(formatHours(7.75, "h")).toBe("7\u00A0h\u00A045");
    expect(formatHours(8.5, "h")).toBe("8\u00A0h\u00A030");
    expect(formatHours(8, "h")).toBe("8\u00A0h");
    expect(tutorialText("{h:nightHours}", t)).toBe(
      formatHours(TUTORIAL_VALUES.nightHours ?? 0, "h"),
    );
    expect(tutorialText("{h:rien}", t)).toBe("{h:rien}");
  });
});
