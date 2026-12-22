import { describe, expect, it } from "vitest";
import { descentStops, sceneBar, waterToken } from "./arrivalScreen";
import { paintBar } from "./browserBar";
import type { BarPage } from "./browserBar";

/** Une page d'essai : une balise, et des jetons écrits comme le navigateur les rend. */
function pageWith(tokens: Record<string, string>, meta: { content: string } | null): BarPage {
  return { meta, token: (name) => tokens[name] ?? "" };
}

describe("la barre du navigateur prend la couleur d'un jeton", () => {
  it("peint la balise de la valeur du jeton, puis rend celle d'avant", () => {
    const meta = { content: "#0a0d13" };
    const undo = paintBar(pageWith({ "--cut-water-4": " #1d1a14" }, meta), "--cut-water-4");
    expect(meta.content).toBe("#1d1a14");
    undo();
    expect(meta.content).toBe("#0a0d13");
  });

  it("un écran après l'autre : chacun rend la couleur qu'il a trouvée", () => {
    const meta = { content: "#0a0d13" };
    const page = pageWith({ "--cut-water-4": "#1d1a14", "--cut-water-0": "#070a10" }, meta);
    const first = paintBar(page, "--cut-water-4");
    first();
    const second = paintBar(page, "--cut-water-0");
    expect(meta.content).toBe("#070a10");
    second();
    expect(meta.content).toBe("#0a0d13");
  });

  it("un jeton sans valeur, ou une page sans balise, ne change rien", () => {
    const meta = { content: "#0a0d13" };
    paintBar(pageWith({}, meta), "--absent")();
    expect(meta.content).toBe("#0a0d13");
    expect(() => {
      paintBar(pageWith({ "--bar": "#0a0d13" }, null), "--bar")();
    }).not.toThrow();
  });
});

describe("pendant l'arrivée, la barre prend l'eau du haut de l'écran", () => {
  it("l'objectif est sur la terre ferme, la naissance tout au fond", () => {
    const stops = descentStops();
    expect(sceneBar("apex")).toBe(waterToken(stops[0]?.zone ?? -1));
    expect(sceneBar("apex")).toBe("--cut-water-4");
    expect(sceneBar("birth")).toBe("--cut-water-0");
  });

  it("la descente donne elle-même sa couleur, palier par palier", () => {
    expect(sceneBar("descent")).toBeNull();
  });
});
