import { describe, expect, it } from "vitest";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";

const OWN = [
  ...["TroopTray", "TroopSlider", "SliderTrack", "TroopPanel", "TroopStage"],
  ...["ArmyPicker", "BirthQueue"],
];
const read = (name: string): string => readSheet(`../ui/${name}.css`);
const css = OWN.map(read).join("\n");
const rule = (selector: string): string => ruleOf(css, selector);
const short = (name: string): string => read(name).split("@media (max-height: 479px) {")[1] ?? "";

describe("clavier ouvert (ADR 0195, ADR 0196)", () => {
  it("la tête replie le bouton de niveau, et sa raison avec lui", () => {
    expect(readSheet("../ui/OrganelleSheet.css")).toMatch(
      /\n\.sheet\.organelle-sheet\.is-full > \.sheet-head:has\(~ \.troops > \.is-lifted\) > \.level-button \{\s*display: none;/,
    );
    expect(rule(".troops-why:has(~ .is-lifted)")).toContain("display: none;");
  });

  it("la file se retire, dès 480 px de haut", () => {
    expect(read("TroopPanel")).toMatch(
      /@media \(min-height: 480px\) \{\s*\.troops-view:has\(\+ \.is-lifted\) \.births \{\s*display: none;/,
    );
  });

  it("la proie se tait sur un écran moyen, toute la vue sur un petit : rien ne se chevauche", () => {
    expect(read("TroopPanel")).toMatch(
      /\(max-height: 700px\) \{\s*\.troops-view:has\(\+ \.is-lifted\) \.troop-stage-strong \{\s*display: none;/,
    );
    expect(read("TroopPanel")).toMatch(
      /\(max-width: 359px\)[^{]*\(max-height: 560px\) \{\s*\.troops-view:has\(\+ \.is-lifted\) \{\s*visibility: hidden;/,
    );
  });
});

describe("ce qu'on choisit (charte, § 3)", () => {
  it("se marque par son fond et l'accent, sans trait ni cadre (G-07, G-46, G-49)", () => {
    expect(css).toContain('.army-level[aria-pressed="true"] {\n  background: var(--raised);');
    expect(rule('.army-role[aria-pressed="true"] .army-role-name')).toContain(
      "color: var(--accent);",
    );
    expect(css).toMatch(/\.army-role,\n\.army-level \{[^}]*border: 0;/);
    expect(css).not.toContain("border-left");
  });

  it("répond à l'appui ; au survol, seulement à la souris (G-12, G-15)", () => {
    expect(css).toMatch(/@media \(hover: hover\) \{\s*\.army-role:hover,\s*\.army-level:hover \{/);
    expect(css).toMatch(/\.army-level:active \{\s*transform: translateY\(1px\)/);
    expect(css).toMatch(
      /prefers-reduced-motion: reduce\) \{\s*\.army-role:active,\s*\.army-level:active \{\s*transform: none;/,
    );
  });

  it("la ligne de la file répond comme les cases (G-12, G-15)", () => {
    const queue = read("BirthQueue");
    expect(queue).toMatch(
      /@media \(hover: hover\) \{\s*\.births-line:hover \{\s*background: var\(--raised\);/,
    );
    expect(queue).toMatch(/\.births-line:active \{\s*transform: translateY\(1px\)/);
    expect(queue).toMatch(
      /prefers-reduced-motion: reduce\) \{\s*\.births-line:active \{\s*transform: none;/,
    );
  });

  it("un long nombre, dans la case d'un rôle, prend un cran de moins", () => {
    expect(rule(".army-role .army-count[data-long]")).toContain("font-size: var(--font-size-2);");
  });

  it("cinq rôles se resserrent sur tous les écrans, le nombre sous la silhouette", () => {
    expect(css).toMatch(
      /\n\.army-roles\[data-many\] \.army-role-head \{\s*flex-direction: column;/,
    );
  });

  it("44 px au moins sous le doigt (F-07)", () => {
    expect(rule(".army-level")).toMatch(/min-height: var\(--touch\);/);
    expect(rule(".births-line")).toContain("height: var(--touch);");
    expect(css).toMatch(/\.army-role \{\s*align-content: start;\s*min-height: 66px;/);
  });
});

describe("chaque feuille ne porte que son composant (F-08, F-09)", () => {
  it("la vue ne règle pas le panneau du bas, ni lui la vue", () => {
    expect(read("TroopPanel")).not.toContain(".troop-tray");
    expect(read("TroopTray")).not.toMatch(/\.troops-|\.army-|\.births/);
    expect(read("TroopStage")).not.toContain(".birth");
  });

  it("tailles de texte et espacements : des jetons, jamais un chiffre écrit", () => {
    expect(css).not.toMatch(/font-size: \d/);
    expect(css).not.toMatch(/(?:gap|padding|margin)[a-z-]*: [^;]*\b[1-9]\d*px/);
    expect(css).not.toMatch(/#[0-9a-f]{3,6}|rgb/);
  });

  it("les chiffres en Plex Mono 500, sur les interlignes de l'échelle (G-39, G-41, G-42)", () => {
    for (const selector of [".troop-slider-field", ".army-count", ".troop-growing"])
      expect(rule(selector), selector).toContain("font-weight: 500;");
    for (const [, height] of css.matchAll(/line-height: ([^;]+);/g))
      expect(["1", "1.1", "1.35"]).toContain(height);
  });

  it("une ligne seule est à 1, un nom sur deux lignes à l'interligne de son rang (G-42)", () => {
    for (const selector of [".army-count", ".troop-tray-price .missing-buildings"])
      expect(rule(selector), selector).toContain("line-height: 1;");
    expect(rule(".army-role-name")).toContain("line-height: 1.35;");
    for (const name of ["ArmyPicker", "TroopTray"])
      expect(read(name), name).not.toContain("line-height: 1.1;");
    expect(rule(".troop-stage-name")).toContain("line-height: 1.1;");
    expect(read("TroopStage")).not.toMatch(/line-height: 1;/);
  });

  it("l'étiquette d'un niveau garde la police et la graisse communes (G-06, G-41)", () => {
    expect(rule(".army-level .troop-rank")).toContain("font-size: var(--font-size-1);");
    expect(rule(".army-level .troop-rank")).not.toMatch(/font-family|font-weight/);
  });

  it("une silhouette prend les tailles de la charte, sauf la grande troupe (G-05)", () => {
    for (const [, width] of css.matchAll(/(?:glyph|line-icon) \{[^}]*?\swidth: ([^;]+);/g))
      expect(["20px", "24px", "32px", "40px", "min(96cqw, 96cqh)"]).toContain(width);
  });

  it("une silhouette fermée est grise par les couleurs de la gravure, sans filtre ni transparence", () => {
    expect(rule(".troops .is-closed .troop-glyph .glyph")).toContain(
      "\n  color: var(--text-soft);",
    );
    for (const name of ["TroopPanel", "TroopStage", "ArmyPicker"])
      expect(read(name), name).not.toMatch(/filter:|opacity:/);
  });

  it("un niveau fermé a un filet en pointillé ; choisi, il garde le cercle à l'accent (G-07)", () => {
    expect(css).toMatch(
      /\.army-level\[data-closed\]:not\(\[aria-pressed="true"\]\) \.troop-rank,\n\.army-role\.is-closed:not\(\[aria-pressed="true"\]\) \.army-role-name \{\s*outline: 1px dashed var\(--text-soft\);/,
    );
    expect(rule('.army-level[aria-pressed="true"] .troop-rank')).toContain(
      "outline: 2px solid var(--accent);",
    );
  });
});

describe("rien ne bouge (ADR 0163)", () => {
  it("la vue prend ce qui reste, le panneau du bas ne grandit ni ne rétrécit", () => {
    expect(rule(".troops-view")).toContain("flex: 1 1 0;");
    expect(rule(".troops-view")).toContain("overflow: hidden auto;");
    expect(rule(".troop-tray")).toContain("flex: none;");
  });

  it("chaque ligne a sa hauteur écrite ; le refus a celle du curseur", () => {
    for (const row of [".troop-stage-owned", ".troop-stage-worth", ".troop-stage-strong"])
      expect(rule(row), row).toMatch(/\n {2}height: \d+px;/);
    expect(rule(".troop-tray-price")).toMatch(/\n {2}height: \d+px;/);
    for (const row of [".births", ".troop-refusal", ".troop-slider.is-large"])
      expect(rule(row), row).toContain("height: var(--touch);");
  });

  it("ce qui manque à un niveau fermé défile sur place : la troupe ne grandit pas", () => {
    expect(rule(".troop-stage.is-closed")).toContain("grid-template-rows: minmax(0, 1fr);");
    const words = rule(".troop-stage.is-closed .troop-stage-words");
    expect(words).toContain("max-height: 100%;");
    expect(words).toContain("overflow-y: auto;");
  });

  it("la liste des lots prend la place exacte de la grande troupe", () => {
    for (const row of [".troop-stage", ".birth-list"]) {
      expect(rule(row), row).toContain("flex: 1 1 0;");
      expect(rule(row), row).toContain("min-height: 132px;");
      expect(rule(row), row).toMatch(/margin(?:-top)?: var\(--space-2\)/);
    }
  });
});

describe("la file sur une ligne", () => {
  it("la ligne de la file dit qu'il reste des lots, à part, jamais dans un nombre", () => {
    expect(read("BirthQueue")).not.toContain("text-overflow");
    expect(rule(".births-rest::after")).toContain('content: "…";');
    expect(rule(".births-rest::after")).toContain("top: min(0px, 100% - 2 * var(--touch));");
    expect(rule(".births-rest")).toContain("padding-inline-end: 1ch;");
  });

  it("un lot qui ne tient pas disparaît en entier, sa silhouette avec lui", () => {
    for (const part of [".births-lots .troop-glyph", ".births-lots .troop-rank"])
      expect(rule(part), part).toContain("position: static;");
  });

  it("la file garde l'étiquette de niveau de chaque lot (G-06)", () => {
    expect(read("BirthQueue")).not.toMatch(/\.troop-rank[^{]*\{[^}]*display: none/);
    for (const row of [".births-lots", ".births-others", ".births-lots .birth-lot"])
      expect(rule(row), row).toContain("height: var(--touch);");
  });
});

describe("la file dépliée", () => {
  it("se centre, et reste entière à faire défiler quand elle dépasse : le premier lot n'est jamais perdu", () => {
    expect(rule(".birth-list")).toContain("overflow-y: auto;");
    expect(rule(".birth-list")).not.toContain("center");
    expect(rule(".birth-list li:first-child")).toContain("margin-top: auto;");
    expect(rule(".birth-list li:last-child")).toContain("margin-bottom: auto;");
  });
});

describe("un écran court", () => {
  it("écran court : la fiche défile, le panneau reste atteignable", () => {
    expect(short("OrganelleSheet")).toMatch(/\.is-full \{\s*overflow: hidden auto;/);
    expect(short("OrganelleSheet")).toMatch(/> \.sheet-head \{\s*top: 0;/);
    expect(short("TroopPanel")).toMatch(/\.troops,\s*\.troops-view \{\s*flex: none;/);
    expect(short("TroopPanel")).toMatch(/\.troops-view \{\s*overflow: visible;/);
  });
});

describe("le nombre qu'on tape", () => {
  it("au moins 16 px de texte : l'iPhone ne grossit pas la page en ouvrant le champ", () => {
    expect(rule(".troop-slider-field")).toContain("font-size: var(--font-size-5);");
    expect(rule(".troop-slider.is-large [data-long] .troop-slider-field")).toContain(
      "font-size: var(--font-size-4);",
    );
  });

  it("le panneau monte de la hauteur du clavier", () => {
    expect(rule(".troop-tray")).toContain("margin-bottom: var(--keyboard);");
  });

  it("glisser vers le haut sur le curseur fait défiler, sans changer le nombre", () => {
    expect(rule(".slider-track-range")).toContain("touch-action: pan-y;");
    expect(read("SliderTrack")).toContain("z-index: var(--layer-slider-range);");
  });

  it("le panneau garde le contour du focus, sauf juste après un envoi au clavier de l'écran (F-11)", () => {
    expect(read("TroopTray")).not.toMatch(/outline: (?:none|0)\b/);
    expect(rule(".troop-tray:focus")).toContain("outline-offset: -2px;");
    expect(css.match(/outline-color: transparent/g)).toHaveLength(1);
    expect(rule(".troop-tray[data-quiet]:focus")).toContain("outline-color: transparent;");
  });
});
