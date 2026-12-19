import { describe, expect, it } from "vitest";

/** Les feuilles de style telles qu'elles sont écrites (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const sheet = (path: string): string => disk.readFileSync(new URL(path, import.meta.url), "utf8");
const plate = sheet("./plate.css");
const tokens = sheet("./tokens.css");

/**
 * Le corps de la première règle écrite pour ce sélecteur exact, commentaires retirés et blancs
 * ramenés à une espace, ou "".
 */
function ruleOf(css: string, selector: string): string {
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");
  const escaped = selector.replace(/\s+/g, " ").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\})\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(bare)?.[1] ?? "";
}

/** La valeur d'une propriété dans le corps d'une règle, ou null. */
function valueOf(rule: string, property: string): string | null {
  return new RegExp(`(?:^|;|\\s)${property}\\s*:\\s*([^;]+);`).exec(rule)?.[1]?.trim() ?? null;
}

const LENS = ".lens-cell:not(.is-aside),\n.lens-drop";

/**
 * La goutte et le microscope restent à la même place l'une que l'autre (ADR 0097), et la planche
 * ne commence jamais trop près de l'en-tête. Épurée (ADR 0138) : ni couronne graduée, ni cadre.
 */
describe("la planche, sous l'en-tête, sans cadre (ADR 0138)", () => {
  it("sa distance au haut de la page n'est jamais plus petite que --lens-clear", () => {
    const lens = ruleOf(plate, LENS);
    expect(valueOf(lens, "margin-top")).toBe("var(--lens-top)");
    expect(lens).toMatch(/--lens-top:\s*max\(\s*var\(--lens-clear\),/);
  });

  it("ni couronne graduée autour d'elle, ni jeton pour la dessiner", () => {
    expect(plate).not.toMatch(/\.lens:not\(\.lens-world\)::(before|after)/);
    expect(tokens).not.toMatch(/--plate-ring-/);
  });
});
