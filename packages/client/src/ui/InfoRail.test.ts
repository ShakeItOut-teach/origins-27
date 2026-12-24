import { describe, expect, it } from "vitest";
import { layerNumber } from "../game/sheetRules";

/**
 * Les repères montent dans la barre du haut, en ligne, juste à gauche de la bouée (demande du
 * propriétaire du 15/12/2026 : « mets le calendrier à coté de la bouée, on va gagner de
 * l'espace ! », ADR 0128), à gauche de l'aide et de « Ma partie » (ADR 0138). Ce qu'ils ouvrent se
 * pose sous la barre, devant la page, qui ne bouge pas (ADR 0130).
 */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const railCss = disk.readFileSync(new URL("./InfoRail.css", import.meta.url), "utf8");
const appCss = disk.readFileSync(new URL("../theme/app.css", import.meta.url), "utf8");

/** Le corps de la première règle CSS écrite pour ce sélecteur exact, ou "". */
function ruleOf(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\}|\\*\\/)\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? "";
}

/** La valeur d'une propriété dans le corps d'une règle, ou null. */
function valueOf(rule: string, property: string): string | null {
  return new RegExp(`(?:^|;|\\s)${property}\\s*:\\s*([^;]+);`).exec(rule)?.[1]?.trim() ?? null;
}

describe("les repères, dans la barre du haut", () => {
  it("à la hauteur de l'aide, comptés depuis la droite de l'écran", () => {
    const rail = ruleOf(railCss, ".info-rail");
    const buoy = ruleOf(appCss, ".lang,\n.account-open");
    expect(valueOf(rail, "position")).toBe("fixed");
    expect(valueOf(rail, "top")).not.toBeNull();
    expect(valueOf(rail, "top")).toBe(valueOf(buoy, "top"));
    expect(valueOf(rail, "right")).toContain("2 * 44px");
    expect(valueOf(rail, "left")).toBeNull();
  });

  it("en ligne, et non plus en colonne", () => {
    expect(valueOf(ruleOf(railCss, ".info-rail-list"), "flex-direction")).toBe("row");
  });

  it("la page ne leur garde plus de colonne à gauche, à aucune largeur", () => {
    expect(railCss).not.toMatch(/padding-left/);
    expect(railCss).not.toMatch(/--tabs-side/);
  });

  it("ce qu'ouvre un repère se pose sous la barre des compteurs", () => {
    const pop = ruleOf(railCss, ".info-rail-pop");
    expect(valueOf(pop, "position")).toBe("fixed");
    expect(valueOf(pop, "top")).toContain("var(--counters-room)");
  });

  it("la bulle se pose devant la page : rien ne descend (ADR 0130)", () => {
    expect(railCss).not.toMatch(/--rail-pop-room/);
    expect(railCss).not.toMatch(/\.rubrics/);
    expect(railCss).not.toMatch(/padding-top/);
  });

  it("un compte se lit à côté de son icône, jamais posé dessus (ADR 0177)", () => {
    const count = ruleOf(railCss, ".info-rail-count");
    expect(count).not.toBe("");
    expect(valueOf(count, "position")).toBeNull();
    expect(valueOf(count, "background")).toBeNull();
    expect(valueOf(count, "white-space")).toBe("nowrap");
    const button = ruleOf(railCss, ".info-rail-button.has-count");
    expect(valueOf(button, "display")).toBe("flex");
    expect(valueOf(button, "height")).toBeNull();
  });

  it("le nom de la zone laisse au compte la largeur qu'il prend (ADR 0177)", () => {
    const dayCss = disk.readFileSync(new URL("./SeasonDay.css", import.meta.url), "utf8");
    for (const [button, page] of [
      [".info-rail-button.has-count", ".page:has(.info-rail-button.has-count)"],
      [".info-rail-button.has-count.is-long", ".page:has(.info-rail-button.has-count.is-long)"],
    ] as const) {
      const extra = valueOf(ruleOf(dayCss, page), "--top-count") ?? "?";
      const steps = extra.match(/var\(--space-\d\)/g) ?? [];
      expect(steps.length).toBeGreaterThan(0);
      expect(valueOf(ruleOf(railCss, button), "width")).toBe(`calc(44px + ${steps.join(" + ")})`);
    }
    expect(valueOf(ruleOf(dayCss, ".season-day"), "max-width")).toContain("var(--top-count, 0px)");
  });

  it("devant l'en-tête, sur la couche des boutons du haut", () => {
    const tokens = disk.readFileSync(new URL("../theme/tokens.css", import.meta.url), "utf8");
    const layer = (name: string): number => layerNumber(tokens, `var(--layer-${name})`);
    expect(valueOf(ruleOf(railCss, ".info-rail"), "z-index")).toBe("var(--layer-top-bar)");
    expect(layer("top-bar")).toBeGreaterThan(layer("counters"));
  });
});
