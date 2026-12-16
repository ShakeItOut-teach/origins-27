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
const world = sheet("./WorldView.css");
const coords = sheet("./CoordsGo.css");
const filters = sheet("./Filters.css");
const band = sheet("./ArrivalBand.css");
const app = sheet("../theme/app.css");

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

/**
 * La rangée des rubriques est fixe, en haut, devant l'océan (ADR 0130) : les boutons de l'océan
 * posés en haut commencent sous elle, et ceux du bas montent au-dessus du bandeau d'arrivée.
 */
describe("les boutons de l'océan, sous la rangée des rubriques (ADR 0130)", () => {
  it.each([
    ["WorldView.css", world, ".lens-world .lens-pill"],
    ["WorldView.css", world, ".lens-world .lens-pill-events"],
    ["CoordsGo.css", coords, ".lens-world .lens-pill.coords-go-open"],
    ["CoordsGo.css", coords, ".coords-go-form"],
    ["Filters.css", filters, ".lens-world .lens-pill.map-filter-open"],
    ["Filters.css", filters, ".map-filter-panel"],
  ])("%s, %s : son haut part de --world-controls", (_file, css, selector) => {
    expect(valueOf(ruleOf(css, selector), "top")).toContain("var(--world-controls)");
  });

  it("sans rangée, ils restent sous la bande du haut, comme avant", () => {
    const own = valueOf(ruleOf(world, ".lens.lens-world"), "--world-controls");
    expect(own).toBe("calc(52px + env(safe-area-inset-top))");
  });

  it("avec la rangée : la barre des compteurs sur le papier, la rangée, moins le haut de l'océan", () => {
    const under = valueOf(
      ruleOf(world, ".page:has(.rubrics) .lens.lens-world"),
      "--world-controls",
    );
    expect(under).toContain("var(--counters-paper-room");
    expect(under).toContain("var(--rubrics-room)");
    expect(under).toContain("- var(--world-top");
  });
});

describe("le zoom et le lieu de l'océan, au-dessus du bandeau d'arrivée (ADR 0130)", () => {
  it.each([".lens-world .lens-corner", ".lens-world .world-place"])(
    "%s monte de --dock-room",
    (selector) => {
      expect(valueOf(ruleOf(world, selector), "bottom")).toContain("var(--dock-room)");
    },
  );

  it("--dock-room vaut la place du bandeau quand il est sur la carte, rien sinon", () => {
    expect(valueOf(ruleOf(app, ".page"), "--dock-room")).toBe("0px");
    const room = valueOf(ruleOf(band, ".page:has(.arrival-band.is-over-map)"), "--dock-room");
    expect(room).toContain("var(--touch)");
  });

  it("l'océan, lui, garde tout l'écran jusqu'à la barre des onglets", () => {
    expect(valueOf(ruleOf(world, ".lens.lens-world"), "inset")).toBe("0 0 var(--tabs-room)");
  });
});
