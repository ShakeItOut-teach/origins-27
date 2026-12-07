import { afterEach, describe, expect, it, vi } from "vitest";
import { countGesturesOn, pendingGestures } from "./gestures";
import { noteMove, onTabChange, openTab } from "./noteMove";

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

afterEach(() => {
  countGesturesOn(null);
  noteMove({ place: { tab: "cell", rubric: null }, gestures: [] });
});

describe("un pas d'un onglet à l'autre", () => {
  it("ses gestes sont comptés", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    noteMove({ place: { tab: "map", rubric: null }, gestures: ["tabMap"] });
    expect(pendingGestures(shelf)).toEqual({ tabMap: 1 });
  });

  it("l'onglet ouvert est retenu, et le changement prévient la musique une fois", () => {
    const heard = vi.fn();
    const stop = onTabChange(heard);
    noteMove({ place: { tab: "map", rubric: null }, gestures: [] });
    noteMove({ place: { tab: "map", rubric: null }, gestures: [] });
    expect(openTab()).toBe("map");
    expect(heard).toHaveBeenCalledTimes(1);
    stop();
    noteMove({ place: { tab: "cell", rubric: null }, gestures: [] });
    expect(heard).toHaveBeenCalledTimes(1);
  });
});
