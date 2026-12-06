import { describe, expect, it } from "vitest";
import { TUTORIAL_VALUES } from "@o27/data";
import type { TutorialPlace } from "@o27/data";
import { TUTORIAL_GAP_MS, startTutorial } from "./tutorial";
import type { TutorialMemory } from "./tutorial";
import {
  advance,
  arrowOf,
  bandOf,
  chapterNumeral,
  closeKnow,
  openSession,
  placeChanged,
  skip,
  touch,
} from "./tutorialRun";
import type { Scene } from "./tutorialRun";

const none: TutorialMemory = { done: new Set(), skipped: new Set() };
const harvests = TUTORIAL_VALUES.harvests ?? 1;
const scene = (over: Partial<Scene> = {}): Scene => ({
  tier: 0,
  now: 1000,
  isAt: (place: TutorialPlace) => place === "cell",
  canStart: () => true,
  free: true,
  ...over,
});

describe("un tuto se déroule", () => {
  it("le premier commence aussitôt, et se compte", () => {
    const move = advance(openSession(none, 1000), scene());
    expect(move.session.running?.id).toBe("Harvest");
    expect(move.gestures).toEqual(["tutoGoHarvest"]);
    expect(move.save).toBe(false);
  });

  it("rien ne commence quand l'écran est occupé, ni pendant « À savoir »", () => {
    expect(advance(openSession(none, 0), scene({ free: false })).session.running).toBeNull();
    const knowing = { ...openSession(none, 0), know: { id: "Harvest" as const, shownAt: 0 } };
    expect(advance(knowing, scene()).session).toBe(knowing);
  });

  it("fini : retenu, compté, « À savoir » s'affiche", () => {
    let session = advance(openSession(none, 1000), scene()).session;
    for (let tap = 1; tap < harvests; tap++) {
      session = touch(session, "cell", scene({ now: 2000 })).session;
    }
    const move = touch(session, "cell", scene({ now: 3000 }));
    expect(move.session.running).toBeNull();
    expect(move.session.memory.done.has("Harvest")).toBe(true);
    expect(move.session.know).toEqual({ id: "Harvest", shownAt: 3000 });
    expect(move.gestures).toEqual(["tutoOkHarvest", "tutoFirstFast"]);
    expect(move.save).toBe(true);
  });

  it("un toucher hors de l'étape ne change rien", () => {
    const session = advance(openSession(none, 0), scene()).session;
    expect(touch(session, "place", scene()).session).toBe(session);
    const idle = openSession(none, 0);
    expect(touch(idle, "cell", scene()).session).toBe(idle);
  });

  it("un tuto rejoué ne change pas la mémoire", () => {
    const session = { ...openSession(none, 0), running: startTutorial("Calendar", 0, true) };
    const move = advance(session, scene({ isAt: () => true }));
    expect(move.session.memory).toBe(none);
    expect(move.save).toBe(false);
  });

  it("changer d'endroit est un premier geste, une seule fois", () => {
    const idle = openSession(none, 0);
    expect(placeChanged(idle, 5)).toBe(idle);
    const session = { ...idle, running: startTutorial("Build", 0) };
    const moved = placeChanged(session, 5);
    expect(moved.running?.firstAt).toBe(5);
    expect(placeChanged(moved, 9)).toBe(moved);
  });
});

describe("passer, et « À savoir »", () => {
  it("passer arrête le tuto, le retient comme passé, compte l'étape", () => {
    const session = { ...openSession(none, 0), running: startTutorial("Build", 0) };
    const move = skip(session, scene({ now: 500 }));
    expect(move.session.running).toBeNull();
    expect(move.session.memory.skipped.has("Build")).toBe(true);
    expect(move.session.since).toBe(500);
    expect(move.gestures).toEqual(["tutoNoBuild", "tutoNoStepTwo"]);
    expect(skip(openSession(none, 0), scene()).gestures).toEqual([]);
  });

  it("le suivant attend une minute de jeu après « À savoir »", () => {
    const memory: TutorialMemory = {
      done: new Set(["Harvest", "Build", "Mutate"]),
      skipped: new Set(),
    };
    const knowing = { ...openSession(memory, 0), know: { id: "Mutate" as const, shownAt: 0 } };
    const closed = closeKnow(knowing, 4000);
    expect(closed.gestures).toEqual(["knowCalm"]);
    expect(closed.session.know).toBeNull();
    const tier = { tier: 2, now: 4000 + TUTORIAL_GAP_MS - 1 };
    expect(advance(closed.session, scene(tier)).session.running).toBeNull();
    const later = scene({ tier: 2, now: 4000 + TUTORIAL_GAP_MS });
    expect(advance(closed.session, later).session.running?.id).toBe("Bricks");
    expect(closeKnow(openSession(none, 0), 9).gestures).toEqual([]);
  });

  it("le bandeau : chapitre, gestes faits, touchers d'un geste répété", () => {
    expect(bandOf(openSession(none, 0), () => true)).toBeNull();
    const build = { ...openSession(none, 0), running: startTutorial("Build", 0) };
    expect(bandOf(build, (place) => place === "cell")).toEqual({
      id: "Build",
      chapter: 1,
      done: 1,
      total: 3,
      taps: null,
    });
    const harvest = { ...openSession(none, 0), running: startTutorial("Harvest", 0) };
    expect(bandOf(harvest, () => true)?.taps).toEqual(
      harvests > 1 ? { done: 0, of: harvests } : null,
    );
  });

  it("les chapitres en chiffres romains", () => {
    expect([0, 1, 3, 4, 8, 9, 12].map(chapterNumeral)).toEqual([
      "I",
      "II",
      "IV",
      "V",
      "IX",
      "X",
      "XIII",
    ]);
  });
});

describe("la flèche gravée", () => {
  it("à gauche quand il y a la place, à droite sinon, dessous en dernier, aucune sur toute la largeur", () => {
    const box = { top: 100, left: 200, width: 40, height: 40, wide: false };
    expect(arrowOf(box, 400)).toEqual({ left: 200 - 6 - 8 - 64, top: 120 - 13, turn: 0 });
    expect(arrowOf({ ...box, left: 20 }, 400)).toEqual({
      left: 20 + 40 + 6 + 8,
      top: 120 - 13,
      turn: 180,
    });
    expect(arrowOf({ ...box, left: 20 }, 120)?.turn).toBe(-90);
    expect(arrowOf({ ...box, left: 20 }, 120)?.top).toBe(100 + 40 + 6 + 8 + 32 - 13);
    expect(arrowOf({ ...box, wide: true }, 400)).toBeNull();
  });
});
