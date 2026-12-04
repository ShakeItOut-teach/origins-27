import { describe, expect, it } from "vitest";
import { bannerLabel, bannerTag } from "./banner";

describe("le nom d'une bannière", () => {
  it("écrit le sigle en capitales, entre crochets", () => {
    expect(bannerTag("fr", "krk")).toBe("[KRK]");
    expect(bannerTag("en", "nox")).toBe("[NOX]");
  });

  it("met le sigle devant le nom, dans la langue du joueur", () => {
    expect(bannerLabel("fr", "krk")).toBe("[KRK] Le Kraken");
    expect(bannerLabel("fr", "nox")).toBe("[NOX] La Nuit");
  });
});
