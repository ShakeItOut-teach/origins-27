import { describe, expect, it } from "vitest";
import { railLegend } from "./railLegend";
import { translate } from "./text";

/**
 * Le « ? » des repères de l'en-tête (G-60) : chaque compte à rebours y dit ce qu'il compte sur
 * cet écran — la prochaine frappe, la crise qui arrive, le temps qui reste —, une fois chacun.
 */
describe("la légende des repères", () => {
  it("la frappe et la crise annoncée disent ce qu'elles comptent, pas l'attaque ni l'approche d'un récit", () => {
    const legend = railLegend("fr", ["attack", "approach", "time", "attack"]);
    expect(legend.map((entry) => entry.id)).toEqual(["attack", "approach", "time"]);
    expect(legend.map((entry) => entry.text)).toEqual([
      translate("fr", "legend.nextStrike"),
      translate("fr", "legend.crisisSoon"),
      translate("fr", "legend.time"),
    ]);
    expect(legend[0]?.text).not.toBe(translate("fr", "legend.attack"));
  });

  it("rien à compter, rien à nommer", () => {
    expect(railLegend("en", [undefined])).toEqual([]);
  });
});
