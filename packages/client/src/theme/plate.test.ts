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
const rubrics = sheet("../ui/RubricBar.css");
const counters = sheet("../ui/Counters.css");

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

/** Un nombre de pixels écrit dans une valeur, ou NaN. */
const px = (value: string | null): number => Number(/([\d.]+)px/.exec(value ?? "")?.[1]);
const token = (name: string): number =>
  px(new RegExp(`--${name}:\\s*([^;]+);`).exec(tokens)?.[1] ?? null);

const LENS = ".lens-cell:not(.is-aside),\n.lens-drop";

/**
 * La rangée des rubriques est fixe, en haut, sur la carte aussi (ADR 0130). La goutte et le
 * microscope restent à la même place l'une que l'autre (ADR 0097), et la planche ne commence
 * jamais au-dessus du bas de la rangée.
 */
describe("la planche commence sous la rangée des rubriques (ADR 0130)", () => {
  it("sa distance au haut de la page n'est jamais plus petite que --lens-clear", () => {
    const lens = ruleOf(plate, LENS);
    expect(valueOf(lens, "margin-top")).toBe("var(--lens-top)");
    expect(lens).toMatch(/--lens-top:\s*max\(\s*var\(--lens-clear\),/);
  });

  it("--lens-clear passe le bas de la rangée, son filet compris", () => {
    const clear = valueOf(ruleOf(plate, LENS), "--lens-clear") ?? "";
    expect(clear).toMatch(/^calc\(var\(--space-2\) \+ (\d+)px\)$/);
    const page = token("space-4") + token("space-2") + px(clear.replace("var(--space-2)", ""));
    // La page commence sous les compteurs à --space-4 (ui/Counters.css) ; la rangée, à --space-2.
    expect(valueOf(ruleOf(counters, ".page:has(.counters)"), "padding-top")).toContain(
      "var(--space-4)",
    );
    expect(valueOf(ruleOf(rubrics, ".rubrics"), "top")).toContain("+ var(--space-2)");
    const row = px(valueOf(ruleOf(rubrics, ".rubric"), "min-height")) + 2 * token("line");
    expect(page).toBeGreaterThan(token("space-2") + row);
  });

  it("la rangée ne pousse pas la goutte : elle reste à la place du microscope", () => {
    const pages = ruleOf(
      plate,
      ".page:has(> .lens-cell:not(.is-aside)),\n.page:has(> .lens-drop:not([hidden]))",
    );
    expect(valueOf(pages, "--rubrics-push")).toBe("0px");
  });
});
