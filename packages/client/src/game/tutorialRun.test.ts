import { describe, expect, it } from "vitest";
import { MAX_RELEASED_TIER, TUTORIAL_VALUES } from "@o27/data";
import type { TutorialMark, TutorialPlace } from "@o27/data";
import { TUTORIAL_GAP_MS, knowGesture, ringTarget, startTutorial, tutorialOf } from "./tutorial";
import type { TutorialMemory } from "./tutorial";
import type { GameEvent } from "@o27/core";
import {
  advance,
  arrowOf,
  isRow,
  bandMarks,
  bandOf,
  chapterNumeral,
  closeKnow,
  happened,
  helpGestures,
  openSession,
  placeChanged,
  ringFrom,
  sameRing,
  screenFree,
  skip,
  startFromHelp,
  startable,
  tapped,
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

  it("un tuto rejoué ne change pas la mémoire, et ne se compte ni fini ni passé", () => {
    const session = { ...openSession(none, 0), running: startTutorial("Calendar", 0, true) };
    const move = advance(session, scene({ isAt: () => true }));
    expect(move.session.memory).toBe(none);
    expect(move.save).toBe(false);
    expect(move.gestures).toEqual([]);
    expect(closeKnow(move.session, 5000).gestures).toEqual([]);
    expect(skip(session, scene()).gestures).toEqual([]);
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

  it("une rangée : la barre du bas ou les rubriques, pas la colonne de l'ordinateur", () => {
    expect(isRow({ width: 375, height: 64 })).toBe(true);
    expect(isRow({ width: 240, height: 420 })).toBe(false);
    expect(isRow(undefined)).toBe(false);
  });

  it("aucune sur un onglet d'une rangée : elle barrerait les voisins, l'anneau suffit", () => {
    const tab = { top: 700, left: 200, width: 60, height: 50, wide: false, row: true };
    expect(arrowOf(tab, 400)).toBeNull();
    expect(arrowOf({ ...tab, row: false }, 400)).not.toBeNull();
  });
});

describe("ce que l'écran laisse faire", () => {
  it("une fiche ouverte fait attendre, sauf le choix d'une mutation", () => {
    expect(screenFree({ free: true, choosing: false, veilOpen: false })).toBe(true);
    expect(screenFree({ free: true, choosing: false, veilOpen: true })).toBe(false);
    expect(screenFree({ free: true, choosing: true, veilOpen: true })).toBe(true);
    expect(screenFree({ free: false, choosing: true, veilOpen: false })).toBe(false);
  });

  it("un tuto commence si ses endroits existent et que son premier repère est à l'écran", () => {
    const tabs = { tier: MAX_RELEASED_TIER, inAlliance: false };
    const all = () => true;
    const none = () => false;
    const build = tutorialOf("Build");
    expect(startable(build, { tabs, choosing: false, shown: none })).toBe(true);
    expect(startable(build, { tabs, choosing: true, shown: all })).toBe(false);
    const mutate = tutorialOf("Mutate");
    expect(startable(mutate, { tabs, choosing: true, shown: all })).toBe(true);
    expect(startable(mutate, { tabs, choosing: true, shown: none })).toBe(false);
    const only = (mark: TutorialMark) => mark === "mutationConfirm";
    expect(startable(mutate, { tabs, choosing: true, shown: only })).toBe(false);
    const help = tutorialOf("HelpAlly");
    expect(startable(help, { tabs, choosing: false, shown: all })).toBe(false);
    const joined = { tier: MAX_RELEASED_TIER, inAlliance: true };
    expect(startable(help, { tabs: joined, choosing: false, shown: all })).toBe(true);
  });

  it("le tuto « La crise » commence quand son bouton est rangé dans « Alertes », et le trouve", () => {
    const tabs = { tier: MAX_RELEASED_TIER, inAlliance: false };
    const crisis = tutorialOf("Crisis");
    const step = crisis.steps[0];
    if (step === undefined) throw new Error("le tuto « La crise » a une étape");
    // « Alertes » fermé : seul son repère est à l'écran ; l'anneau le montre.
    const closed = (mark: TutorialMark) => mark === "alerts";
    expect(startable(crisis, { tabs, choosing: false, shown: closed })).toBe(true);
    expect(ringTarget(step, closed)).toEqual({ kind: "mark", mark: "alerts" });
    // « Alertes » ouvert : le bouton de la crise est à l'écran ; l'anneau passe dessus.
    const opened = (mark: TutorialMark) => mark === "alerts" || mark === "crisis";
    expect(ringTarget(step, opened)).toEqual({ kind: "mark", mark: "crisis" });
  });
});

describe("l'anneau lu à l'écran", () => {
  const box = { top: 10.4, left: 20.6, width: 40, height: 30 };

  it("arrondi, large au-delà de six dixièmes de l'écran, sur planche ou non", () => {
    expect(ringFrom({ box, room: 375, row: false, plate: true, hidden: false })).toEqual({
      top: 10,
      left: 21,
      width: 40,
      height: 30,
      wide: false,
      row: false,
      plate: true,
      room: 375,
    });
    const large = { ...box, width: 300 };
    expect(ringFrom({ box: large, room: 375, row: false, plate: false, hidden: false })?.wide).toBe(
      true,
    );
  });

  it("aucun anneau sur ce qu'une fiche ouverte recouvre", () => {
    expect(ringFrom({ box, room: 375, row: false, plate: false, hidden: true })).toBeNull();
  });

  it("le même anneau ne se redessine pas", () => {
    const a = ringFrom({ box, room: 375, row: false, plate: false, hidden: false });
    const b = ringFrom({ box, room: 375, row: false, plate: false, hidden: false });
    expect(sameRing(a, b)).toBe(true);
    expect(sameRing(a, null)).toBe(false);
    expect(sameRing(null, null)).toBe(true);
    expect(sameRing(a, ringFrom({ box, room: 800, row: false, plate: false, hidden: false }))).toBe(
      false,
    );
  });
});

describe("un toucher", () => {
  const knowing = { ...openSession(none, 0), know: { id: "Harvest" as const, shownAt: 0 } };

  it("hors de « À savoir », il le ferme ; dedans, non", () => {
    const outside = tapped(knowing, { inKnow: false, hits: () => false }, scene({ now: 2000 }));
    expect(outside.session.know).toBeNull();
    expect(outside.gestures).toEqual([knowGesture(2000)]);
    const inside = tapped(knowing, { inKnow: true, hits: () => false }, scene());
    expect(inside.session).toBe(knowing);
  });

  it("sur le repère attendu, le tuto avance ; ailleurs, rien", () => {
    const running = advance(openSession(none, 0), scene()).session;
    const missed = tapped(running, { inKnow: false, hits: () => false }, scene());
    expect(missed.session).toBe(running);
    const hit = tapped(running, { inKnow: false, hits: (mark) => mark === "cell" }, scene());
    expect(hit.session.running?.taps).toBe(1);
    const idle = openSession(none, 0);
    expect(tapped(idle, { inKnow: false, hits: () => true }, scene()).session).toBe(idle);
  });

  it("fermer « À savoir » et finir un tuto d'un même toucher comptent les deux", () => {
    let session = advance(openSession(none, 0), scene()).session;
    for (let tap = 1; tap < harvests; tap++) {
      session = touch(session, "cell", scene()).session;
    }
    const both = { ...session, know: { id: "Build" as const, shownAt: 0 } };
    const move = tapped(both, { inKnow: false, hits: (mark) => mark === "cell" }, scene());
    expect(move.gestures[0]).toBe(knowGesture(1000));
    expect(move.gestures).toContain("tutoOkHarvest");
    expect(move.save).toBe(true);
  });
});

describe("les signes du bandeau", () => {
  it("un signe par geste, plein s'il est fait ; le geste en cours, jamais au-delà du dernier", () => {
    const band = { id: "Build" as const, chapter: 1, done: 1, total: 3, taps: null };
    expect(bandMarks(band, { done: "x", left: "o" })).toEqual({ marks: "xoo", step: 2 });
    expect(bandMarks({ ...band, done: 3 }, { done: "x", left: "o" })).toEqual({
      marks: "xxx",
      step: 3,
    });
    expect(bandMarks({ ...band, done: 4 }, { done: "x", left: "o" }).marks).toBe("xxxx");
  });
});

describe("lancé depuis le « ? »", () => {
  it("un tuto pas encore fait commence, se compte, et remplace celui en cours", () => {
    const busy = {
      ...openSession(none, 0),
      running: startTutorial("Build", 0),
      know: { id: "Harvest" as const, shownAt: 0 },
    };
    const move = startFromHelp(busy, "Mutate", 700);
    expect(move.session.running).toEqual(startTutorial("Mutate", 700));
    expect(move.session.know).toBeNull();
    expect(move.gestures).toEqual(["tutoGoMutate"]);
    expect(move.save).toBe(false);
  });

  it("un tuto fait se rejoue : compté à part, la mémoire n'en sait rien", () => {
    const memory: TutorialMemory = { done: new Set(["Harvest"]), skipped: new Set() };
    const move = startFromHelp(openSession(memory, 0), "Harvest", 50);
    expect(move.session.running?.replay).toBe(true);
    expect(move.gestures).toEqual(["tutoReplay"]);
    expect(move.session.memory).toBe(memory);
  });

  it("ouvrir le « ? » se compte, et à part quand un tuto se joue", () => {
    const idle = openSession(none, 0);
    expect(helpGestures(idle)).toEqual(["helpOpen"]);
    expect(helpGestures({ ...idle, running: startTutorial("Build", 0) })).toEqual([
      "helpOpen",
      "helpInTuto",
    ]);
  });
});

describe("un coffre ouvert ailleurs finit « Ouvrir un coffre »", () => {
  // Demande du propriétaire du 10/12/2026 : un coffre qui se présentait, ou ceux de l'alliance,
  // n'étaient pas comptés ; seul le bouton de la page des quêtes l'était.
  const loot = { sugar: 0, bricks: 0, proteins: 0, energy: 0, boosts: 0 };
  const quest: GameEvent = { type: "chestOpened", at: 0, index: 0, challenge: false, loot: {} };
  const kept = (auto: boolean): GameEvent => ({
    type: "rewardOpened",
    at: 0,
    kind: "challenge",
    level: 1,
    loot,
    auto,
  });
  const gift: GameEvent = { type: "allianceGift", at: 0, loot, energy: 0 };
  const chest = { ...openSession(none, 0), running: startTutorial("Chest", 0) };

  it("un coffre de quête, un coffre gardé ou le cadeau d'alliance : fini, compté, « À savoir »", () => {
    for (const event of [quest, kept(false), gift]) {
      const move = happened(chest, [event], 5000);
      expect(move.session.running).toBeNull();
      expect(move.session.memory.done.has("Chest")).toBe(true);
      expect(move.session.know).toEqual({ id: "Chest", shownAt: 5000 });
      expect(move.gestures).toContain("tutoOkChest");
      expect(move.save).toBe(true);
    }
  });

  it("un coffre ouvert tout seul, un autre événement ou un autre tuto : rien", () => {
    expect(happened(chest, [kept(true)], 5000).session).toBe(chest);
    const boost: GameEvent = { type: "boostGained", at: 0, count: 1 };
    expect(happened(chest, [boost], 5000).session).toBe(chest);
    const other = { ...openSession(none, 0), running: startTutorial("Hunt", 0) };
    expect(happened(other, [quest], 5000).session).toBe(other);
    const idle = openSession(none, 0);
    expect(happened(idle, [quest], 5000).session).toBe(idle);
  });
});
