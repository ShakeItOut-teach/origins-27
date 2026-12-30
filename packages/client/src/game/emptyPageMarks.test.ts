import { afterEach, describe, expect, it } from "vitest";
import { EMPTY_PAGE_MARKS_KEY } from "./emptyPageKeys";
import { noteEmptyPages } from "./emptyPageMarks";
import { countGesturesOn, pendingGestures } from "./gestures";

function shelfWith(marks: string | null, isFull = false) {
  const kept = new Map<string, string>(marks === null ? [] : [[EMPTY_PAGE_MARKS_KEY, marks]]);
  const shelf = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (isFull) throw new Error("plein");
      kept.set(key, value);
    },
  };
  countGesturesOn(shelf);
  return shelf;
}

afterEach(() => {
  countGesturesOn(null);
});

describe("les pages vides, comptées à l'ouverture suivante (C-17)", () => {
  it("les marques deviennent des gestes, une seule fois", () => {
    const shelf = shelfWith("rmmr");
    noteEmptyPages(shelf);
    noteEmptyPages(shelf);
    expect(pendingGestures(shelf)).toEqual({ emptyReload: 2, emptyShown: 2 });
  });

  it.each([
    ["absentes", null, {}],
    ["abîmées", "{\u0000}x", {}],
    ["en trop grand nombre", "m".repeat(5000), { emptyShown: 100 }],
  ])("marques %s : rien ne casse", (_, marks, counted) => {
    const shelf = shelfWith(marks);
    noteEmptyPages(shelf);
    expect(pendingGestures(shelf)).toEqual(counted);
  });

  it("appareil plein ou refusé : rien n'est compté, rien ne casse", () => {
    const shelf = shelfWith("r", true);
    noteEmptyPages(shelf);
    noteEmptyPages(null);
    expect(pendingGestures(shelf)).toEqual({});
  });
});
