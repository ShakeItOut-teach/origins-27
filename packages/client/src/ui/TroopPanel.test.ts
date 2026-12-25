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
const css = ["./TroopTray.css", "./TroopSlider.css", "./TroopPanel.css", "./ClosedLevel.css"]
  .map(read)
  .join("\n");

/** Le corps de la règle de ce sélecteur, tel qu'il est écrit. */
function rule(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) return "";
  return css.slice(start, css.indexOf("}", start));
}

describe("la case choisie (charte, § 3)", () => {
  it("se marque par son fond et son nom à l'accent, sans trait (G-07, G-46)", () => {
    expect(rule('.troop-tile[aria-pressed="true"]')).toContain("background: var(--raised);");
    expect(rule('.troop-tile[aria-pressed="true"] .troop-tile-name')).toContain(
      "color: var(--accent);",
    );
    expect(read("./TroopPanel.css")).not.toContain("border-left");
  });

  it("choisir une case ne change pas la largeur de son nom", () => {
    expect(rule('.troop-tile[aria-pressed="true"] .troop-tile-name')).not.toContain("font");
  });

  it("une case et une ligne répondent à l'appui ; au survol, seulement à la souris (G-12, G-15)", () => {
    expect(css).toMatch(
      /@media \(hover: hover\) \{\s*\.troop-tile:hover,\s*\.troop-line:hover \{\s*background: var\(--raised\);/,
    );
    expect(rule(".troop-tile:active,\n.troop-line:active")).toContain("translateY(1px)");
    expect(css).toMatch(
      /prefers-reduced-motion: reduce\) \{\s*\.troop-tile:active,\s*\.troop-line:active \{\s*transform: none;/,
    );
  });
});

describe("chaque feuille ne porte que son composant (F-08, F-09)", () => {
  it("la planche ne règle pas le panneau, ni le panneau la planche", () => {
    expect(read("./TroopPanel.css")).not.toContain(".troop-tray");
    expect(read("./TroopTray.css")).not.toMatch(/\.troops-|\.is-growing/);
    const small = read("./TroopPanel.css").split("@media (max-width: 359px)")[1];
    expect(small?.match(/\.troops-summary/g)).toHaveLength(1);
  });

  it("l'étiquette du rang dans le panneau ne mesure rien en chiffres", () => {
    expect(rule(".troop-slider.is-large .troop-rank")).not.toMatch(/\dpx/);
    expect(rule(".troop-slider.is-large .troop-rank")).toContain("font-size: var(--font-size-1);");
  });

  it("dans l'aide, les deux signes des anciennes s'empilent, sans couvrir le texte", () => {
    expect(rule(".centro-help dt")).toContain("flex-wrap: wrap;");
  });

  it("la couche du curseur est un jeton", () => {
    expect(read("./TroopSlider.css")).toContain("z-index: var(--layer-slider-range);");
  });
});

const short = (name: string): string => read(name).split("@media (max-height: 479px) {")[1] ?? "";

describe("un écran court, un petit téléphone au clavier", () => {
  it("écran court : la fiche défile, la planche reste atteignable", () => {
    expect(short("./OrganelleSheet.css")).toMatch(/\.is-full \{\s*overflow: hidden auto;/);
    expect(short("./OrganelleSheet.css")).toMatch(/> \.sheet-head \{\s*top: 0;/);
    expect(short("./TroopPanel.css")).toMatch(/\.troops,\s*\.troops-scroll \{\s*flex: none;/);
    expect(short("./TroopPanel.css")).toMatch(/\.troops-scroll \{\s*overflow: visible;/);
  });

  it("clavier ouvert, écran court : la tête replie le bouton de niveau, les totaux restent", () => {
    const low = read("./OrganelleSheet.css").split("@media (max-height: 700px) {")[1] ?? "";
    expect(low).toMatch(
      /^\s*\.sheet\.organelle-sheet\.is-full\s*> \.sheet-head:has\(~ \.troops > \.is-lifted\)\s*> \.level-button \{\s*display: none;/,
    );
    const lifted = [
      ...read("./TroopPanel.css").matchAll(/\.troops-summary:has\(~ \.is-lifted\) \{([^}]*)\}/g),
    ];
    expect(lifted.map(([, body]) => body?.trim())).toEqual(["height: var(--space-5);"]);
    expect(rule(".troops-why:has(~ .is-lifted)")).toContain("display: none;");
  });

  it("petit téléphone, clavier ouvert : la planche cachée ne garde pas sa marge", () => {
    expect(rule(".troops-scroll:has(+ .is-lifted)")).toContain("padding-block: 0;");
    expect(rule(".troops-scroll:has(+ .is-lifted)")).toContain("visibility: hidden;");
    expect(read("./TroopPanel.css")).toMatch(
      /@media \(max-width: 359px\) and \(min-height: 480px\) \{\s*\.troops-scroll:has/,
    );
  });
});

describe("les lignes calmes", () => {
  it("un organite gravé y a la taille d'une icône au trait : les libellés restent alignés", () => {
    expect(rule(".troop-line .organelle-glyph")).toMatch(/width: 20px;\s*height: 20px;/);
  });
});

describe("rien ne bouge (ADR 0163)", () => {
  it("la liste défile, le panneau ne grandit ni ne rétrécit", () => {
    expect(rule(".troops-scroll")).toContain("overflow: hidden auto;");
    expect(rule(".troops-scroll")).toContain("flex: 1 1 0;");
    expect(rule(".troop-tray")).toContain("flex: none;");
    expect(rule(".troops-summary")).toContain("height: var(--space-6);");
  });

  it("chaque rangée du panneau a sa hauteur écrite ; le refus a celle du curseur", () => {
    for (const row of [".troop-tray-worth", ".troop-tray-fact", ".troop-tray-price"])
      expect(rule(row), row).toMatch(/\n {2}height: \d+px;/);
    for (const row of [".troop-refusal", ".troop-slider.is-large .troop-slider-track"])
      expect(rule(row), row).toContain("height: var(--touch);");
    expect(rule(".troop-refusal")).toContain("margin: var(--space-2) 0 0;");
    expect(rule(".troop-slider.is-large .troop-slider-track")).toContain(
      "margin-top: var(--space-2);",
    );
  });
});

describe("un nom long se lit en entier dans le panneau", () => {
  it("« Max » a une largeur fixe : ni la piste ni le nom ne suivent son nombre", () => {
    expect(rule(".troop-slider.is-large .troop-slider-max")).toContain("width: var(--max);");
    expect(rule(".troop-slider.is-large .troop-slider-track")).toContain(
      "margin-right: calc(var(--max) + var(--space-3));",
    );
  });

  it("la grande silhouette attend la largeur, et rapetisse sur un petit téléphone", () => {
    expect(css).toMatch(
      /@media \(min-height: 800px\) and \(min-width: 400px\) \{[^}]*--figure: 112px;/,
    );
    const small = read("./TroopTray.css").split("@media (max-width: 359px)")[1];
    expect(small).toContain("--figure: 56px;");
  });
});

describe("les chiffres du Centrosome (G-39, G-41, G-42)", () => {
  it("Plex Mono en 500 seulement", () => {
    for (const selector of [".troop-slider-field", ".troop-tile-count", ".birth-line strong"])
      expect(rule(selector), selector).toContain("font-weight: 500;");
  });

  it("aucun interligne hors de l'échelle", () => {
    for (const [, height] of css.matchAll(/line-height: ([^;]+);/g))
      expect(["1", "1.1", "1.35"]).toContain(height);
  });
});

describe("le nombre qu'on tape", () => {
  it("un champ d'au moins 16 px de texte : l'iPhone ne grossit pas la page en l'ouvrant", () => {
    expect(rule(".troop-slider-field")).toContain("font-size: var(--font-size-5);");
    expect(rule(".troop-slider.is-large [data-long] .troop-slider-field")).toContain(
      "font-size: var(--font-size-4);",
    );
  });

  it("le panneau monte de la hauteur du clavier", () => {
    expect(rule(".troop-tray")).toContain("margin-bottom: var(--keyboard);");
  });

  it("glisser vers le haut sur le curseur fait défiler, sans changer le nombre", () => {
    expect(rule(".troop-slider-range")).toContain("touch-action: pan-y;");
  });
});

describe("le panneau au clavier (F-11)", () => {
  it("le panneau ne supprime pas le contour du focus", () => {
    expect(read("./TroopTray.css")).not.toMatch(/outline: (?:none|0)\b/);
    expect(rule(".troop-tray:focus")).toContain("outline-offset: -2px;");
  });

  it("le panneau qui a le focus garde son contour, écran tactile compris", () => {
    expect(css).not.toContain("hover: none");
    expect(css.match(/outline-color: transparent/g)).toHaveLength(1);
    expect(rule(".troop-tray[data-quiet]:focus")).toContain("outline-color: transparent;");
  });
});

describe("le Centrosome sans texte : la gravure et la planche (ADR 0131, G-05, G-40, G-44, G-49)", () => {
  it("une silhouette ne prend que les tailles de la charte : 20, 24, 32, 40 ou 56 px", () => {
    for (const m of css.matchAll(/glyph \{[^}]*?\swidth: (\d+)px;/g)) {
      expect(["20", "24", "32", "40", "56"]).toContain(m[1]);
    }
  });

  it("tailles de texte et espacements : des jetons, jamais un chiffre écrit", () => {
    expect(css).not.toMatch(/font-size: \d/);
    expect(css).not.toMatch(/(?:gap|padding|margin)[a-z-]*: [^;]*\b(?:[2-9]|\d{2,})px/);
  });

  it("ni cases ni lignes encadrées, un filet fin entre les niveaux fermés (G-49)", () => {
    expect(rule(".troop-tile")).toContain("border: 0;");
    expect(rule(".troop-line")).toContain("border: 0;");
    expect(rule(".troop-closed")).toContain("border-top: 1px solid var(--rule);");
  });

  it("une silhouette fermée est grise par les couleurs de la gravure, sans filtre ni transparence", () => {
    const grey = rule(".troop-closed-sign .glyph");
    expect(grey).toContain("--glyph-ink: var(--ink-soft);");
    expect(read("./ClosedLevel.css")).not.toMatch(/filter:|opacity:/);
  });
});
