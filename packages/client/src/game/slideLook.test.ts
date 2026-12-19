import { describe, expect, it } from "vitest";
import { UNLOCKS } from "@o27/data";
import { isVisible } from "./unlock";
import {
  ARRANGE_OPENS_WITH,
  SLIDE_LOOK_DEFAULT,
  SLIDE_LOOK_KEY,
  readSlideLook,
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
  });

  it("absents : les choix de départ", () => {
    expect(readSlideLook(shelf())).toEqual(SLIDE_LOOK_DEFAULT);
  });

  it("abîmés : les choix de départ, sans rien casser", () => {
    for (const bad of ["{", "null", "[]", "12", '"lame"']) {
      expect(readSlideLook(shelf({ [SLIDE_LOOK_KEY]: bad }))).toEqual(SLIDE_LOOK_DEFAULT);
    }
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
  });

  it("un appareil qui refuse : rien ne casse, le choix n'est pas gardé", () => {
    const storage = shelf({}, true);
    expect(readSlideLook(storage)).toEqual(SLIDE_LOOK_DEFAULT);
    expect(saveSlideLook(storage, SLIDE_LOOK_DEFAULT)).toBe(false);
  });

  it("le lavis d'origine efface la couleur choisie", () => {
    const tinted = withWash(SLIDE_LOOK_DEFAULT, "wall", "ochre");
    expect(tinted.wash).toEqual({ wall: "ochre" });
    expect(withWash(tinted, "wall", null).wash).toEqual({});
  });
});

describe("quand Arranger s'ouvre (ADR 0134)", () => {
  it("Arranger vient un palier après la lame", () => {
    const slide = UNLOCKS.find((unlock) => unlock.ui.includes("buildSlots"))?.tier ?? 0;
    expect(slide).toBe(1);
    expect(isVisible(ARRANGE_OPENS_WITH, slide)).toBe(false);
    expect(isVisible(ARRANGE_OPENS_WITH, slide + 1)).toBe(true);
  });
});
