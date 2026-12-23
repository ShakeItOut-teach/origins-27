import { describe, expect, it } from "vitest";
import { WINDOW_SELECTOR, nextPhase, pageCovered, panelOpen, screenBusy } from "./screenBusy";

/** Un écran de test : il ne connaît que les sélecteurs qu'on lui donne. */
function screen(present: readonly string[], hidden = false) {
  return {
    hidden,
    querySelector: (selector: string) =>
      selector.split(",").some((one) => present.includes(one.trim())) ? ({} as Element) : null,
  };
}

describe("une fenêtre à la fois (G-18) : l'annonce de l'APEX attend son tour", () => {
  it("toute fenêtre ou fiche (son voile), tout bandeau, la carte « À savoir » occupent l'écran", () => {
    expect(WINDOW_SELECTOR.split(",").map((one) => one.trim())).toEqual([
      ".veil",
      ".loss",
      "[data-tuto-know]",
    ]);
    expect(screenBusy(screen([".veil"]))).toBe(true);
    expect(screenBusy(screen([".loss"]))).toBe(true);
    expect(screenBusy(screen(["[data-tuto-know]"]))).toBe(true);
    expect(screenBusy(screen([]))).toBe(false);
  });

  it("une fenêtre, une fiche, la carte « À savoir » ou une page cachée couvrent ; un bandeau, non", () => {
    expect(pageCovered(screen([".veil"]))).toBe(true);
    expect(pageCovered(screen(["[data-tuto-know]"]))).toBe(true);
    expect(pageCovered(screen([".loss"]))).toBe(false);
    expect(pageCovered(screen([]))).toBe(false);
    expect(pageCovered(screen([], true))).toBe(true);
  });

  it("une annonce due attend que l'écran soit libre, puis se montre et y reste", () => {
    expect(nextPhase("due", true)).toBe("due");
    expect(nextPhase("due", false)).toBe("shown");
    expect(nextPhase("shown", true)).toBe("shown");
    expect(nextPhase("idle", false)).toBe("idle");
  });

  it("un petit menu ouvert (le noyau, la carte) occupe l'écran et le couvre : rien ne s'ouvre dessous", () => {
    expect(screenBusy(screen(['[role="menu"]']))).toBe(true);
    expect(pageCovered(screen(['[role="menu"]']))).toBe(true);
  });

  it("une fiche demandée, pas encore arrivée, occupe l'écran : aucune annonce ne passe devant", () => {
    expect(screenBusy(screen(["[data-sheet-wait]"]))).toBe(true);
  });

  it("un bandeau occupe l'écran pour une annonce, pas pour la carte d'un combat", () => {
    for (const banner of [".loss", "[data-tuto-know]"]) {
      expect(screenBusy(screen([banner])), banner).toBe(true);
      expect(panelOpen(screen([banner])), banner).toBe(false);
    }
  });
});
