import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { MutationId } from "@o27/data";
import type { MutationShares } from "../game/mutationShares";
import { MutationCards } from "./MutationChoice";

/** Le choix d'une mutation (QV-18) : la part des espèces sous chaque mutation, quand elle est connue. */
const html = (
  shares: MutationShares,
  lang: "fr" | "en" = "fr",
  picks: readonly MutationId[] = [],
): string =>
  renderToStaticMarkup(
    createElement(MutationCards, {
      options: ["thickWall", "swiftCilia", "thrift"],
      families: false,
      lang,
      picks,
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

  it("un gène touché dit le trait qu'il ouvrira, dans l'ordre du toucher (ADR 0111)", () => {
    const out = html({}, "fr", ["thrift", "thickWall"]);
    expect(out).toMatch(/data-testid="mutation-trait-thrift">1er trait</);
    expect(out).toMatch(/data-testid="mutation-trait-thickWall">2e trait</);
    expect(out).not.toContain("mutation-trait-swiftCilia");
    expect(out.match(/aria-pressed="true"/g)).toHaveLength(2);
  });

  it("parle la langue du joueur", () => {
    expect(html({ thrift: 12 }, "en")).toContain("12% of species");
  });
});
