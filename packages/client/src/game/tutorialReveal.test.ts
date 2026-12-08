import { describe, expect, it } from "vitest";
import { SHEET, revealInSheet } from "./tutorialReveal";
import type { Revealable } from "./tutorialReveal";

/** La fiche de l'essai : de 400 à 800 px du haut de l'écran. */
const SHEET_BOX = { top: 400, bottom: 800 };

/** Un élément pour l'essai : sa place, dans une fiche ou non, et les défilements demandés. */
function element(
  top: number,
  inSheet = true,
): Revealable & { readonly scrolls: ScrollIntoViewOptions[] } {
  const scrolls: ScrollIntoViewOptions[] = [];
  return {
    scrolls,
    closest: (selector) =>
      inSheet && selector === SHEET ? { getBoundingClientRect: () => SHEET_BOX } : null,
    getBoundingClientRect: () => ({ top, bottom: top + 48 }),
    scrollIntoView: (options) => {
      scrolls.push(options);
    },
  };
}

describe("ramener dans la vue de sa fiche ce que montre un tuto", () => {
  it("un bouton sous le bord de la fiche est ramené au milieu de la fiche", () => {
    const button = element(900);
    expect(revealInSheet(button, new WeakSet())).toBe(true);
    expect(button.scrolls).toEqual([{ block: "center" }]);
  });

  it("un bouton déjà entièrement visible : rien ne bouge", () => {
    const button = element(600);
    expect(revealInSheet(button, new WeakSet())).toBe(false);
    expect(button.scrolls).toHaveLength(0);
  });

  it("un bouton coupé par le bord est ramené", () => {
    const button = element(780);
    expect(revealInSheet(button, new WeakSet())).toBe(true);
  });

  it("une seule fois par élément : le joueur garde la main pour faire défiler", () => {
    const button = element(900);
    const done = new WeakSet();
    revealInSheet(button, done);
    expect(revealInSheet(button, done)).toBe(false);
    expect(button.scrolls).toHaveLength(1);
  });

  it("hors d'une fiche, rien ne bouge", () => {
    const tab = element(900, false);
    expect(revealInSheet(tab, new WeakSet())).toBe(false);
    expect(tab.scrolls).toHaveLength(0);
  });
});
