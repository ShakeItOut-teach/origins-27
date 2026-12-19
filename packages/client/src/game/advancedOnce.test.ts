import { describe, expect, it } from "vitest";
import { ADVANCED_SEEN_KEY, advancedMayOpen, advancedSeen, markAdvancedSeen } from "./advancedOnce";
import type { AdvancedScreen } from "./advancedOnce";

/** Le chemin ordinaire au bout, et rien d'autre à l'écran. */
const FREE: AdvancedScreen = {
  pathDone: true,
  news: false,
  sheet: false,
  choosing: false,
  tutorial: false,
};

/** Un appareil en mémoire ; `refuse` : il ne lit ni n'écrit rien (stockage bloqué). */
function device(start: Record<string, string> = {}, refuse = false) {
  const items = new Map(Object.entries(start));
  return {
    items,
    getItem: (key: string) => {
      if (refuse) throw new Error("bloqué");
      return items.get(key) ?? null;
    },
    setItem: (key: string, value: string) => {
      if (refuse) throw new Error("plein");
      items.set(key, value);
    },
  };
}

describe("« Aller plus loin » ne se pose jamais sur une autre fenêtre (G-18)", () => {
  it("s'ouvre au bout du chemin ordinaire, l'écran libre", () => {
    expect(advancedMayOpen(FREE)).toBe(true);
    expect(advancedMayOpen({ ...FREE, pathDone: false })).toBe(false);
  });

  it("attend que se ferme « Choisissez ce qu'elle devient » (la capture du gardien)", () => {
    expect(advancedMayOpen({ ...FREE, choosing: true })).toBe(false);
  });

  it("attend aussi une fiche, une fenêtre, une carte du retour ou un tuto en cours", () => {
    expect(advancedMayOpen({ ...FREE, sheet: true })).toBe(false);
    expect(advancedMayOpen({ ...FREE, news: true })).toBe(false);
    expect(advancedMayOpen({ ...FREE, tutorial: true })).toBe(false);
  });
});

describe("« Aller plus loin » montrée une seule fois sur l'appareil (règle F-19)", () => {
  it("retenue une fois montrée", () => {
    const shelf = device();
    expect(advancedSeen(shelf)).toBe(false);
    markAdvancedSeen(shelf);
    expect(advancedSeen(shelf)).toBe(true);
    expect(shelf.items.has(ADVANCED_SEEN_KEY)).toBe(true);
  });

  it("la marque d'avant (un instant écrit en chiffres) compte encore", () => {
    expect(advancedSeen(device({ [ADVANCED_SEEN_KEY]: "1766000000000" }))).toBe(true);
  });

  it("sans appareil, ou un appareil qui refuse : rien ne s'impose, rien ne casse", () => {
    expect(advancedSeen(null)).toBe(true);
    const refusing = device({}, true);
    expect(advancedSeen(refusing)).toBe(true);
    expect(() => {
      markAdvancedSeen(refusing);
    }).not.toThrow();
    expect(() => {
      markAdvancedSeen(null);
    }).not.toThrow();
  });
});
