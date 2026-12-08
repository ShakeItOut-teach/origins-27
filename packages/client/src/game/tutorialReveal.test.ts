import { describe, expect, it } from "vitest";
import { SHEET, revealInSheet } from "./tutorialReveal";
import type { Revealable } from "./tutorialReveal";

/** Un élément pour l'essai : dans une fiche ou non, et le compte des défilements demandés. */
function element(inSheet: boolean): Revealable & { scrolls: ScrollIntoViewOptions[] } {
  const scrolls: ScrollIntoViewOptions[] = [];
  return {
    scrolls,
    closest: (selector) => (inSheet && selector === SHEET ? {} : null),
    scrollIntoView: (options) => {
      scrolls.push(options);
    },
  };
}

describe("ramener dans la vue de sa fiche ce que montre un tuto", () => {
  it("un bouton dans une fiche est ramené au milieu de la fiche", () => {
    const button = element(true);
    expect(revealInSheet(button, new WeakSet())).toBe(true);
    expect(button.scrolls).toEqual([{ block: "center" }]);
  });

  it("une seule fois par élément : le joueur garde la main pour faire défiler", () => {
    const button = element(true);
    const done = new WeakSet();
    revealInSheet(button, done);
    expect(revealInSheet(button, done)).toBe(false);
    expect(button.scrolls).toHaveLength(1);
  });

  it("hors d'une fiche, rien ne bouge", () => {
    const tab = element(false);
    expect(revealInSheet(tab, new WeakSet())).toBe(false);
    expect(tab.scrolls).toHaveLength(0);
  });
});
