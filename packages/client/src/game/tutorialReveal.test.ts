import { describe, expect, it } from "vitest";
import { SHEET, revealTarget, screenRoom } from "./tutorialReveal";
import type { Revealable } from "./tutorialReveal";

/** La fiche de l'essai : de 400 à 800 px du haut de l'écran, qui en fait 812. */
const SHEET_BOX = { top: 400, bottom: 800 };
const SCREEN = { top: 0, bottom: 812 };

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

describe("ramener dans la vue de sa fiche, ou de l'écran, ce que montre un tuto", () => {
  it("un bouton sous le bord de la fiche est ramené au milieu de la fiche", () => {
    const button = element(900);
    expect(revealTarget(button, new WeakSet(), SCREEN)).toBe(true);
    expect(button.scrolls).toEqual([{ block: "center" }]);
  });

  it("un bouton déjà entièrement visible : rien ne bouge", () => {
    const button = element(600);
    expect(revealTarget(button, new WeakSet(), SCREEN)).toBe(false);
    expect(button.scrolls).toHaveLength(0);
  });

  it("un bouton coupé par le bord est ramené", () => {
    const button = element(780);
    expect(revealTarget(button, new WeakSet(), SCREEN)).toBe(true);
  });

  it("une seule fois par élément : le joueur garde la main pour faire défiler", () => {
    const button = element(900);
    const done = new WeakSet();
    revealTarget(button, done, SCREEN);
    expect(revealTarget(button, done, SCREEN)).toBe(false);
    expect(button.scrolls).toHaveLength(1);
  });

  it("hors d'une fiche, plus bas que l'écran : la page défile jusqu'à lui, une fois (ADR 0092)", () => {
    const row = element(900, false);
    const done = new WeakSet();
    expect(revealTarget(row, done, SCREEN)).toBe(true);
    expect(revealTarget(row, done, SCREEN)).toBe(false);
    expect(row.scrolls).toEqual([{ block: "center" }]);
  });

  it("hors d'une fiche, déjà à l'écran : rien ne bouge", () => {
    const tab = element(700, false);
    expect(revealTarget(tab, new WeakSet(), SCREEN)).toBe(false);
    expect(tab.scrolls).toHaveLength(0);
  });
});

describe("la place laissée par l'en-tête et la barre des onglets (ADR 0092)", () => {
  it("au téléphone : entre les compteurs en haut et les onglets en bas", () => {
    const bars = [
      { top: 0, bottom: 96 },
      { top: 480, bottom: 560 },
    ];
    expect(screenRoom(560, bars)).toEqual({ top: 96, bottom: 480 });
  });

  it("une colonne d'onglets haute comme l'écran ne réduit rien", () => {
    expect(screenRoom(800, [{ top: 0, bottom: 800 }])).toEqual({ top: 0, bottom: 800 });
  });

  it("une ligne cachée sous les onglets n'est pas visible : l'écran défile jusqu'à elle", () => {
    const row = element(482, false);
    const room = screenRoom(560, [{ top: 480, bottom: 560 }]);
    expect(revealTarget(row, new WeakSet(), room)).toBe(true);
    expect(row.scrolls).toEqual([{ block: "center" }]);
  });
});
