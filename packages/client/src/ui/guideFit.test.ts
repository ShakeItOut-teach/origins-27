import { afterEach, expect, it, vi } from "vitest";
import { declared } from "../game/sheetRules";
import { readSheet } from "../game/tokenSheet.fixture";
import { fitLine } from "./guideFit";

const LINE_PX = 20;

function phrase(lines: number) {
  const names = new Set<string>();
  const classList = {
    remove: (name: string) => names.delete(name),
    toggle: (name: string, on: boolean) => (on ? names.add(name) : names.delete(name)),
  };
  vi.stubGlobal("getComputedStyle", () => ({ lineHeight: `${String(LINE_PX)}px` }));
  const line = { classList, offsetHeight: lines * LINE_PX };
  return {
    names,
    line,
    measure: () => {
      fitLine()(line as unknown as HTMLElement);
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it("une phrase de trois lignes, sur un appareil à la police large, se serre ; à deux lignes, non", () => {
  const wide = phrase(3);
  wide.measure();
  expect([...wide.names]).toEqual(["is-tight"]);
  const usual = phrase(2);
  usual.measure();
  expect([...usual.names]).toEqual([]);
});

it("la phrase suivante repart de sa taille normale", () => {
  const next = phrase(3);
  next.measure();
  next.line.offsetHeight = LINE_PX;
  next.measure();
  expect([...next.names]).toEqual([]);
});

it("serrée, elle prend la petite taille du texte", () => {
  const css = readSheet("../ui/Guide.css");
  expect(declared(css, ".guide p.is-tight", "font-size")).toBe("var(--font-size-2)");
});

it("la mesure se refait à chaque affichage : la fonction rendue est neuve", () => {
  expect(fitLine()).not.toBe(fitLine());
});
