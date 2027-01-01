import { describe, expect, it } from "vitest";
import { FIXED_BARS, SCROLLED, SHEET, revealTarget, screenRoom } from "./tutorialReveal";
import type { Revealable } from "./tutorialReveal";

/** La fiche de l'essai : de 400 à 800 px du haut de l'écran, qui en fait 812. */
const SHEET_BOX = { top: 400, bottom: 800 };
const SCREEN = (): { top: number; bottom: number } => ({ top: 0, bottom: 812 });

/**
 * Un élément pour l'essai : sa place (son haut, son bord gauche), dans une fiche, dans la page ou dans une barre qui ne
 * défile pas, et les défilements demandés.
 */
function element(
  top: number,
  place: "sheet" | "page" | "bar" | "row" | "scrolled" = "sheet",
  left = 100,
): Revealable & { readonly scrolls: ScrollIntoViewOptions[] } {
  const scrolls: ScrollIntoViewOptions[] = [];
  const parents = new Map([
    [SHEET, place === "sheet"],
    [SCROLLED, place === "scrolled"],
    [FIXED_BARS, place === "bar"],
    [".rival, .cut-row", place === "row"],
  ]);
  return {
    scrolls,
    closest: (selector) => {
      if (parents.get(selector) !== true) return null;
      const box = selector === SCROLLED ? { top: 400, bottom: 620 } : SHEET_BOX;
      return { getBoundingClientRect: () => box };
    },
    getBoundingClientRect: () => ({ top, bottom: top + 48, left, right: left + 200 }),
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

  it("un bouton caché sous le bas fixe de la fiche est ramené dans ce qui défile", () => {
    expect(revealTarget(element(600, "scrolled"), new WeakSet(), SCREEN)).toBe(true);
    expect(revealTarget(element(560, "scrolled"), new WeakSet(), SCREEN)).toBe(false);
  });

  it("une seule fois par élément : le joueur garde la main pour faire défiler", () => {
    const button = element(900);
    const done = new WeakSet();
    revealTarget(button, done, SCREEN);
    expect(revealTarget(button, done, SCREEN)).toBe(false);
    expect(button.scrolls).toHaveLength(1);
  });

  it("hors d'une fiche, plus bas que l'écran : la page défile jusqu'à lui, une fois (ADR 0092)", () => {
    const row = element(900, "page");
    const done = new WeakSet();
    expect(revealTarget(row, done, SCREEN)).toBe(true);
    expect(revealTarget(row, done, SCREEN)).toBe(false);
    expect(row.scrolls).toEqual([{ block: "center" }]);
  });

  it("hors d'une fiche, déjà à l'écran : rien ne bouge", () => {
    const tab = element(700, "page");
    expect(revealTarget(tab, new WeakSet(), SCREEN)).toBe(false);
    expect(tab.scrolls).toHaveLength(0);
  });
});

describe("la place laissée par l'en-tête et la barre des onglets (ADR 0092)", () => {
  const WIDE = { left: 0, right: 375 };
  const ROW = { top: 0, bottom: 0, left: 100, right: 300 };

  it("au téléphone : entre les compteurs en haut et les onglets en bas", () => {
    const bars = [
      { top: 0, bottom: 96, ...WIDE },
      { top: 480, bottom: 560, ...WIDE },
    ];
    expect(screenRoom(560, bars, ROW)).toEqual({ top: 96, bottom: 480 });
  });

  it("à l'ordinateur, la colonne des onglets, à gauche, ne réduit rien à côté d'elle", () => {
    const bars = [
      { top: 0, bottom: 100, left: 0, right: 1280 },
      { top: 80, bottom: 484, left: 24, right: 256 },
    ];
    const rubric = { top: 150, bottom: 202, left: 420, right: 480 };
    expect(screenRoom(900, bars, rubric)).toEqual({ top: 100, bottom: 900 });
    const shown = element(150, "page", 420);
    const room = (box: typeof rubric): { top: number; bottom: number } =>
      screenRoom(900, bars, box);
    expect(revealTarget(shown, new WeakSet(), room)).toBe(false);
    expect(shown.scrolls).toHaveLength(0);
  });

  it("une ligne cachée sous les onglets n'est pas visible : l'écran défile jusqu'à elle", () => {
    const row = element(482, "page");
    const bars = [{ top: 480, bottom: 560, ...WIDE }];
    expect(revealTarget(row, new WeakSet(), (box) => screenRoom(560, bars, box))).toBe(true);
    expect(row.scrolls).toEqual([{ block: "center" }]);
  });

  it("une ligne au ras des onglets : l'écran défile pour que son guide se voie", () => {
    const bars = [{ top: 480, bottom: 560, ...WIDE }];
    const room = (box: typeof ROW) => screenRoom(560, bars, box);
    const row = element(390, "row");
    expect(revealTarget(row, new WeakSet(), room)).toBe(true);
    expect(row.scrolls).toEqual([{ block: "center" }]);
    expect(revealTarget(element(389, "row"), new WeakSet(), room)).toBe(false);
    expect(revealTarget(element(390, "page"), new WeakSet(), room)).toBe(false);
  });

  it("un onglet rangé dans la barre des onglets n'est jamais caché par elle : rien ne défile", () => {
    const tab = element(751, "bar");
    const bars = [{ top: 748, bottom: 812, ...WIDE }];
    expect(revealTarget(tab, new WeakSet(), (box) => screenRoom(812, bars, box))).toBe(false);
    expect(tab.scrolls).toHaveLength(0);
  });
});

describe("les barres qui ne défilent pas (ADR 0130)", () => {
  it("l'en-tête, la rangée des pages d'un onglet et la barre des onglets", () => {
    const bars = FIXED_BARS.split(",").map((bar) => bar.trim());
    expect(bars).toEqual([".counters", ".page-tabs", ".tabbar"]);
  });
});
