import { describe, expect, it } from "vitest";
import { OCEAN, onPaper } from "./useRoom";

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

/**
 * Une barre pour l'essai, dans une page qui montre l'océan ou non. Son `matches` lève une erreur,
 * comme un navigateur qui ne connaît pas `:has` : la mesure ne doit jamais s'en servir.
 */
function bar(ocean: boolean, inPage = true) {
  const asked: string[] = [];
  const page = {
    querySelector: (selector: string) => {
      asked.push(selector);
      return ocean && selector === OCEAN ? {} : null;
    },
  };
  return {
    asked,
    closest: (selector: string) => (inPage && selector === ".page" ? page : null),
    matches: (): boolean => {
      throw new SyntaxError("':has' n'est pas un sélecteur valide");
    },
  };
}

/**
 * Devant l'océan, la barre des compteurs change de forme (ADR 0091). La rangée des rubriques garde
 * la place qu'elle a sur le papier : la hauteur de la barre sur le papier n'est donc mesurée que
 * là (ADR 0130).
 */
describe("la hauteur de la barre des compteurs, sur le papier", () => {
  it("se mesure sur le papier, pas devant l'océan", () => {
    expect(onPaper(bar(false))).toBe(true);
    expect(onPaper(bar(true))).toBe(false);
    expect(onPaper(bar(false, false))).toBe(true);
  });

  it("sans `:has`, que certains navigateurs ne connaissent pas : rien ne tombe (F-05)", () => {
    const ocean = bar(true);
    expect(() => onPaper(ocean)).not.toThrow();
    expect(ocean.asked.every((selector) => !selector.includes(":has"))).toBe(true);
  });

  it("reconnaît l'océan comme la feuille des compteurs le reconnaît", () => {
    expect(counters).toContain(`.page:has(${OCEAN}) .counters {`);
  });
});
