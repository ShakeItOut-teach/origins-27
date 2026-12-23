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
    expect(picked).toContain("background: var(--raised);");
    expect(css).not.toMatch(/\.troop-tile[^{]*\{[^}]*color: var\(--(?:ink|text)-soft\)/);
  });

  it("se marque par son icône à l'accent, sans trait qui ne sépare rien (G-07, G-46)", () => {
    expect(rule('.troop-tile[aria-pressed="true"] .troop-glyph')).toContain(
      "color: var(--accent);",
    );
    expect(read("./TroopPanel.css")).not.toContain("border-left");
  });

  it("une case et un repli répondent au survol et à l'appui (G-12, G-15)", () => {
    expect(rule(".troop-tile:hover,\n.troop-fold:hover")).toContain("background: var(--raised);");
    expect(rule(".troop-tile:active,\n.troop-fold:active")).toContain("translateY(1px)");
    expect(css).toMatch(
      /prefers-reduced-motion: reduce\) \{\s*\.troop-tile:active,\s*\.troop-fold:active \{\s*transform: none;/,
    );
  });
});

describe("la barre au-dessus du clavier du téléphone (F-03, G-13)", () => {
  it("la proie a sa ligne entière sous le nom et le temps : un temps long ne la coupe pas en deux", () => {
    const lifted = ".troop-bar.is-lifted";
    expect(rule(`${lifted} .troop-bar-name`)).toContain(
      "grid-template-columns: auto minmax(0, 1fr) auto;",
    );
    expect(rule(`${lifted} .troop-bar-who`)).toContain("display: contents;");
    expect(rule(`${lifted} .troop-bar-who small`)).toContain("grid-area: 2 / 2 / auto / -1;");
    expect(rule(lifted)).toContain("padding-block: 0 var(--space-1);");
  });
});

describe("les chiffres du Centrosome (G-39, G-41, G-42)", () => {
  it("Plex Mono en 500 seulement, et la police des boutons pour « Max »", () => {
    for (const selector of [".troop-count-field", ".troop-tile-count", ".birth-line strong"])
      expect(rule(selector), selector).toContain("font-weight: 500;");
    expect(rule(".troop-count .button")).not.toContain("font-family");
  });

  it("aucun interligne hors de l'échelle", () => {
    for (const [, height] of css.matchAll(/line-height: ([^;]+);/g))
      expect(["1", "1.1", "1.35"]).toContain(height);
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
