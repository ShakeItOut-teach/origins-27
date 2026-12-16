import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ApexUnitIcon } from "./ApexUnitIcon";
import { TroopIcon } from "./TroopGlyph";

/** Les feuilles telles qu'elles sont écrites (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const troopCss = disk.readFileSync(new URL("./TroopGlyphSmall.css", import.meta.url), "utf8");
const unitCss = disk.readFileSync(new URL("./ApexUnitIcon.css", import.meta.url), "utf8");
const rule = (css: string, selector: string): string => {
  const start = css.indexOf(`${selector} {`);
  return css.slice(start, css.indexOf("}", start));
};

describe("l'APEX en unité de combat (ADR 0116, « Proposition C »)", () => {
  it("montre sa gravure, en vignette légère, à la taille d'une cellule fille", () => {
    const html = renderToStaticMarkup(
      createElement(ApexUnitIcon, { lineage: "tyrannosaur", size: 24 }),
    );
    expect(html).toContain('src="/apex/icon/tyrannosaur.webp"');
    expect(html).toContain('width="64" height="64"');
    expect(html).toContain("troop-glyph apex-unit is-24 is-still moves-marche");
  });

  it("ne dit rien au lecteur d'écran : son nom est à côté", () => {
    const html = renderToStaticMarkup(createElement(ApexUnitIcon, { lineage: "pterosaur" }));
    expect(html).toMatch(/<span class="troop-glyph apex-unit[^>]*aria-hidden="true"/);
    expect(html).toContain('alt=""');
  });

  it("bouge comme les cellules filles : le corps entier, selon sa posture", () => {
    const html = renderToStaticMarkup(
      createElement(ApexUnitIcon, { lineage: "ankylosaur", size: 32, alive: "swim" }),
    );
    expect(html).toContain("is-swim moves-rampe");
    expect(html).toContain('<span class="glyph">');
  });

  it("remplit sa case, sans décalage : la vignette est déjà recadrée et tournée", () => {
    expect(rule(unitCss, ".apex-unit-figure")).toContain("width: 100%;");
    expect(rule(unitCss, ".apex-unit-figure")).toContain("height: 100%;");
    expect(unitCss).not.toContain("scaleX");
  });

  it("sur la planche noire, un cerne couleur d'os, net (G-30), hors du premier chargement (F-15)", () => {
    expect(rule(unitCss, ":is(.is-on, .is-open, .slot, .troop-march) .apex-unit-figure")).toContain(
      "filter: var(--bone-ring);",
    );
    const ring = rule(unitCss, ".apex-unit");
    const tokens = disk.readFileSync(new URL("../theme/tokens.css", import.meta.url), "utf8");
    expect(tokens).not.toContain("--bone-ring");
    expect(ring.match(/drop-shadow\([^)]*\)/g)).toHaveLength(4);
    expect(ring).not.toMatch(/drop-shadow\(\S+ \S+ [1-9]/);
  });
});

describe("les cellules filles d'une armée où marche un APEX (ADR 0116)", () => {
  it("se montrent deux fois plus petites, en gardant leur rang", () => {
    const html = renderToStaticMarkup(
      createElement(TroopIcon, { id: "copepod", size: 24, small: true }),
    );
    expect(html).toContain("is-24 is-still moves-");
    expect(html).toContain(" is-small");
    expect(html).toContain('class="troop-rank is-rank-3"');
  });

  it("10, 12 et 16 px au lieu de 20, 24 et 32", () => {
    expect(rule(troopCss, ".troop-glyph.is-small")).toContain("width: 10px;");
    expect(rule(troopCss, ".troop-glyph.is-24.is-small")).toContain("width: 12px;");
    expect(rule(troopCss, ".troop-glyph.is-32.is-small")).toContain("width: 16px;");
  });

  it("leurs règles se chargent avec l'écran qui les montre, pas au premier chargement (F-15)", () => {
    const army = disk.readFileSync(new URL("./TournamentArmy.tsx", import.meta.url), "utf8");
    expect(army).toContain('import "./TroopGlyphSmall.css";');
    const sheet = disk.readFileSync(new URL("./TroopGlyph.css", import.meta.url), "utf8");
    expect(sheet).not.toContain("is-small");
  });

  it("sans APEX, rien ne change", () => {
    const html = renderToStaticMarkup(createElement(TroopIcon, { id: "hunter", size: 24 }));
    expect(html).not.toContain("is-small");
  });
});
