import { afterEach, describe, expect, it, vi } from "vitest";
import { WEIGHT } from "./guidePlace";
import { groundOf } from "./guideRoom";
import type { Span } from "./tutorialReveal";

const TAB: Span = { left: 125, top: 752, right: 250, bottom: 812 };
const TICKS: Span = { left: 32, top: 716, right: 343, bottom: 724 };

function onScreen(borderRadius: string, width = "52px") {
  const shown = (box: Span) => ({
    ...{ contains: () => false, closest: () => null, parentElement: null },
    checkVisibility: () => true,
    getBoundingClientRect: () => ({ ...box, width: box.right - box.left }),
  });
  vi.stubGlobal("NodeFilter", { SHOW_TEXT: 4 });
  vi.stubGlobal("window", { innerWidth: 375, innerHeight: 812 });
  vi.stubGlobal("getComputedStyle", () => ({ borderRadius, width }));
  vi.stubGlobal("document", {
    body: {
      querySelectorAll: (parts: string) =>
        parts.split(", ").includes(".hero-ticks") ? [shown(TICKS)] : [],
    },
    querySelectorAll: () => [],
    createRange: () => ({}),
    createTreeWalker: () => ({ nextNode: () => null }),
  });
  return groundOf(shown(TAB) as unknown as Element);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ce que la petite cellule voit autour d'elle (ADR 0283, point 9)", () => {
  it("les crans du coffre légendaire sont une jauge que la petite cellule évite", () => {
    expect(onScreen("12px").blocks).toEqual([{ box: TICKS, weight: WEIGHT.part }]);
  });

  it("un organite rond se dit rond, un onglet non", () => {
    expect([onScreen("50%").round, onScreen("12px").round]).toEqual([true, false]);
  });

  it("sa taille se lit sur sa feuille : plus petite sous 360 px (ADR 0289)", () => {
    expect([onScreen("12px").size, onScreen("12px", "40px").size]).toEqual([52, 40]);
  });
});
