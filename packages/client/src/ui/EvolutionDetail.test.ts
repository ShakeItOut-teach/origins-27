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
    evolutions: { ...base.evolutions, venom: 3 },
    research: { evolution: "venom", toLevel: 4, endsAt: NOW + 60_000 },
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
      onChoose: () => undefined,
    }),
  );

describe("le détail d'une évolution, une autre déjà en cours", () => {
  it("nomme l'organite qui l'exprime par sa clé, jamais en dur (G-34)", () => {
    expect(detail("fr")).toContain("Le Plasmide exprime déjà une évolution");
    expect(detail("en")).toContain("The Plasmid is already expressing an evolution");
    expect(detail("fr")).not.toContain("{o:");
  });
});

describe("ce qui empêche une évolution, collé à son bouton", () => {
  const act = (state: PlayerState): string =>
    renderToStaticMarkup(
      createElement(EvolutionDetail, {
        ...{ state, lang: "fr", id: "frenzy" },
        onOrder: () => undefined,
        onOpenStore: () => undefined,
        onChoose: () => undefined,
      }),
    ).split('class="tree-detail-act"')[1] ?? "";

  it("une autre s'exprime, ou elle est trop chère : la raison est au-dessus du prix", () => {
    const busy = act(expressingVenom());
    expect(busy).toContain("exprime déjà une évolution");
    const poor = act({
      ...expressingVenom(),
      research: null,
      resources: { sugar: 0, bricks: 0, proteins: 0 },
    });
    expect(poor).toContain('data-testid="missing-hint"');
    for (const [html, why] of [
      [busy, "exprime déjà"],
      [poor, "missing-hint"],
    ] as const) {
      expect(html.indexOf(why)).toBeLessThan(html.indexOf('class="costs"'));
      expect(html).toMatch(/<button[^>]*disabled=""[^>]*data-testid="express-frenzy"/);
    }
  });
});

describe("une case fermée par celle d'en dessous", () => {
  const closed = (lang: "fr" | "en"): string => {
    const state = expressingVenom();
    return renderToStaticMarkup(
      createElement(EvolutionDetail, {
        state: { ...state, research: null, evolutions: { ...state.evolutions, venom: 2 } },
        lang,
        id: "frenzy",
        onOrder: () => undefined,
        onOpenStore: () => undefined,
        onChoose: () => undefined,
      }),
    );
  };

  it("nomme la case à monter, en lien, sans prix ni bouton", () => {
    expect(closed("fr")).toContain("Il vous manque\u00A0: ");
    expect(closed("fr")).toContain("Toxines 3</button>");
    expect(closed("en")).toContain("Toxins 3</button>");
    expect(closed("fr")).toContain('data-testid="need-venom"');
    expect(closed("fr")).not.toContain("express-frenzy");
    expect(closed("fr")).not.toContain('class="costs"');
  });
});

describe("une évolution lancée avant la règle", () => {
  it("dit qu'elle s'exprime, pas ce qui lui manque", () => {
    const state = expressingVenom();
    const html = renderToStaticMarkup(
      createElement(EvolutionDetail, {
        state: {
          ...state,
          evolutions: { ...state.evolutions, pursuit: 1, ferocity: 0 },
          research: { evolution: "ferocity", toLevel: 1, endsAt: NOW + 60_000 },
        },
        lang: "fr",
        id: "ferocity",
        onOrder: () => undefined,
        onOpenStore: () => undefined,
        onChoose: () => undefined,
      }),
    );
    expect(html).toContain("S’exprime en ce moment");
    expect(html).not.toContain('data-testid="missing-evolution"');
  });
});

describe("le détail d'une évolution au plancher (T1-63)", () => {
  /** Le Noyau poussé très haut : les chantiers sont déjà au plancher, Réparation rapide au 10. */
  function floored(): PlayerState {
    const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
    return {
      ...base,
      tier: 8,
      organelles: { ...base.organelles, nucleus: 60, plasmid: 20 },
      evolutions: { ...base.evolutions, repair: 10 },
    };
  }

  const shown = (state: PlayerState, lang: "fr" | "en") =>
    renderToStaticMarkup(
      createElement(EvolutionDetail, {
        state,
        lang,
        id: "repair",
        onOrder: () => undefined,
        onOpenStore: () => undefined,
        onChoose: () => undefined,
      }),
    );

  it("dit « plancher atteint » : le niveau suivant n'apporte rien", () => {
    expect(shown(floored(), "fr")).toContain(
      "Plancher atteint\u00A0: le niveau suivant n’apporte rien de plus",
    );
    expect(shown(floored(), "en")).toContain("Floor reached: the next level adds nothing more");
  });

  it("ne le dit pas tant qu'un niveau raccourcit encore les chantiers", () => {
    expect(shown(expressingVenom(), "fr")).not.toContain('data-testid="evolution-floor"');
  });
});
