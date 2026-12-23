import { describe, expect, it } from "vitest";
import { declared, layerNumber, spaced } from "./sheetRules";

const CSS = `
/* Un commentaire { qui } trompe */
.a,
.b .c {
  padding: 0 0
    var(--x, 0px);
  z-index: var(--layer);
}
@media (min-width: 10px) {
  .a {
    color: red;
  }
}
.a { top: 1px }
`;

describe("lire une feuille de style par le nom d'une propriété (C-12)", () => {
  it("trouve la valeur, aux blancs près, quel que soit l'ordre ou le retour à la ligne", () => {
    expect(declared(CSS, ".a, .b .c", "padding")).toBe("0 0 var(--x, 0px)");
    expect(declared(CSS, ".a,\n.b .c", "z-index")).toBe("var(--layer)");
  });

  it("la règle exacte du sélecteur, la première qui pose la propriété ; sinon null", () => {
    expect(declared(CSS, ".a", "top")).toBe("1px");
    expect(declared(CSS, ".a", "color")).toBe("red");
    expect(declared(CSS, ".b .c", "padding")).toBeNull();
    expect(declared(CSS, ".a, .b .c", "margin")).toBeNull();
  });
});

describe("la couche d'une règle, en nombre", () => {
  const tokens = ":root { --layer-veil: 10; }\n.autre { --layer-loin: 3; }";

  it("un nombre écrit reste ce nombre", () => {
    expect(layerNumber(tokens, "9")).toBe(9);
  });

  it("un jeton déclaré dans :root donne son nombre", () => {
    expect(layerNumber(tokens, "var(--layer-veil)")).toBe(10);
  });

  it("un jeton absent de :root est une erreur qui le nomme", () => {
    expect(() => layerNumber(tokens, "var(--layer-loin)")).toThrow("--layer-loin");
  });
});

describe("les valeurs d'une forme abrégée, séparées hors des parenthèses", () => {
  it("un blanc dans une parenthèse ne sépare pas ; les blancs en trop ne comptent pas", () => {
    expect(spaced("0 0 var(--x, 0px)")).toEqual(["0", "0", "var(--x, 0px)"]);
    expect(spaced("  calc(-50% + var(--a) * 2px)   calc(var(--b) * 50%) ")).toEqual([
      "calc(-50% + var(--a) * 2px)",
      "calc(var(--b) * 50%)",
    ]);
    expect(spaced("-50% -100%")).toEqual(["-50%", "-100%"]);
    expect(spaced("")).toEqual([]);
  });
});
