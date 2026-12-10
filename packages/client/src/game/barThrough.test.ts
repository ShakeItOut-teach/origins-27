import { describe, expect, it } from "vitest";
import { barToucher, throughBar } from "./barThrough";
import type { BarBox } from "./barThrough";

const BAR: BarBox = { top: 0, bottom: 44, left: 0, right: 375 };

/** Un élément de la page : sur une planche ou non. */
function element(onPlate: boolean) {
  return { closest: (selector: string) => (onPlate && selector === ".lens" ? {} : null) };
}

describe("la barre des compteurs se traverse (ADR 0091)", () => {
  it("un toucher sous la barre, sur une planche, la traverse", () => {
    expect(throughBar(100, 20, BAR, true)).toBe(true);
  });

  it("un toucher plus bas que la barre ne la traverse pas", () => {
    expect(throughBar(100, 44, BAR, true)).toBe(false);
    expect(throughBar(100, 300, BAR, true)).toBe(false);
  });

  it("un toucher hors d'une planche (un bouton du haut) n'est pas compté", () => {
    expect(throughBar(100, 20, BAR, false)).toBe(false);
  });

  it("chaque toucher qui la traverse est compté, une fois", () => {
    let counted = 0;
    const touch = barToucher(
      () => BAR,
      () => {
        counted += 1;
      },
    );
    touch({ clientX: 120, clientY: 30, target: element(true) as unknown as EventTarget });
    touch({ clientX: 120, clientY: 300, target: element(true) as unknown as EventTarget });
    touch({ clientX: 120, clientY: 30, target: element(false) as unknown as EventTarget });
    touch({ clientX: 120, clientY: 30, target: null });
    expect(counted).toBe(1);
  });

  it("sans barre à l'écran, rien n'est compté", () => {
    let counted = 0;
    const touch = barToucher(
      () => null,
      () => {
        counted += 1;
      },
    );
    touch({ clientX: 120, clientY: 30, target: element(true) as unknown as EventTarget });
    expect(counted).toBe(0);
  });
});
