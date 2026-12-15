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
  it("la ligne choisie garde l'encre sur le papier foncé", () => {
    expect(rule(".troop-card.is-picked")).toContain("border-color: var(--ink);");
    expect(rule(".troop-pick")).toContain("color: var(--ink);");
  });

  it("une ligne tient en deux rangées : la silhouette et « +1 » sur les deux, chiffres puis prix au milieu", () => {
    expect(rule(".troop-card")).toContain("grid-template-columns: auto 1fr auto;");
    expect(rule(".troop-pick")).toContain("grid-row: 1 / 3;");
    expect(rule(".troop-card > .step")).toContain("grid-row: 1 / 3;");
  });
});
