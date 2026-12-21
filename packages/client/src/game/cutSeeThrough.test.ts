import { describe, expect, it } from "vitest";
import { lookThrough, overlaps, seeThrough, THROUGH } from "./cutSeeThrough";
import type { Box } from "./cutSeeThrough";

const box = (left: number, top: number, width: number, height: number): Box => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});

/** Un élément de la coupe, réduit à ce que la transparence lit et écrit. */
function element(see: string, at: Box) {
  const marks = new Set<string>();
  return {
    see,
    marks,
    getBoundingClientRect: () => at,
    toggleAttribute: (name: string, on: boolean) => {
      if (on) marks.add(name);
      else marks.delete(name);
      return on;
    },
  };
}

/** La coupe : ses éléments, trouvés par leur `data-see`. */
function coupe(elements: readonly ReturnType<typeof element>[]) {
  return {
    querySelectorAll: (selector: string) => {
      const see = /data-see="(\w+)"/.exec(selector)?.[1];
      return elements.filter((entry) => entry.see === see);
    },
  } as unknown as ParentNode;
}

/**
 * Le propriétaire, le 21/12/2026 : « mettons un effet de transparence sur ce qui est devant et on
 * voit donc ce qui est derrière ».
 */
describe("ce qui est devant se laisse traverser", () => {
  it("deux rectangles se chevauchent, ou non ; se toucher par un bord ne compte pas", () => {
    expect(overlaps(box(0, 0, 10, 10), box(5, 5, 10, 10))).toBe(true);
    expect(overlaps(box(0, 0, 10, 10), box(10, 0, 10, 10))).toBe(false);
    expect(overlaps(box(0, 0, 10, 10), box(0, 20, 10, 10))).toBe(false);
  });

  it("une seule chose derrière suffit ; rien derrière, rien ne change", () => {
    expect(seeThrough(box(0, 0, 100, 20), [box(200, 0, 10, 10), box(90, 10, 40, 40)])).toBe(true);
    expect(seeThrough(box(0, 0, 100, 20), [box(200, 0, 10, 10)])).toBe(false);
    expect(seeThrough(box(0, 0, 100, 20), [])).toBe(false);
  });

  it("le nom d'une zone s'efface sur un être ; l'astuce, sur un être ou sur un nom", () => {
    const being = element("being", box(0, 0, 76, 76));
    const covered = element("name", box(40, 40, 120, 36));
    const clear = element("name", box(0, 400, 120, 36));
    const tip = element("tip", box(10, 420, 200, 30));
    const alone = element("tip", box(300, 600, 200, 30));
    lookThrough(coupe([being, covered, clear, tip, alone]));
    expect(covered.marks.has(THROUGH)).toBe(true);
    expect(clear.marks.has(THROUGH)).toBe(false);
    expect(tip.marks.has(THROUGH)).toBe(true);
    expect(alone.marks.has(THROUGH)).toBe(false);
    // Un être ne se laisse jamais traverser : c'est lui qu'on veut voir.
    expect(being.marks.has(THROUGH)).toBe(false);
  });

  it("l'être parti, le nom redevient plein", () => {
    const name = element("name", box(40, 40, 120, 36));
    lookThrough(coupe([element("being", box(0, 0, 76, 76)), name]));
    expect(name.marks.has(THROUGH)).toBe(true);
    lookThrough(coupe([name]));
    expect(name.marks.has(THROUGH)).toBe(false);
  });
});
