import { describe, expect, it } from "vitest";
import { UNLOCKS } from "@o27/data";
import { isVisible } from "./unlock";
import {
  ARRANGE_OPENS_WITH,
  TABLE_OPENS_WITH,
  cellParts,
  STAINS,
  stainOf,
  CELL_VIEW_KEY,
  SLIDE_LOOK_DEFAULT,
  OLD_LOOK_KEY,
  SLIDE_LOOK_KEY,
  readCellView,
  readSlideLook,
  saveCellView,
  SLIDE_TIP_KEY,
  readSlideTip,
  saveSlideLook,
  saveSlideTip,
  tipPending,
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
      layout: {
        wall: { x: 0.31, y: 0.04 },
        golem: { x: 0, y: 0 },
        cilia: "deux",
        golgi: { x: 7, y: 0 },
      },
      wash: { wall: "madder", cilia: "fuchsia", dragon: "cobalt" },
      stain: "acide",
    });
    expect(readSlideLook(shelf({ [SLIDE_LOOK_KEY]: saved }))).toEqual({
      layout: { wall: { x: 0.31, y: 0.04 } },
      wash: { wall: "madder" },
      stain: "plain",
    });
  });

  it("une disposition d'avant, en numéros de case, se relit au même endroit (ADR 0182, C-16)", () => {
    const saved = JSON.stringify({ layout: { cilia: 0, wall: 7, golgi: 12, plasmid: 99 } });
    expect(readSlideLook(shelf({ [OLD_LOOK_KEY]: saved })).layout).toEqual({
      cilia: { x: 0, y: 0 },
      wall: { x: 1, y: 0.4 },
      golgi: { x: 0.6, y: 1 },
    });
  });

  it("la clé d'avant n'est jamais réécrite, et l'ancien site n'efface pas les places libres (C-16)", () => {
    const before = JSON.stringify({ layout: { cilia: 7 }, wash: {}, stain: "gram" });
    const device = shelf({ [OLD_LOOK_KEY]: before });
    expect(readSlideLook(device)).toMatchObject({ layout: { cilia: { x: 1 } }, stain: "gram" });
    const free = { layout: { cilia: { x: 0.31, y: 0.9 } }, wash: {}, stain: "eosin" as const };
    expect(saveSlideLook(device, free)).toBe(true);
    expect(device.getItem(OLD_LOOK_KEY)).toBe(before);
    device.setItem(
      OLD_LOOK_KEY,
      JSON.stringify({ layout: { cilia: 2 }, wash: {}, stain: "plain" }),
    );
    expect(readSlideLook(device)).toEqual(free);
  });

  it("gardés puis relus à l'identique", () => {
    const storage = shelf();
    const look = {
      layout: { wall: { x: 0.52, y: 0.93 } },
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
  it("Arranger vient un palier après la lame, la bascule Lame / Tableau au palier 4", () => {
    const slide = UNLOCKS.find((unlock) => unlock.ui.includes("buildSlots"))?.tier ?? 0;
    expect(slide).toBe(1);
    expect(isVisible(ARRANGE_OPENS_WITH, slide)).toBe(false);
    expect(isVisible(ARRANGE_OPENS_WITH, slide + 1)).toBe(true);
    expect(isVisible(TABLE_OPENS_WITH, 3)).toBe(false);
    expect(isVisible(TABLE_OPENS_WITH, 4)).toBe(true);
  });

  it("le tableau n'existe qu'une fois débloqué, la Cellule ouverte", () => {
    expect(cellParts(true, false, "table")).toEqual({ table: false, slide: true });
    expect(cellParts(true, true, "world")).toEqual({ table: false, slide: true });
    expect(cellParts(true, true, "table")).toEqual({ table: true, slide: false });
    // Ailleurs : ni tableau, la lame cachée (la cellule y garde sa place).
    expect(cellParts(false, true, "table")).toEqual({ table: false, slide: false });
  });
});

describe("l'astuce de l'appui long (ADR 0150, règle F-19)", () => {
  it("absente, abîmée ou d'une autre forme : rien n'est fait, l'astuce se montre", () => {
    for (const saved of [undefined, "{", "null", "[1]", JSON.stringify({ lift: "oui" })]) {
      const tip = readSlideTip(shelf(saved === undefined ? {} : { [SLIDE_TIP_KEY]: saved }));
      expect(tip).toEqual({ lift: false, menu: false });
      expect(tipPending(tip)).toBe(true);
    }
    // Un appareil qui refuse de lire : de même.
    expect(readSlideTip(shelf({}, true))).toEqual({ lift: false, menu: false });
    expect(SLIDE_TIP_KEY).toMatch(/^o27\.[a-z-]+\.v\d+$/);
  });

  it("elle se tait dès le premier appui long, sur un organite ou sur le noyau (ADR 0152)", () => {
    expect(tipPending({ lift: false, menu: false })).toBe(true);
    expect(tipPending({ lift: true, menu: false })).toBe(false);
    expect(tipPending({ lift: false, menu: true })).toBe(false);
    expect(tipPending({ lift: true, menu: true })).toBe(false);
  });

  it("gardée puis relue ; un appareil qui refuse d'écrire le dit", () => {
    const device = shelf();
    expect(saveSlideTip(device, { lift: true, menu: false })).toBe(true);
    expect(readSlideTip(device)).toEqual({ lift: true, menu: false });
    expect(saveSlideTip(shelf({}, true), { lift: true, menu: true })).toBe(false);
  });
});

describe("la matière de la lame (ADR 0151)", () => {
  it("le fond choisi est le jeton de sa coloration, sur la lame comme sur sa pastille", () => {
    for (const stain of STAINS) {
      expect(stainOf(stain)).toEqual({ "--slide-stain": `var(--slide-${stain})` });
    }
  });
});
