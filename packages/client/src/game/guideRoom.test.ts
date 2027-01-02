import { afterEach, describe, expect, it, vi } from "vitest";
import { WEIGHT } from "./guidePlace";
import { groundOf } from "./guideRoom";
import type { Span } from "./tutorialReveal";

const TAB: Span = { left: 125, top: 752, right: 250, bottom: 812 };
const TICKS: Span = { left: 32, top: 716, right: 343, bottom: 724 };
const BAR: Span = { left: 0, top: 748, right: 375, bottom: 812 };

interface Look {
  readonly borderRadius?: string;
  readonly ticks?: Span;
  readonly bar?: Span;
  readonly width?: string;
}

function onScreen({ borderRadius = "12px", ticks = TICKS, bar, width = "52px" }: Look = {}) {
  const shown = (box: Span) => ({
    ...{ contains: () => false, parentElement: null },
    closest: (selector: string) => (bar === undefined || selector === ".veil" ? null : shown(bar)),
    checkVisibility: () => true,
    getBoundingClientRect: () => ({ ...box, width: box.right - box.left }),
  });
  vi.stubGlobal("NodeFilter", { SHOW_TEXT: 4 });
  vi.stubGlobal("window", { innerWidth: 375, innerHeight: 812 });
  vi.stubGlobal("getComputedStyle", () => ({ borderRadius, width }));
  vi.stubGlobal("document", {
    body: {
      querySelectorAll: (parts: string) =>
        parts.split(", ").includes(".hero-ticks") ? [shown(ticks)] : [],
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
    expect(onScreen().blocks).toEqual([{ box: TICKS, weight: WEIGHT.part }]);
  });

  it("un organite rond se dit rond, un onglet non", () => {
    expect([onScreen({ borderRadius: "50%" }).round, onScreen().round]).toEqual([true, false]);
  });

  it("une rangée qui passe sous la barre des onglets ne compte que jusqu'au haut de la barre", () => {
    const seen = (ticks: Span, bar = BAR) => onScreen({ ticks, bar }).blocks.map(({ box }) => box);
    const row = { left: 16, top: 700, right: 359, bottom: 790 };
    expect(seen(row)).toEqual([{ ...row, bottom: BAR.top }]);
    expect(seen({ ...row, top: 760 })).toEqual([]);
    const high = { ...BAR, top: 740, bottom: 780 };
    expect(seen({ ...row, top: 760 }, high)).toEqual([{ ...row, top: high.bottom }]);
    const beside = { left: 260, top: 700, right: 359, bottom: 790 };
    expect(seen(beside, { ...BAR, right: 255 })).toEqual([beside]);
  });

  it("sa taille se lit sur sa feuille : plus petite sous 360 px (ADR 0289)", () => {
    expect([onScreen().size, onScreen({ width: "40px" }).size]).toEqual([52, 40]);
  });
});
