import { describe, expect, it } from "vitest";
import { POP_ROOM } from "../game/infoRail";

/**
 * Les repères montent dans la barre du haut, en ligne, juste à gauche de la bouée (demande du
 * propriétaire du 15/12/2026 : « mets le calendrier à coté de la bouée, on va gagner de
 * l'espace ! », ADR 0128). Ce qu'ils ouvrent se pose sous la barre, et la page d'onglet descend
 * de sa hauteur au lieu d'être cachée dessous.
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
  it("à la hauteur de la bouée, comptés depuis la droite de l'écran", () => {
    const rail = ruleOf(railCss, ".info-rail");
    const buoy = ruleOf(appCss, ".lang");
    expect(valueOf(rail, "position")).toBe("fixed");
    expect(valueOf(rail, "top")).not.toBeNull();
    expect(valueOf(rail, "top")).toBe(valueOf(buoy, "top"));
    expect(valueOf(rail, "right")).toContain("var(--touch)");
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

  it("la page d'onglet descend de la hauteur de la bulle, mesurée dans la même variable", () => {
    expect(POP_ROOM).toBe("--rail-pop-room");
    const pushed = ruleOf(railCss, ".page:has(.info-rail-pop):has(.rubrics:not(.is-docked))");
    expect(valueOf(pushed, "padding-top")).toContain(`var(${POP_ROOM}`);
    expect(valueOf(pushed, "padding-top")).toContain("var(--counters-room)");
  });
});
