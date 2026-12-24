import type * as Core from "@o27/core";
import { applyOrder, createPlayer } from "@o27/core";
import { CARDLESS_TUTORIALS, TUTORIALS, tutorialChapter } from "@o27/data";
import type { TutorialId } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { TUTORIAL_BREATH_MS, startTutorial, tutorialOf } from "./tutorial";
import type { Running, TutorialMemory } from "./tutorial";
import { quietMove } from "./tutorialQuiet";
import { advance, closeKnow, openSession, skip } from "./tutorialRun";
import type { Scene, TutorialSession } from "./tutorialRun";
import { seasonMove, skipAll } from "./tutorialSeason";

vi.mock("@o27/core", async (original) => {
  const real = await original<typeof Core>();
  return { ...real, applyOrder: vi.fn(real.applyOrder) };
});

const T0 = 1_800_000_000_000;
const NEXT = 6;
const player = (now: number) => ({ ...createPlayer(7, T0, T0), tier: NEXT, now });
const scene = (now: number, free = true): Scene => ({
  tier: NEXT,
  now,
  isAt: () => true,
  canStart: () => true,
  free,
});
const opener = TUTORIALS.find((tutorial) => tutorialChapter(tutorial) === NEXT)?.id;
const allBut = (...left: (TutorialId | undefined)[]): TutorialMemory => ({
  done: new Set(TUTORIALS.map(({ id }) => id).filter((id) => !left.includes(id))),
  skipped: new Set(),
  season: T0,
  owed: new Set(),
});
const complete = (id: TutorialId, replay = false): Running => ({
  ...startTutorial(id, T0, replay),
  touched: tutorialOf(id).steps.length,
});

function finished(id: TutorialId): TutorialSession {
  const session = { ...openSession(allBut(id, opener), T0), running: complete(id) };
  return advance(session, scene(T0 + 5000)).session;
}

describe("un tuto sans carte", () => {
  it.each(CARDLESS_TUTORIALS)("%s : fini sans carte, sa récompense retenue", (id) => {
    const session = finished(id);
    expect(session.running).toBeNull();
    expect(session.know).toBeNull();
    expect(session.memory.done.has(id)).toBe(true);
    expect(session.memory.owed).toEqual(new Set([id]));
  });

  it.each(TUTORIALS.map(({ id }) => id).filter((id) => !CARDLESS_TUTORIALS.includes(id)))(
    "%s : garde sa carte, rien d'autre n'est retenu",
    (id) => {
      const session = finished(id);
      expect(session.know).toEqual({ id, shownAt: T0 + 5000 });
      expect(session.memory.owed).toEqual(new Set());
      expect(session.quietAt).toBeUndefined();
    },
  );

  it("rejoué : ni carte ni récompense", () => {
    const session = { ...openSession(allBut(), T0), running: complete("Spy", true) };
    const move = advance(session, scene(T0 + 5000));
    expect(move.session.know).toBeNull();
    expect(move.session.memory.owed).toEqual(new Set());
    expect(move.save).toBe(false);
  });
});

describe("sa récompense", () => {
  const end = T0 + 5000;
  const free = (now: number) => ({ free: true, state: player(now) });

  it("se demande un souffle après la fin, une seule fois", () => {
    const session = finished("Report");
    expect(quietMove(session, free(end + TUTORIAL_BREATH_MS - 1)).claim).toBeUndefined();
    const move = quietMove(session, free(end + TUTORIAL_BREATH_MS));
    expect(move.claim).toBe("Report");
    expect(move.save).toBe(true);
    expect(move.session.memory.owed).toEqual(new Set());
    expect(quietMove(move.session, free(end + 60_000)).claim).toBeUndefined();
  });

  it("attend la fermeture d'une fenêtre, puis un souffle", () => {
    const session = finished("Chest");
    const under = quietMove(session, { free: false, state: player(end + 30_000) });
    expect(under.claim).toBeUndefined();
    const closed = end + 30_000 + TUTORIAL_BREATH_MS;
    expect(quietMove(under.session, free(closed - 1)).claim).toBeUndefined();
    expect(quietMove(under.session, free(closed)).claim).toBe("Chest");
  });

  it("le premier tuto d'un chapitre neuf ne vient ni avant elle, ni sur elle", () => {
    const session = finished("Spy");
    const start = (from: TutorialSession, now: number) =>
      advance(from, scene(now)).session.running?.id;
    expect(start(session, end + TUTORIAL_BREATH_MS - 1)).toBeUndefined();
    const paid = quietMove(session, free(end + TUTORIAL_BREATH_MS)).session;
    expect(start(paid, end + 2 * TUTORIAL_BREATH_MS - 1)).toBeUndefined();
    expect(start(paid, end + 2 * TUTORIAL_BREATH_MS)).toBe(opener);
  });

  it("attend la fin du tuto en cours, et une carte ouverte", () => {
    const owing = finished("Report");
    const later = free(end + 60_000);
    const busy = { ...owing, running: startTutorial("Night", end) };
    expect(quietMove(busy, later).claim).toBeUndefined();
    const reading = { ...owing, know: { id: "Night" as const, shownAt: end } };
    expect(quietMove(reading, later).claim).toBeUndefined();
  });

  it("une carte fermée, « J'ai déjà joué » ou le jeu rouvert : elle attend aussi un souffle", () => {
    const now = end + 60_000;
    const read = { ...finished("Report"), know: { id: "Night" as const, shownAt: end } };
    const played = { ...finished("Report"), running: startTutorial("Night", end) };
    const known = { ...allBut("Spy", "Night"), known: new Set<TutorialId>(["Spy"]) };
    const seen = { ...openSession(known, T0), quietAt: T0, running: startTutorial("Night", end) };
    const after: Readonly<Record<string, TutorialSession>> = {
      "carte fermée": closeKnow(quietMove(read, free(now)).session, now).session,
      "tuto passé": skip(quietMove(played, free(now)).session, scene(now)).session,
      "« J'ai déjà joué »": skipAll(seen, now).session,
      "jeu rouvert": openSession(read.memory, now),
    };
    for (const [how, session] of Object.entries(after)) {
      const first = quietMove(session, free(now));
      expect(first.claim, how).toBeUndefined();
      const wait = now + TUTORIAL_BREATH_MS;
      expect(quietMove(first.session, free(wait - 1)).claim, how).toBeUndefined();
      expect(quietMove(first.session, free(wait)).claim, how).toBeDefined();
    }
  });

  it("n'essaie dans le moteur que les tutos sans carte", () => {
    const tries = (owed: readonly TutorialId[]): number => {
      vi.mocked(applyOrder).mockClear();
      quietMove(openSession({ ...allBut(), owed: new Set(owed) }, T0), free(end));
      return vi.mocked(applyOrder).mock.calls.length;
    };
    const all = TUTORIALS.map(({ id }) => id);
    expect(tries(all.filter((id) => !CARDLESS_TUTORIALS.includes(id)))).toBe(0);
    expect(tries(all)).toBe(CARDLESS_TUTORIALS.length);
  });

  it("une horloge qui recule ne la bloque pas", () => {
    expect(quietMove(finished("Report"), free(T0)).claim).toBe("Report");
  });

  it("« J'ai déjà joué » : aucune carte ne s'ouvre pour elle, celles des autres tutos restent", () => {
    const owed = new Set<TutorialId>(["Report", "Night"]);
    const session = openSession({ ...allBut(), owed }, T0);
    const card = seasonMove(session, free(end)).session;
    expect(card.know?.id).toBe("Night");
    expect(card.memory.owed).toEqual(new Set(["Report"]));
    const read = quietMove({ ...card, know: null }, free(end)).session;
    expect(seasonMove(read, free(end)).session.know).toBeNull();
    expect(quietMove(read, free(end + TUTORIAL_BREATH_MS)).claim).toBe("Report");
  });
});
