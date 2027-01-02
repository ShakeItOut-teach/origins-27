import { afterEach, expect, it, vi } from "vitest";
import { fitLine } from "./guideFit";
import { declared } from "./sheetRules";
import { readSheet } from "./tokenSheet.fixture";

const LINE_PX = 20;

function phrase(lines: number) {
  const names = new Set<string>();
  const classList = {
    remove: (name: string) => names.delete(name),
    toggle: (name: string, on: boolean) => (on ? names.add(name) : names.delete(name)),
  };
  vi.stubGlobal("getComputedStyle", () => ({ lineHeight: `${String(LINE_PX)}px` }));
  const line = {
    classList,
    lines,
    get offsetHeight() {
      return (names.size > 0 ? Math.min(this.lines, 2) : this.lines) * LINE_PX;
    },
  };
  const shrinks = (): boolean => {
    fitLine()(line as unknown as HTMLElement);
    return names.size > 0;
  };
  return { line, shrinks };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it("une phrase de trois lignes se serre et le reste à chaque affichage ; à deux lignes, non", () => {
  const wide = phrase(3);
  expect([wide.shrinks(), wide.shrinks(), wide.shrinks()]).toEqual([true, true, true]);
  expect(phrase(2).shrinks()).toBe(false);
});

it("la phrase suivante repart de sa taille normale", () => {
  const next = phrase(3);
  expect(next.shrinks()).toBe(true);
  next.line.lines = 1;
  expect(next.shrinks()).toBe(false);
});

it("serrée, elle prend la petite taille du texte", () => {
  const css = readSheet("../ui/Guide.css");
  expect(declared(css, ".guide p.is-tight", "font-size")).toBe("var(--font-size-2)");
});
