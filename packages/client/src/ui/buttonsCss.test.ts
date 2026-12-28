import { describe, expect, it } from "vitest";
import { declared } from "../game/sheetRules";
import { readSheet } from "../game/tokenSheet.fixture";

/**
 * La sorte « danger » (G-10) vit dans `theme/buttons.css`, hors du premier chargement : chaque
 * écran qui la porte charge ce style, sinon le bouton retombe en bouton principal blanc.
 */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
        readdirSync: (path: URL) => string[];
      };
    };
  }
).process.getBuiltinModule("node:fs");
const UI = new URL("./", import.meta.url);

describe("la sorte « danger » charge son style (G-10)", () => {
  it("chaque composant qui porte la sorte danger importe theme/buttons.css", () => {
    const sources = disk
      .readdirSync(UI)
      .filter((name) => name.endsWith(".tsx"))
      .map((name) => ({ name, text: disk.readFileSync(new URL(name, UI), "utf8") }));
    const users = sources.filter((file) => /button-danger|"danger"/.test(file.text));
    expect(users.length).toBeGreaterThan(0);
    for (const file of users) {
      expect(file.text, file.name).toContain('import "../theme/buttons.css";');
    }
  });
});

describe("un lien éteint ne ressemble plus à un lien actif (G-12)", () => {
  it("texte secondaire, sans soulignement, et ses écrans chargent la feuille", () => {
    const sheet = readSheet("../theme/buttons.css");
    expect(declared(sheet, ".link-button:disabled", "color")).toBe("var(--text-soft)");
    expect(declared(sheet, ".link-button:disabled", "text-decoration")).toBe("none");
    for (const name of ["PassageEntry.tsx", "PassageChoice.tsx"])
      expect(disk.readFileSync(new URL(name, UI), "utf8"), name).toContain(
        'import "../theme/buttons.css";',
      );
  });
});
