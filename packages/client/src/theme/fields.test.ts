import { describe, expect, it } from "vitest";
import { declared } from "../game/sheetRules";
import { readSheet, sheetPaths } from "../game/tokenSheet.fixture";

const boot = readSheet("../main.tsx");
const fields = readSheet("../theme/fields.css");

describe("les champs de saisie du jeu", () => {
  it("leur feuille est chargée dès le départ, après celle du jeu", () => {
    const [app, own] = ["app", "fields"].map((name) =>
      boot.indexOf(`import "./theme/${name}.css";`),
    );
    expect(app).toBeGreaterThan(-1);
    expect(own).toBeGreaterThan(app ?? 0);
    expect(declared(fields, ".field-area", "padding")).toBe("var(--space-3)");
  });

  it("le texte d'attente d'un champ prend --text-soft, jamais le gris du navigateur (G-56)", () => {
    expect(declared(fields, "::placeholder", "color")).toBe("var(--text-soft)");
    expect(declared(fields, "::placeholder", "opacity")).toBe("1");
    const others = sheetPaths().filter((path) => readSheet(path).includes("::placeholder"));
    expect(others.map((path) => path.replaceAll("\\", "/"))).toEqual(["../theme/fields.css"]);
  });
});
