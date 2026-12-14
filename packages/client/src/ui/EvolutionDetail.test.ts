import { DAY_MS, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EvolutionDetail } from "./EvolutionDetail";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 12 * DAY_MS;

/** Un joueur du palier 8, son Plasmide occupé à exprimer le venin. */
function expressingVenom(): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 8,
    organelles: { ...base.organelles, nucleus: 3, plasmid: 3 },
    research: { evolution: "venom", toLevel: 1, endsAt: NOW + 60_000 },
  };
}

const detail = (lang: "fr" | "en") =>
  renderToStaticMarkup(
    createElement(EvolutionDetail, {
      state: expressingVenom(),
      lang,
      id: "frenzy",
      onOrder: () => undefined,
      onOpenStore: () => undefined,
    }),
  );

describe("le détail d'une évolution, une autre déjà en cours", () => {
  it("nomme l'organite qui l'exprime par sa clé, jamais en dur (G-34)", () => {
    expect(detail("fr")).toContain("Le Plasmide exprime déjà une évolution");
    expect(detail("en")).toContain("The Plasmid is already expressing an evolution");
    expect(detail("fr")).not.toContain("{o:");
  });

  it("reste collée en bas de l'écran sous son arbre (ADR 0085)", () => {
    expect(detail("fr")).toContain('class="tree-detail is-pinned"');
  });
});
