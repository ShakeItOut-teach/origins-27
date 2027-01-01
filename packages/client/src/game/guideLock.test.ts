import { describe, expect, it } from "vitest";
import { CLOSERS } from "./guideHold";
import {
  NEW_LOCK,
  STUCK_MS,
  STUCK_STRAYS,
  STUCK_TAPS,
  isHeldUp,
  nextLock,
  pickAim,
  readTouch,
  touched,
} from "./guideLock";
import type { Lock, Touched } from "./guideLock";

const spot = (...matches: string[]): Touched => ({
  closest: (selector) => (matches.some((one) => selector.includes(one)) ? {} : null),
});

const look = (lock: Lock, now: number, reachable = true, key = "send guide.send"): Lock =>
  nextLock(lock, { key, now, reachable });

describe("seul l'élément montré répond (ADR 0279)", () => {
  const button = spot("button");
  const inside = { contains: (one: Touched) => one === button };

  it("l'élément montré passe, un autre bouton non", () => {
    expect(readTouch(button, inside, false)).toBe("aim");
    expect(readTouch(spot("button"), inside, false)).toBe("stray");
    expect(readTouch(spot("button"), null, false)).toBe("stray");
  });

  it("les boutons du guide et les Réglages gardent toujours un chemin", () => {
    expect(readTouch(spot("[data-guide]"), inside, false)).toBe("free");
    expect(readTouch(spot(".account-open"), null, false)).toBe("free");
  });

  it("le verrou ouvert, tout répond", () => {
    expect(readTouch(spot("button"), inside, true)).toBe("free");
    expect(readTouch(button, inside, true)).toBe("aim");
  });
});

describe("jamais enfermé (ADR 0279)", () => {
  it("l'élément absent ou éteint pendant dix secondes : le verrou s'ouvre, sans rien toucher", () => {
    const lost = look(NEW_LOCK, 0, false);
    expect(look(lost, STUCK_MS - 1, false).open).toBe(false);
    expect(look(lost, STUCK_MS, false).open).toBe(true);
  });

  it("revenu avant dix secondes, l'attente repart de zéro", () => {
    const back = look(look(NEW_LOCK, 0, false), STUCK_MS - 1);
    expect(back.lostAt).toBeNull();
    const again = look(back, STUCK_MS, false);
    expect(look(again, STUCK_MS + 1, false).open).toBe(false);
  });

  it("touché plusieurs fois sans que l'étape avance : le verrou s'ouvre", () => {
    let lock = look(NEW_LOCK, 0);
    for (let tap = 0; tap < STUCK_TAPS; tap++) lock = touched(lock, true);
    expect(look(lock, STUCK_MS - 1).open).toBe(false);
    expect(look(lock, STUCK_MS).open).toBe(true);
  });

  it("perdu, le joueur touche partout ailleurs : le verrou s'ouvre aussi", () => {
    let lock = look(NEW_LOCK, 0);
    for (let tap = 0; tap < STUCK_STRAYS; tap++) lock = touched(lock, false);
    expect(look(lock, STUCK_MS).open).toBe(true);
  });

  it("une lecture lente ne l'ouvre pas, et l'étape suivante le referme", () => {
    const slow = look(look(NEW_LOCK, 0), 60_000);
    expect(slow.open).toBe(false);
    const open = look(look(slow, 60_001, false), 60_001 + STUCK_MS, false);
    expect(open.open).toBe(true);
    expect(look(open, 80_000, true, "marches guide.marches").open).toBe(false);
  });

  it("un trajet qui aurait dû finir depuis dix secondes compte comme bloqué", () => {
    const wait = (ms: number) =>
      isHeldUp({ at: null, say: "guide.huntWait", fill: { t: { ms } }, waits: true });
    expect(wait(5_000)).toBe(false);
    expect(wait(-1_000)).toBe(false);
    expect(wait(-STUCK_MS - 1)).toBe(true);
  });
});

describe("ce que le guide montre", () => {
  const element = {} as Element;
  const send = { at: "#send", say: "guide.send" } as const;
  const map = { at: "#map", say: "guide.map" } as const;

  it("le premier repère présent à l'écran, sinon ce qui y mène, sinon rien", () => {
    const only = (...here: string[]) => ({
      covered: false,
      find: (selector: string) => (here.includes(selector) ? element : null),
    });
    expect(pickAim([send, map], only("#send", "#map"))?.aim).toBe(send);
    expect(pickAim([send, map], only("#map"))?.aim).toBe(map);
    expect(pickAim([send, map], only())).toBeNull();
  });

  it("une phrase seule attend que la fenêtre ouverte se referme, un trajet en cours non", () => {
    const go = { at: null, say: "guide.go" } as const;
    const covered = { covered: true, find: () => null };
    expect(pickAim([go], covered)).toBeNull();
    expect(pickAim([go], { ...covered, covered: false })?.aim).toBe(go);
    expect(pickAim([{ ...go, waits: true }], covered)).not.toBeNull();
  });

  it("une fenêtre à refermer montre sa croix, pas le fond caché derrière elle", () => {
    const shown = (...there: string[]) => ({
      covered: true,
      find: (at: string) => (there.some((one) => at.includes(one)) ? ({} as Element) : null),
    });
    const both = pickAim(CLOSERS, shown("dialog-backdrop", "glyph-close"));
    expect(both?.aim.at).toContain("glyph-close");
    expect(pickAim(CLOSERS, shown("dialog-backdrop"))?.aim.at).toContain("dialog-backdrop");
    expect(pickAim(CLOSERS, shown())).toBeNull();
  });
});
