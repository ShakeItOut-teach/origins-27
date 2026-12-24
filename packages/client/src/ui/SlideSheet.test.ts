import { describe, expect, it } from "vitest";
import { SLIDE_SIZE, UNIT_MOST } from "../game/slideLayout";
import { MARK_PX } from "../game/slideMarks";
import { declared } from "../game/sheetRules";

/** Les feuilles telles qu'elles sont écrites (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const sheet = (name: string): string =>
  disk.readFileSync(new URL(`./${name}`, import.meta.url), "utf8");

describe("une lame cachée ne bouge plus (règle F-16)", () => {
  it("ailleurs, les organites et l'anneau du prochain pas s'arrêtent", () => {
    expect(
      declared(
        sheet("Slide.css"),
        ".slide.is-away .slide-organelle *, .slide.is-away .slide-organelle::before",
        "animation-play-state",
      ),
    ).toBe("paused");
  });

  it("la cellule en petit : l'anneau du Noyau caché s'arrête aussi", () => {
    expect(
      declared(sheet("CellSlots.css"), ".lens.is-aside .cell-core::before", "animation-play-state"),
    ).toBe("paused");
  });

  it("le contour du focus est celui de la charte, jamais redéfini par une feuille de la Cellule", () => {
    for (const name of [
      "CellSlots.css",
      "SlideLayer.css",
      "BuildQueue.css",
      "QueueSheet.css",
      "SlideTools.css",
      "NextStep.css",
    ]) {
      expect(sheet(name), name).not.toContain(":focus-visible");
    }
  });

  it("l'anneau du prochain pas reste dans la case de l'organite visé (F-10)", () => {
    expect(declared(sheet("SlotMarks.css"), ".slot-aimed::before", "inset")).toBe("0");
  });

  it("les couches de la lame sont des jetons, jamais un chiffre (F-08)", () => {
    expect(sheet("SlideLayer.css")).not.toMatch(/z-index:\s*\d/);
  });
});

/** Les jetons de la charte (theme/tokens.css), en pixels : un jeton qui change change les boîtes. */
const TOKENS = sheet("../theme/tokens.css");
function tokenPx(name: string): number {
  const found = /^([\d.]+)px$/.exec(declared(TOKENS, ":root", name) ?? "");
  if (found === null) throw new Error(`${name} : pas une longueur en pixels dans tokens.css`);
  return Number(found[1]);
}

describe("la plaque libre (ADR 0182)", () => {
  it("la feuille et le calcul mesurent l'organite pareil, avec le même plafond (ADR 0179)", () => {
    const slide = sheet("Slide.css");
    expect(declared(slide, ".slide-field", "--slide-size")).toBe(String(SLIDE_SIZE));
    expect(declared(slide, ".slide-field", "--slide-unit")).toBe(
      "min(100cqmin / var(--slide-size), var(--slide-unit-most))",
    );
    expect(declared(slide, ".slide-field", "--slide-unit-most")).toBe("calc(2 * var(--touch))");
    expect(UNIT_MOST).toBe(2 * tokenPx("--touch"));
    expect(declared(slide, ".slide-field", "container-type")).toBe("size");
    const where = ".slide-organelle, .slide-landing";
    const layer = sheet("SlideLayer.css");
    expect(declared(layer, where, "left")).toBe("calc(var(--x) * (100% - var(--slide-unit)))");
    expect(declared(layer, where, "top")).toBe("calc(var(--y) * (100% - var(--slide-unit)))");
    expect(declared(layer, where, "width")).toBe("var(--slide-unit)");
  });

  it("la taille du minuteur, dans le calcul, est celle des jetons de la charte", () => {
    const type = tokenPx("--font-size-2");
    const timer = sheet("SlideTimer.css");
    expect(declared(timer, ".slide-timer", "font-size")).toBe("var(--font-size-2)");
    expect(declared(timer, ".slide-timer", "padding")).toBe("var(--space-1) var(--space-2)");
    expect(MARK_PX.digit).toBeCloseTo(type * 0.6);
    expect(MARK_PX.pad).toBe(tokenPx("--space-2"));
    expect(MARK_PX.timer).toBe(type + 2 * tokenPx("--space-1") + 2 * MARK_PX.edge);
    expect(MARK_PX.core).toBe(tokenPx("--touch") / 2);
  });
});

describe("le niveau sur la lame", () => {
  it("le niveau perd sa pastille : un chiffre détouré, d'un trait net, sans halo (G-06, G-30)", () => {
    const marks = sheet("SlotMarks.css");
    expect(declared(marks, ".slot-mark:not(.slot-mark-level)", "border")).toBe("var(--line)");
    expect(declared(marks, ".slot-mark:not(.slot-mark-level)", "background")).toBe("var(--panel)");
    expect(declared(marks, ".slot-mark-level", "-webkit-text-stroke")).toBe("var(--detour)");
    expect(declared(marks, ".slot-mark-level", "paint-order")).toBe("stroke fill");
    expect(marks).not.toMatch(/text-shadow|drop-shadow|blur/);
  });
});
