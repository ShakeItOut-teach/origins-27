import { describe, expect, it } from "vitest";

/** La feuille telle qu'elle est écrite : les tests ne chargent pas le CSS. */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const css = disk.readFileSync(new URL("./TroopPanel.css", import.meta.url), "utf8");

/** Le corps de la règle de ce sélecteur, tel qu'il est écrit. */
function rule(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) return "";
  return css.slice(start, css.indexOf("}", start));
}

describe("le Centrosome sur le papier foncé (charte, § 3 : texte à l'encre seulement)", () => {
  it("la ligne choisie garde ses mots à l'encre, pas à l'encre pâle", () => {
    expect(rule(".troop-line.is-picked .troop-line-lack")).toContain("color: var(--ink);");
    expect(css).toContain(".troop-line.is-picked .troop-line-strong,");
  });

  it("la fiche d'une cellule fille écrit ses titres et sa note à l'encre", () => {
    expect(rule(".troop-stats")).toContain("background: var(--paper-deep);");
    expect(rule(".troop-stats-grid dt")).toContain("color: var(--ink);");
    expect(rule(".troop-stats-note")).toContain("color: var(--ink);");
  });
});
