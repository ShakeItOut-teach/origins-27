import { describe, expect, it } from "vitest";
import { flagLook } from "./flagLook";

describe("un état rendu, la classe et l'attribut d'un même appel (F-22)", () => {
  it("chaque état présent donne sa classe et son attribut ; un état absent, ni l'un ni l'autre", () => {
    const look = flagLook({ low: true, beside: false, joined: true });
    expect(look.className).toBe("is-low is-joined");
    expect(look.data).toEqual({
      "data-low": "true",
      "data-beside": undefined,
      "data-joined": "true",
    });
  });

  it("aucun état : ni classe, ni attribut", () => {
    expect(flagLook({ away: false })).toEqual({ className: "", data: { "data-away": undefined } });
  });
});
