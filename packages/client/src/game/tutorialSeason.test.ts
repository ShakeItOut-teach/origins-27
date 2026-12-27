import { createPlayer } from "@o27/core";
import { TUTORIAL_IDS, tutorialChapter } from "@o27/data";
import type { TutorialId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  pendingTutorials,
  readTutorialMemory,
  saveTutorialMemory,
  startTutorial,
  TUTORIALS_KEY,
  tutorialOf,
} from "./tutorial";
import type { TutorialMemory } from "./tutorial";
import { openSession } from "./tutorialRun";
import {
  canSkipAll,
  owedNow,
  paid,
  refuseAll,
  seasonMove,
  skipAll,
  turnSeason,
} from "./tutorialSeason";

/** « J'ai déjà joué » (QV-19) : la saison qui change, le passage d'un coup, les récompenses gardées. */
const ids = (...list: TutorialId[]): Set<TutorialId> => new Set(list);
const chapter = (id: TutorialId): number => tutorialChapter(tutorialOf(id));
const S1 = 1_800_000_000_000;
const S2 = S1 + 27 * 86_400_000;

const lastSeason: TutorialMemory = {
  done: ids("Harvest", "Build"),
  skipped: ids("Hunt"),
  season: S1,
  known: ids(),
  owed: ids(),
};

describe("la saison qui change", () => {
  it("la première fois, la mémoire adopte la saison sans rien changer", () => {
    const old = { done: ids("Harvest"), skipped: ids() };
    expect(turnSeason(old, S1)).toEqual({ ...old, season: S1 });
  });

  it("à une saison plus récente : les tutos finis reviennent, déjà vus ; les refusés restent passés", () => {
    const turned = turnSeason(lastSeason, S2);
    expect(turned.season).toBe(S2);
    expect(turned.done.size).toBe(0);
    expect(turned.skipped).toEqual(ids("Hunt"));
    expect(turned.known).toEqual(ids("Harvest", "Build"));
  });

  it("même saison, ou plus ancienne (une partie d'essai) : rien ne change", () => {
    expect(turnSeason(lastSeason, S1)).toBe(lastSeason);
    expect(turnSeason(lastSeason, S1 - 1)).toBe(lastSeason);
  });

  it("deux saisons de suite sans refaire les tutos : ils restent déjà vus", () => {
    const twice = turnSeason({ ...turnSeason(lastSeason, S2), done: ids("Build") }, S2 + 1);
    expect(twice.known).toEqual(ids("Harvest", "Build"));
  });

  it("l'appareil garde la saison, les déjà vus et les récompenses dues", () => {
    const data = new Map<string, string>();
    const shelf = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
    };
    const memory = { ...turnSeason(lastSeason, S2), owed: ids("Chest") };
    expect(saveTutorialMemory(shelf, memory)).toBe(true);
    expect(readTutorialMemory(shelf, 0)).toEqual(memory);
    saveTutorialMemory(shelf, { done: ids("Harvest"), skipped: ids() });
    expect(data.get(TUTORIALS_KEY)).toBe('{"done":["Harvest"],"skipped":[]}');
  });
});

describe("« J'ai déjà joué »", () => {
  const memory = turnSeason(lastSeason, S2);
  const idle = openSession(memory, S2);
  const harvest = { ...idle, running: startTutorial("Harvest", S2) };

  it("seulement pendant un tuto déjà vu, joué pour la première fois", () => {
    expect(canSkipAll(harvest)).toBe(true);
    expect(canSkipAll(idle)).toBe(false);
    expect(canSkipAll({ ...idle, running: startTutorial("Hunt", S2) })).toBe(false);
    expect(canSkipAll({ ...idle, running: startTutorial("Harvest", S2, true) })).toBe(false);
    expect(canSkipAll(openSession(lastSeason, S1))).toBe(false);
  });

  it("le tuto s'arrête, les déjà vus comptent comme faits, leurs récompenses sont gardées", () => {
    const move = skipAll(harvest, S2 + 5);
    expect(move.gestures).toEqual(["tutoSkipAll"]);
    expect(move.save).toBe(true);
    expect(move.session.running).toBeNull();
    expect(move.session.since).toBe(S2 + 5);
    expect(move.session.memory.done).toEqual(ids("Harvest", "Build"));
    expect(move.session.memory.known).toEqual(ids());
    expect(move.session.memory.owed).toEqual(ids("Harvest", "Build"));
  });

  it("un tuto déjà fait ou passé cette saison ne rapporte pas deux fois", () => {
    const busy = { ...harvest, memory: { ...memory, done: ids("Build"), skipped: ids("Harvest") } };
    const move = skipAll(busy, S2);
    expect(move.gestures).toEqual([]);
    expect(move.session).toBe(busy);
  });
});

describe("« Non merci » à la fenêtre d'accueil (ADR 0235)", () => {
  const fresh = openSession({ done: ids(), skipped: ids(), season: S1 }, S1);
  const player = createPlayer(7, S1, S1);

  it("tout le guide se coupe d'un coup, compté une fois, et l'appareil le retient", () => {
    const move = refuseAll({ ...fresh, running: startTutorial("Heroes", S1) }, S1 + 5);
    expect(move.session.running).toBeNull();
    expect(move.session.know).toBeNull();
    expect(move.session.memory.skipped).toEqual(ids(...TUTORIAL_IDS));
    expect(move.gestures).toEqual(["welcomeNo"]);
    expect(move.save).toBe(true);
  });

  it("ni les tutos déjà finis ni leurs récompenses gardées ne se perdent", () => {
    const memory = { ...lastSeason, done: ids("Harvest"), owed: ids("Harvest") };
    const after = refuseAll(openSession(memory, S1), S1).session.memory;
    expect(after.done).toEqual(ids("Harvest"));
    expect(after.skipped.has("Harvest")).toBe(false);
    expect(after.owed).toEqual(ids("Harvest"));
  });

  it("à la saison suivante, le guide refusé ne revient pas", () => {
    const refused = refuseAll(fresh, S1).session;
    const later = { ...player, seasonStart: S2, now: S2 + 60_000 };
    const turned = seasonMove(refused, { free: true, state: later }).session;
    expect(turned.memory.skipped).toEqual(ids(...TUTORIAL_IDS));
    expect(pendingTutorials(12, turned.memory)).toEqual([]);
    expect(pendingTutorials(12, turnSeason(fresh.memory, S2)).length).toBeGreaterThan(0);
  });
});

describe("les récompenses gardées", () => {
  const owing: TutorialMemory = { ...lastSeason, season: S2, owed: ids("Harvest", "Hunt") };
  const player = createPlayer(7, S2, S2);
  const claimed = { ...player, tutorialRewards: ["Harvest" as const] };

  it("le moteur en juge, sans rien envoyer : prête, refusée pour toujours, ou pas encore", () => {
    expect(chapter("Hunt")).toBeGreaterThan(player.tier);
    expect(chapter("Harvest")).toBeLessThanOrEqual(player.tier);
    expect(owedNow(owing, player)).toEqual({ ready: ["Harvest"], gone: [] });
    expect(owedNow(owing, claimed)).toEqual({ ready: [], gone: ["Harvest"] });
    expect(paid(owing, ["Harvest"]).owed).toEqual(ids("Hunt"));
    expect(paid(owing, [])).toBe(owing);
  });

  it("sur un écran libre, son « À savoir » s'ouvre, une à la fois ; le hook la demande", () => {
    const session = openSession(owing, S2);
    expect(seasonMove(session, { free: false, state: player }).session).toBe(session);
    const move = seasonMove(session, { free: true, state: player });
    expect(move.session.know).toEqual({ id: "Harvest", shownAt: S2 });
    expect(move.session.memory.owed).toEqual(ids("Hunt"));
    expect(move.save).toBe(true);
    expect(move.gestures).toEqual([]);
    // « À savoir » ouvert, ou un tuto en cours : rien de plus.
    expect(seasonMove(move.session, { free: true, state: player }).session).toBe(move.session);
    const busy = { ...session, running: startTutorial("Build", S2) };
    expect(seasonMove(busy, { free: true, state: player }).session).toBe(busy);
  });

  it("refusée pour toujours (déjà reçue) : plus due, rien ne s'ouvre", () => {
    const move = seasonMove(openSession(owing, S2), { free: true, state: claimed });
    expect(move.session.know).toBeNull();
    expect(move.session.memory.owed).toEqual(ids("Hunt"));
  });

  it("refusée parce que son chapitre n'est pas ouvert : toujours due", () => {
    const waiting = openSession({ ...owing, owed: ids("Hunt") }, S2);
    const move = seasonMove(waiting, { free: true, state: player });
    expect(move.session).toBe(waiting);
    expect(move.session.memory.owed).toEqual(ids("Hunt"));
  });

  it("le premier rendu prêt d'une saison nouvelle fait revenir les tutos", () => {
    const move = seasonMove(openSession(lastSeason, S2), { free: true, state: player });
    expect(move.save).toBe(true);
    expect(move.session.memory.known).toEqual(ids("Harvest", "Build"));
  });
});
