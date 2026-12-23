import { createPlayer } from "@o27/core";
import { ORGANELLE_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HeroHouseLink } from "./HeroHouseLink";

const born = createPlayer(7, 0, 1000, { worldSeed: 3, slot: 4 });

const link = (id: (typeof ORGANELLE_IDS)[number], lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(
    createElement(HeroHouseLink, { state: born, id, lang, onGo: () => undefined }),
  );

describe("la fiche du Symbiosome mène aux héros et à leurs coffres", () => {
  it("dès le premier palier, en français et en anglais", () => {
    expect(link("symbiosome")).toContain("Vos héros et leurs coffres");
    expect(link("symbiosome", "en")).toContain("Your heroes and their chests");
  });

  it("aucun autre organite ne porte ce lien", () => {
    for (const id of ORGANELLE_IDS.filter((one) => one !== "symbiosome")) {
      expect(link(id), id).toBe("");
    }
  });
});
