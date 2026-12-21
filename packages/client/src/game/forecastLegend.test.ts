import { describe, expect, it } from "vitest";
import { FORECAST_ICONS } from "./cutText";
import { FORECAST_LEGEND_ICONS, forecastLegend } from "./forecastLegend";
import { elementTier as tierOf, isVisible } from "./unlock";

describe("le « ? » de la prévision d'un combat (G-60, ADR 0143 point 13)", () => {
  it("nomme chaque icône du verdict, dans la fiche même", () => {
    for (const icon of Object.values(FORECAST_ICONS)) expect(FORECAST_LEGEND_ICONS).toContain(icon);
  });

  it("au palier de la chasse : le verdict, les barres, la bulle, les boutons ; ni « peut-être » ni espion", () => {
    const tier = tierOf("hunt");
    const ids = forecastLegend("fr", tier).map((entry) => entry.id);
    expect(ids).toEqual(
      expect.arrayContaining(["won", "beaten", "attack", "defense", "fit", "add"]),
    );
    expect(ids.includes("maybe")).toBe(isVisible("rivals", tier));
    expect(ids.includes("spy")).toBe(isVisible("spy", tier));
    expect(forecastLegend("fr", tier).every((entry) => entry.text.length > 0)).toBe(true);
  });

  it("plus loin, l'incertain et l'espion aussi, une fois chacun", () => {
    const ids = forecastLegend("en", 99).map((entry) => entry.id);
    expect(ids).toEqual(expect.arrayContaining(["maybe", "spy"]));
    expect(new Set(ids).size).toBe(ids.length);
  });
});
