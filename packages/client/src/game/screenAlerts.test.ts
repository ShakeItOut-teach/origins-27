import { describe, expect, it } from "vitest";
import { screenAlerts } from "./screenAlerts";

describe("les alertes du repère « Alertes »", () => {
  const calm = { crisis: null, anoxia: null, threat: null };

  it("rien ne menace : aucune alerte", () => {
    expect(screenAlerts(calm)).toEqual([]);
  });

  it("toutes à la fois, dans l'ordre de lecture", () => {
    expect(screenAlerts({ crisis: { phase: "on" }, anoxia: {}, threat: {} })).toEqual([
      "crisis",
      "anoxia",
      "leviathan",
    ]);
  });

  it("une crise annoncée ou en cours compte ; finie, elle ne compte plus", () => {
    expect(screenAlerts({ ...calm, crisis: { phase: "warning" } })).toEqual(["crisis"]);
    expect(screenAlerts({ ...calm, crisis: { phase: "on" } })).toEqual(["crisis"]);
    expect(screenAlerts({ ...calm, crisis: { phase: "done" } })).toEqual([]);
  });

  it("le Léviathan et la zone anoxique, chacun seul", () => {
    expect(screenAlerts({ ...calm, threat: {} })).toEqual(["leviathan"]);
    expect(screenAlerts({ ...calm, anoxia: {} })).toEqual(["anoxia"]);
  });
});
