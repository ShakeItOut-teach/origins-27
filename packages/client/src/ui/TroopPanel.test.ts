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

describe("la case choisie (charte, § 3 : texte à l'encre seulement)", () => {
  it("garde ses chiffres à l'encre", () => {
    const picked = rule('.troop-tile[aria-pressed="true"]');
    expect(picked).toContain("background: var(--paper-deep);");
    expect(css).not.toMatch(/\.troop-tile[^{]*\{[^}]*color: var\(--ink-soft\)/);
  });
});

describe("le nombre qu'on tape", () => {
  it("un champ d'au moins 16 px de texte : l'iPhone ne grossit pas la page en l'ouvrant", () => {
    expect(rule(".troop-count-field")).toContain("font-size: var(--font-size-5);");
  });

  it("la barre monte de la hauteur du clavier", () => {
    expect(rule(".troop-bar.is-lifted")).toContain("bottom: calc(var(--keyboard) - ");
  });
});

describe("la barre levée au-dessus du clavier", () => {
  it("clavier ouvert, la proie reste écrite", () => {
    expect(css).not.toMatch(/\.is-lifted[^{}]*small[^{}]*\{[^}]*display: none/);
  });

  it("clavier ouvert, la famine prend la place du chiffre de l'entretien", () => {
    expect(rule(".troop-bar.is-lifted:has(.troop-bar-outruns) .troop-bar-upkeep")).toContain(
      "display: none;",
    );
  });
});

describe("la barre de naissance au clavier (F-11)", () => {
  it("la barre de naissance ne supprime pas le contour du focus", () => {
    expect(read("./TroopBar.css")).not.toMatch(/outline: (?:none|0)\b/);
    expect(rule(".troop-bar:focus")).toContain("outline-offset: -2px;");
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

  it("ni cases ni replis encadrés, un filet fin entre les niveaux fermés (G-49)", () => {
    expect(rule(".troop-tile")).toContain("border: 0;");
    expect(rule(".troop-fold")).toContain("border: 0;");
    expect(rule(".troop-closed")).toContain("border-top: 1px solid var(--rule);");
  });

  it("une silhouette fermée est grise par les couleurs de la gravure, sans filtre ni transparence", () => {
    const grey = rule(".troop-closed-sign .glyph");
    expect(grey).toContain("--glyph-ink: var(--ink-soft);");
    expect(css).not.toMatch(/filter:|opacity:/);
  });
});
