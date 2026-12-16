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
const read = (name: string): string => disk.readFileSync(new URL(name, import.meta.url), "utf8");
const css = ["./TroopPanel.css", "./ClosedLevel.css", "./TroopBar.css"].map(read).join("\n");

/** Le corps de la règle de ce sélecteur, tel qu'il est écrit. */
function rule(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) return "";
  return css.slice(start, css.indexOf("}", start));
}

describe("le Centrosome sur le papier foncé (charte, § 3 : texte à l'encre seulement)", () => {
  it("la ligne choisie garde ses mots à l'encre, pas à l'encre pâle", () => {
    const picked = rule(".troop-line.is-picked .troop-pick");
    expect(picked).toContain("background: var(--paper-deep);");
    expect(picked).toContain("color: var(--ink);");
  });
});

describe("le Centrosome sans texte : la gravure et la planche (ADR 0131, G-05, G-40, G-44, G-49)", () => {
  it("une icône ne prend que les tailles de la charte : 20, 24, 32 ou 40 px", () => {
    for (const m of css.matchAll(/(?:^|\s)(?:width|height): (\d+)px;/g)) {
      expect(["20", "24", "32", "40"]).toContain(m[1]);
    }
  });

  it("tailles de texte et espacements : des jetons, jamais un chiffre écrit", () => {
    expect(css).not.toMatch(/font-size: \d/);
    expect(css).not.toMatch(/(?:gap|padding|margin)[a-z-]*: [^;]*\b(?:[2-9]|\d{2,})px/);
  });

  it("les lignes sont séparées d'un filet fin, pas encadrées", () => {
    expect(rule(".troop-line")).toContain("border-top: 1px solid var(--rule);");
    expect(rule(".troop-closed")).toContain("border-top: 1px solid var(--rule);");
    expect(rule(".troop-pick")).toContain("border: 0;");
  });

  it("une silhouette fermée est grise par les couleurs de la gravure, sans filtre ni transparence", () => {
    const grey = rule(".troop-closed-sign .glyph");
    expect(grey).toContain("--glyph-ink: var(--ink-soft);");
    expect(css).not.toMatch(/filter:|opacity:/);
  });
});
