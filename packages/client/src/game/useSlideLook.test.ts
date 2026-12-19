import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CELL_VIEW_KEY, SLIDE_LOOK_DEFAULT, SLIDE_LOOK_KEY } from "./slideLook";
import type { CellView, SlideLook } from "./slideLook";
import { useCellView, useSlideLook } from "./useSlideLook";

/** Un appareil en mémoire ; `refuse` : il n'écrit rien (navigation privée, stockage plein). */
function device(start: Record<string, string> = {}, refuse = false) {
  const items = new Map(Object.entries(start));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (refuse) throw new Error("plein");
      items.set(key, value);
    },
    removeItem: (key: string) => items.delete(key),
  };
}

/** Le hook dans un rendu : ce qu'il lit, puis ce qu'il montre après un changement. */
function seen<T>(hook: () => readonly [T, (next: T) => void], next: T): T[] {
  const values: T[] = [];
  const Probe = () => {
    const [value, change] = hook();
    values.push(value);
    if (values.length === 1) change(next);
    return null;
  };
  renderToStaticMarkup(createElement(Probe));
  return values;
}

const ARRANGED: SlideLook = {
  layout: { cilia: 0 },
  wash: { mitochondrion: "cobalt" },
  stain: "eosin",
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("les choix de la lame gardés sur l'appareil (ADR 0134, règle F-19)", () => {
  it("la lame : lue de l'appareil, puis changée et gardée", () => {
    const shelf = device({ [SLIDE_LOOK_KEY]: JSON.stringify({ ...ARRANGED, stain: "gram" }) });
    vi.stubGlobal("window", { localStorage: shelf });
    const values = seen(useSlideLook, ARRANGED);
    expect(values[0]?.stain).toBe("gram");
    expect(values.at(-1)).toEqual(ARRANGED);
    expect(JSON.parse(shelf.items.get(SLIDE_LOOK_KEY) ?? "null")).toEqual(ARRANGED);
  });

  it("la vue : lue de l'appareil, puis changée et gardée", () => {
    const shelf = device({ [CELL_VIEW_KEY]: "table" });
    vi.stubGlobal("window", { localStorage: shelf });
    const values = seen<CellView>(useCellView, "world");
    expect(values).toEqual(["table", "world"]);
    expect(shelf.items.get(CELL_VIEW_KEY)).toBe("world");
  });

  it("sans appareil, ou un appareil qui refuse : la lame d'origine, le choix tenu le temps de l'ouverture", () => {
    vi.stubGlobal("window", undefined);
    expect(seen(useSlideLook, ARRANGED)).toEqual([SLIDE_LOOK_DEFAULT, ARRANGED]);
    expect(seen<CellView>(useCellView, "table")).toEqual(["world", "table"]);
    const refusing = device({}, true);
    vi.stubGlobal("window", { localStorage: refusing });
    expect(seen(useSlideLook, ARRANGED).at(-1)).toEqual(ARRANGED);
    expect(seen<CellView>(useCellView, "table").at(-1)).toBe("table");
    expect(refusing.items.size).toBe(0);
  });
});
