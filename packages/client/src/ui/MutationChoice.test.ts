import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { MutationShares } from "../game/mutationShares";
import { MutationCards } from "./MutationChoice";

/** Le choix d'une mutation (QV-18) : la part des espèces sous chaque mutation, quand elle est connue. */
const html = (shares: MutationShares, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(
    createElement(MutationCards, {
      options: ["thickWall", "swiftCilia", "thrift"],
      families: false,
      lang,
      picked: null,
      shares,
      onPick: () => undefined,
    }),
  );

describe("MutationCards", () => {
  it("écrit la part sous chaque mutation connue, et rien sous les autres", () => {
    const out = html({ thickWall: 38, swiftCilia: 0 });
    expect(out).toContain('data-testid="mutation-share-thickWall"');
    expect(out).toContain("38 % des espèces");
    expect(out).toContain('data-testid="mutation-share-swiftCilia"');
    expect(out).toContain("0 % des espèces");
    expect(out).not.toContain('data-testid="mutation-share-thrift"');
  });

  it("n'écrit aucune part sans réponse du serveur (hors ligne, ou moins de 20 joueurs)", () => {
    expect(html({})).not.toContain("mutation-share");
  });

  it("parle la langue du joueur", () => {
    expect(html({ thrift: 12 }, "en")).toContain("12% of species");
  });
});
