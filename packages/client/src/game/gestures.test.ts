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

  it("un stockage bloqué ou plein ne casse pas le jeu, et le dit", () => {
    const blocked = {
      getItem: () => {
        throw new Error("bloqué");
      },
      setItem: () => {
        throw new Error("plein");
      },
    };
    expect(pendingGestures(blocked)).toEqual({});
    expect(addGesture(blocked, "goTo")).toBe(false);
    expect(gesturesSent(blocked, { goTo: 1 })).toBe(false);
    const storage = memory();
    expect(addGesture(storage, "goTo")).toBe(true);
    expect(gesturesSent(storage, { goTo: 1 })).toBe(true);
  });

  it("si l'appareil refuse d'écrire, le compte s'arrête au lieu de réessayer à chaque geste", () => {
    let tries = 0;
    const full = {
      getItem: () => null,
      setItem: () => {
        tries += 1;
        throw new Error("plein");
      },
    };
    countGesturesOn(full);
    noteGesture("goTo");
    noteGesture("goTo");
    expect(tries).toBe(1);
  });

  it("rien n'est compté tant que le jeu n'a pas de serveur (l'essai accéléré)", () => {
    const storage = memory();
    noteGesture("goTo");
    expect(storage.items.size).toBe(0);
    countGesturesOn(storage);
    noteGesture("goTo");
    expect(pendingGestures(storage)).toEqual({ goTo: 1 });
  });

  it("plusieurs gestes d'un coup : une seule écriture ; aucun : rien", () => {
    const storage = memory();
    let writes = 0;
    const counted = {
      getItem: storage.getItem,
      setItem: (key: string, value: string) => {
        writes += 1;
        storage.setItem(key, value);
      },
    };
    countGesturesOn(counted);
    noteGesture("stockNewSeen", 3);
    noteGesture("stockNewSeen", 0);
    expect(pendingGestures(storage)).toEqual({ stockNewSeen: 3 });
    expect(writes).toBe(1);
  });
});
