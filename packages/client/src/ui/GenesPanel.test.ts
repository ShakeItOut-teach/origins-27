import { MICRO, createPlayer, geneRowOffer } from "@o27/core";
import type { GeneRowOffer, PlayerState } from "@o27/core";
import type { MutationId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ApexAnnounce } from "./ApexAnnounce";
import { ApexAnnounceSheet } from "./ApexAnnounceSheet";
import { GeneRowTake } from "./GeneRowTake";
import { GenesPanel } from "./GenesPanel";
import { MutationChoice } from "./MutationChoice";
import type { GameStore } from "../game/store";

/**
 * La grille des gènes à l'écran (ADR 0112) : la rubrique Gènes, le bloc qui prend une ligne, la
 * fenêtre de la première ligne et celle de l'APEX.
 */
const T0 = 1_800_000_000_000;
const nothing = (): void => undefined;

function player(change: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 4,
    resources: { sugar: 1_000_000 * MICRO, bricks: 0, proteins: 0 },
    ...change,
  };
}

const panel = (state: PlayerState, families = false): string =>
  renderToStaticMarkup(
    createElement(GenesPanel, { state, lang: "fr", families, onOrder: nothing }),
  );

function offerOf(state: PlayerState): GeneRowOffer {
  const offer = geneRowOffer(state);
  if (offer === null) throw new Error("aucune ligne");
  return offer;
}

const take = (state: PlayerState, picks: readonly MutationId[]): string =>
  renderToStaticMarkup(
    createElement(GeneRowTake, {
      state,
      lang: "fr",
      offer: offerOf(state),
      picks,
      onPicks: nothing,
      onTake: nothing,
    }),
  );

describe("la rubrique Gènes : la grille", () => {
  it("trois lignes de quatre médaillons ; la ligne ouverte en haut, les autres au cadenas", () => {
    const html = panel(player());
    expect(html.match(/data-testid="gene-row-\d"/g)).toHaveLength(3);
    expect(html.match(/data-look="/g)).toHaveLength(12);
    // Chaque gène a son icône gravée ; un gène fermé porte le cadenas gravé (G-01, G-07).
    expect(html.match(/data-glyph="gene-[a-zA-Z]+"/g)).toHaveLength(12);
    expect(html.match(/data-glyph="screen-lock"/g)).toHaveLength(8);
    expect(html.match(/data-look="open"/g)).toHaveLength(4);
    expect(html.match(/data-look="locked"/g)).toHaveLength(8);
    expect(html).toContain('data-testid="gene-row-opens-2"');
    expect(html).toContain("S’ouvre au jour");
    expect(html).toContain('data-testid="mutation-take"');
    expect(html).not.toContain("palier");
  });

  it("une ligne prise : deux gènes pris et leur trait, deux écartés, la légende des traits", () => {
    const html = panel(player({ mutations: ["swiftCilia", "thickWall"] }));
    expect(html.match(/data-look="owned"/g)).toHaveLength(2);
    expect(html.match(/data-look="discarded"/g)).toHaveLength(2);
    expect(html.match(/>Écarté</g)).toHaveLength(2);
    expect(html).toContain(">1er trait<");
    expect(html).toContain(">2e trait<");
    expect(html).toContain('data-trait="first"');
    expect(html).toContain('data-trait="second"');
    expect(html).toContain('data-testid="gene-grid-legend"');
    // Rien à prendre avant la ligne suivante.
    expect(html).not.toContain('data-testid="mutation-take"');
  });

  it("les familles en tête de colonne, et la lignée dans le détail, à leur palier seulement", () => {
    const before = panel(player());
    expect(before).not.toContain("gene-family-");
    const after = panel(player({ tier: 8 }), true);
    expect(after.match(/data-testid="gene-family-/g)).toHaveLength(4);
    expect(after).toContain('data-testid="family-detail-');
    expect(after).toContain("ouvrent sa lignée");
  });

  it("la ligne suivante sans Plasmide : le refus nomme l'organite à bâtir", () => {
    const html = panel(player({ tier: 8, mutations: ["swiftCilia", "thickWall"] }));
    expect(html).toContain('data-testid="need-');
    expect(html).toMatch(/disabled=""[^>]*data-testid="mutation-take"/);
  });
});

describe("prendre une ligne", () => {
  it("rien de touché : le bouton éteint dit combien de gènes toucher", () => {
    const html = take(player(), []);
    expect(html).toContain("Touchez encore 2 gènes.");
    expect(html).toMatch(/disabled=""[^>]*data-testid="mutation-take"/);
    expect(html).not.toContain('data-testid="genes-swap"');
    expect(html).toContain("Prendre ces 2 gènes");
  });

  it("deux gènes touchés : croiser les traits, le prix, et le bouton allumé", () => {
    const html = take(player(), ["swiftCilia", "thickWall"]);
    expect(html).toContain('data-testid="genes-swap"');
    expect(html).toContain('data-testid="genes-price-sugar"');
    expect(html).not.toMatch(/disabled=""[^>]*data-testid="mutation-take"/);
    expect(html).not.toContain("Touchez encore");
  });

  it("trop pauvre : le prix en garance et ce qui manque, le bouton éteint", () => {
    const poor = player({ resources: { sugar: 0, bricks: 0, proteins: 0 } });
    const html = take(poor, ["swiftCilia", "thickWall"]);
    expect(html).toMatch(/data-testid="genes-price-sugar" data-missing=""/);
    expect(html).toContain('data-testid="missing-brief"');
    expect(html).toMatch(/disabled=""[^>]*data-testid="mutation-take"/);
  });
});

describe("la fenêtre de la première ligne", () => {
  const choice = (state: PlayerState): string =>
    renderToStaticMarkup(
      createElement(MutationChoice, {
        state,
        families: false,
        lang: "fr",
        onOrder: nothing,
        community: null,
      }),
    );

  it("les quatre gènes de la première ligne, et la croix gravée qui ferme (G-17)", () => {
    const html = choice(player({ tier: 2 }));
    expect(html).toContain('data-testid="mutation-choice"');
    expect(html.match(/data-testid="mutation-[a-zA-Z]+"/g)).toEqual([
      'data-testid="mutation-choice"',
      'data-testid="mutation-fastMetabolism"',
      'data-testid="mutation-digestivePouch"',
      'data-testid="mutation-swiftCilia"',
      'data-testid="mutation-thickWall"',
      'data-testid="mutation-take"',
    ]);
    expect(html).toContain('data-testid="glyph-close"');
    // Le voile ferme aussi : le fond touchable du dialogue est là.
    expect(html).toContain('data-testid="dialog-backdrop"');
  });

  it("une ancienne partie avec un gène déjà porté : il n'est plus proposé", () => {
    const html = choice(player({ tier: 2, mutations: ["thickWall"] }));
    expect(html).not.toContain('data-testid="mutation-thickWall"');
    expect(html).toContain("Prendre ce gène");
  });
});

describe("la fenêtre de l'APEX", () => {
  it("rien tant que la dernière ligne n'est pas prise", () => {
    const store = { onEvents: () => nothing } as unknown as GameStore;
    const html = renderToStaticMarkup(
      createElement(ApexAnnounce, { store, state: player(), lang: "fr" }),
    );
    expect(html).toBe("");
  });

  it("la fenêtre montre la lignée, sa gravure et son nom, et se ferme par la croix", () => {
    const html = renderToStaticMarkup(
      createElement(ApexAnnounceSheet, {
        lang: "fr",
        lineage: "pterosaur",
        onClose: () => undefined,
      }),
    );
    expect(html).toContain('data-testid="apex-announce"');
    expect(html).toContain('data-lineage="pterosaur"');
    expect(html).toContain("Ptérosaure");
    expect(html).toContain("fossil-figure");
    expect(html).toContain("glyph-close");
  });
});
