import { GESTURE_MAX } from "@o27/data";
import { afterEach, describe, expect, it } from "vitest";
import {
  GESTURES_KEY,
  addGesture,
  countGesturesOn,
  gesturesSent,
  noteGesture,
  pendingGestures,
} from "./gestures";

function memory(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

afterEach(() => {
  countGesturesOn(null);
});

describe("le compte des gestes sur l'appareil (règle F-19)", () => {
  it("absent : rien à envoyer", () => {
    expect(pendingGestures(memory())).toEqual({});
  });

  it("ancien ou abîmé : rien ne casse, ce qui est lisible reste", () => {
    for (const value of ["{oops", "5", "null", "[1,2]", '"goTo"']) {
      expect(pendingGestures(memory({ [GESTURES_KEY]: value }))).toEqual({});
    }
    const mixed = JSON.stringify({ goTo: 2, later: 3, other: "x" });
    expect(pendingGestures(memory({ [GESTURES_KEY]: mixed }))).toEqual({ goTo: 2 });
    const wrong = JSON.stringify({ goTo: -1 });
    expect(pendingGestures(memory({ [GESTURES_KEY]: wrong }))).toEqual({});
  });

  it("un geste s'ajoute, sans dépasser le plafond", () => {
    const storage = memory();
    addGesture(storage, "goTo");
    addGesture(storage, "goTo");
    expect(pendingGestures(storage)).toEqual({ goTo: 2 });
    const full = memory({ [GESTURES_KEY]: JSON.stringify({ goTo: GESTURE_MAX }) });
    addGesture(full, "goTo");
    expect(pendingGestures(full)).toEqual({ goTo: GESTURE_MAX });
  });

  it("une fois envoyés, les gestes partent ; ceux faits pendant l'envoi restent", () => {
    const storage = memory({ [GESTURES_KEY]: JSON.stringify({ goTo: 5 }) });
    gesturesSent(storage, { goTo: 3 });
    expect(pendingGestures(storage)).toEqual({ goTo: 2 });
    gesturesSent(storage, { goTo: 2 });
    expect(pendingGestures(storage)).toEqual({});
  });

  it("un stockage bloqué ou plein ne casse pas le jeu", () => {
    const blocked = {
      getItem: () => {
        throw new Error("bloqué");
      },
      setItem: () => {
        throw new Error("plein");
      },
    };
    expect(pendingGestures(blocked)).toEqual({});
    expect(() => {
      addGesture(blocked, "goTo");
    }).not.toThrow();
    expect(() => {
      gesturesSent(blocked, { goTo: 1 });
    }).not.toThrow();
  });

  it("rien n'est compté tant que le jeu n'a pas de serveur (l'essai accéléré)", () => {
    const storage = memory();
    noteGesture("goTo");
    expect(storage.items.size).toBe(0);
    countGesturesOn(storage);
    noteGesture("goTo");
    expect(pendingGestures(storage)).toEqual({ goTo: 1 });
  });
});
