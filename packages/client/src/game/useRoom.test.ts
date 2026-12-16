import { describe, expect, it } from "vitest";
import { OVER_OCEAN, onPaper } from "./useRoom";

/** La feuille des compteurs telle qu'elle est écrite (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const counters = disk.readFileSync(new URL("../ui/Counters.css", import.meta.url), "utf8");

/** Une barre pour l'essai : devant l'océan, ou sur le papier. */
const bar = (ocean: boolean) => ({
  matches: (selector: string) => ocean && selector === OVER_OCEAN,
});

/**
 * Devant l'océan, la barre des compteurs change de forme (ADR 0091). La rangée des rubriques garde
 * la place qu'elle a sur le papier : la hauteur de la barre sur le papier n'est donc mesurée que
 * là (ADR 0130).
 */
describe("la hauteur de la barre des compteurs, sur le papier", () => {
  it("se mesure sur le papier, pas devant l'océan", () => {
    expect(onPaper(bar(false))).toBe(true);
    expect(onPaper(bar(true))).toBe(false);
  });

  it("reconnaît l'océan comme la feuille des compteurs le reconnaît", () => {
    expect(counters).toContain(`${OVER_OCEAN} {`);
  });
});
