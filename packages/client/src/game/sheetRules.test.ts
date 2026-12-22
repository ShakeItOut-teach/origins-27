import { describe, expect, it } from "vitest";
import { declared } from "./sheetRules";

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
