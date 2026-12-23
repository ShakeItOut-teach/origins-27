import { describe, expect, it } from "vitest";
import { FORECAST_ICONS } from "./cutText";
import { FORECAST_LEGEND_ICONS, forecastLegend, sendLegend } from "./forecastLegend";
import { elementTier as tierOf, isVisible } from "./unlock";

describe("le « ? » de la prévision d'un combat (G-60, ADR 0143 point 13)", () => {
  it("nomme chaque icône du verdict, dans la fiche même", () => {
    for (const icon of Object.values(FORECAST_ICONS)) expect(FORECAST_LEGEND_ICONS).toContain(icon);
  });

  it("au palier de la chasse : le verdict, les barres, la bulle, l'avantage ; ni « peut-être » ni espion", () => {
    const tier = tierOf("hunt");
    const ids = forecastLegend("fr", tier).map((entry) => entry.id);
    expect(ids).toEqual(
      expect.arrayContaining(["won", "beaten", "attack", "defense", "fit", "double"]),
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

  it("dans une fiche d'envoi : ses chiffres d'abord, chaque icône une seule fois", () => {
    const ids = sendLegend("fr", 99, ["proteins", "time", "energy"], true).map((one) => one.id);
    expect(ids.slice(0, 4)).toEqual(["proteins", "time", "energy", "cells"]);
    expect(ids).toEqual(expect.arrayContaining(["won", "defense", "double"]));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("un envoi sans combat n'explique que ce qu'il montre", () => {
    const ids = sendLegend("fr", 99, ["time"], false).map((one) => one.id);
    expect(ids).toEqual(["time", "cells"]);
  });
});
