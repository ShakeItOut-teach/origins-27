import { describe, expect, it } from "vitest";
import { UNLOCKS } from "@o27/data";
import { isVisible } from "./unlock";
import {
  ARRANGE_OPENS_WITH,
  TABLE_OPENS_WITH,
  cellParts,
  CELL_VIEW_KEY,
  SLIDE_LOOK_DEFAULT,
  SLIDE_LOOK_KEY,
  readCellView,
  readSlideLook,
  saveCellView,
  saveSlideLook,
  withWash,
} from "./slideLook";

/** Un stockage en mémoire, qui peut aussi refuser d'écrire ou de lire. */
function shelf(items: Record<string, string> = {}, refuse = false) {
  const map = new Map(Object.entries(items));
  return {
    map,
    getItem: (key: string): string | null => {
      if (refuse) throw new Error("bloqué");
      return map.get(key) ?? null;
    },
    setItem: (key: string, value: string): void => {
      if (refuse) throw new Error("plein");
      map.set(key, value);
    },
  };
}

describe("les choix de la lame sur l'appareil (règle F-19)", () => {
  it("les clés ont un nom versionné", () => {
    expect(SLIDE_LOOK_KEY).toMatch(/^o27\.[a-z-]+\.v\d+$/);
    expect(CELL_VIEW_KEY).toMatch(/^o27\.[a-z-]+\.v\d+$/);
  });

  it("absents : les choix de départ", () => {
    expect(readSlideLook(shelf())).toEqual(SLIDE_LOOK_DEFAULT);
    expect(readCellView(shelf())).toBe("world");
  });

  it("abîmés : les choix de départ, sans rien casser", () => {
    for (const bad of ["{", "null", "[]", "12", '"lame"']) {
      expect(readSlideLook(shelf({ [SLIDE_LOOK_KEY]: bad }))).toEqual(SLIDE_LOOK_DEFAULT);
    }
    expect(readCellView(shelf({ [CELL_VIEW_KEY]: "salon" }))).toBe("world");
  });

  it("à moitié abîmés : ce qui est juste demeure, le reste est oublié", () => {
    const saved = JSON.stringify({
      layout: { wall: 3, golem: 4, cilia: "deux" },
      wash: { wall: "madder", cilia: "fuchsia", dragon: "cobalt" },
      stain: "acide",
    });
    expect(readSlideLook(shelf({ [SLIDE_LOOK_KEY]: saved }))).toEqual({
      layout: { wall: 3 },
      wash: { wall: "madder" },
      stain: "plain",
    });
  });

  it("gardés puis relus à l'identique", () => {
    const storage = shelf();
    const look = {
      layout: { wall: 7 },
      wash: { cilia: "cobalt" as const },
      stain: "gram" as const,
    };
    expect(saveSlideLook(storage, look)).toBe(true);
    expect(readSlideLook(storage)).toEqual(look);
    expect(saveCellView(storage, "table")).toBe(true);
    expect(readCellView(storage)).toBe("table");
  });

  it("un appareil qui refuse : rien ne casse, le choix n'est pas gardé", () => {
    const storage = shelf({}, true);
    expect(readSlideLook(storage)).toEqual(SLIDE_LOOK_DEFAULT);
    expect(readCellView(storage)).toBe("world");
    expect(saveSlideLook(storage, SLIDE_LOOK_DEFAULT)).toBe(false);
    expect(saveCellView(storage, "table")).toBe(false);
  });

  it("le lavis d'origine efface la couleur choisie", () => {
    const tinted = withWash(SLIDE_LOOK_DEFAULT, "wall", "ochre");
    expect(tinted.wash).toEqual({ wall: "ochre" });
    expect(withWash(tinted, "wall", null).wash).toEqual({});
  });
});

describe("ce que montre l'onglet Cellule (ADR 0134)", () => {
  it("Arranger vient un palier après la lame, la bascule Lame / Tableau avec la file des chantiers", () => {
    const slide = UNLOCKS.find((unlock) => unlock.ui.includes("buildSlots"))?.tier ?? 0;
    expect(slide).toBe(1);
    expect(isVisible(ARRANGE_OPENS_WITH, slide)).toBe(false);
    expect(isVisible(ARRANGE_OPENS_WITH, slide + 1)).toBe(true);
    expect(isVisible(TABLE_OPENS_WITH, 3)).toBe(false);
    expect(isVisible(TABLE_OPENS_WITH, 4)).toBe(true);
  });

  it("la bascule et le tableau n'existent qu'une fois débloqués, la Cellule ouverte", () => {
    expect(cellParts(true, false, "table")).toEqual({ switch: false, table: false, slide: true });
    expect(cellParts(true, true, "world")).toEqual({ switch: true, table: false, slide: true });
    expect(cellParts(true, true, "table")).toEqual({ switch: true, table: true, slide: false });
    // Ailleurs : ni bascule, ni tableau, la lame cachée (la cellule y garde sa place).
    expect(cellParts(false, true, "table")).toEqual({ switch: false, table: false, slide: false });
  });
});
