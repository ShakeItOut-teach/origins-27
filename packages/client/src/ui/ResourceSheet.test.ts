import { capacity, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { OrderType, UiElementId } from "@o27/data";
import { isOrderOpen, isVisible } from "../game/unlock";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ResourceSheet } from "./ResourceSheet";

const state = { ...createPlayer(1, 0, 1000), tier: 4 };
const html = (id: "sugar" | "proteins"): string =>
  renderToStaticMarkup(
    createElement(ResourceSheet, { state, lang: "fr", id, onClose: () => undefined }),
  );

describe("la fiche d'une ressource, touchée dans la barre du haut", () => {
  it("dit ce qu'on a, ce que la réserve garde, ce qui en donne et où en trouver", () => {
    const sugar = html("sugar");
    expect(sugar).toContain('data-testid="resource-stock"');
    expect(sugar).toContain("Votre réserve en garde au plus");
    expect(sugar).toContain('data-testid="resource-makers"');
    expect(sugar).toContain('data-testid="resource-keepers"');
    expect(sugar).toContain("Touchez votre cellule");
  });

  it("ne parle que des chemins ouverts : pas de gisement pour les protéines", () => {
    const proteins = html("proteins");
    expect(proteins).toContain("chassez les proies");
    expect(proteins).not.toContain("gisements");
  });
});

describe("la fiche d'une réserve pleine (5e relecture du gardien)", () => {
  it("ne promet plus de gain par minute, comme la barre des compteurs", () => {
    const making = { ...state, organelles: { ...state.organelles, mitochondrion: 3 } };
    const empty = renderToStaticMarkup(
      createElement(ResourceSheet, {
        state: making,
        lang: "fr",
        id: "sugar",
        onClose: () => undefined,
      }),
    );
    expect(empty).toContain('data-testid="resource-rate"');
    const full = {
      ...making,
      resources: { ...making.resources, sugar: capacity(making, "sugar") },
    };
    const sheet = renderToStaticMarkup(
      createElement(ResourceSheet, {
        state: full,
        lang: "fr",
        id: "sugar",
        onClose: () => undefined,
      }),
    );
    expect(sheet).toContain('data-testid="resource-full"');
    expect(sheet).not.toContain('data-testid="resource-rate"');
  });
});

/** Ce qu'une mécanique s'appelle sur la fiche, et ce qui l'ouvre (null : jamais sur la fiche). */
const NAMED: readonly {
  readonly words: Readonly<Record<"fr" | "en", RegExp>>;
  readonly opens: { readonly ui: UiElementId } | { readonly order: OrderType } | null;
}[] = [
  { words: { fr: /coffre/, en: /chest/ }, opens: { order: "openReward" } },
  { words: { fr: /cadeau/, en: /gift/ }, opens: { order: "claimGift" } },
  { words: { fr: /achat/, en: /purchase/ }, opens: { order: "buyAlliance" } },
  { words: { fr: /pillage/, en: /raid/ }, opens: { ui: "raid" } },
  { words: { fr: /océan/, en: /ocean/ }, opens: { ui: "worldMap" } },
  { words: { fr: /chass/, en: /hunt/ }, opens: { ui: "hunt" } },
  { words: { fr: /goutte/, en: /drop/ }, opens: { ui: "map" } },
  { words: { fr: /ligue/, en: /league/ }, opens: { ui: "leagues" } },
  { words: { fr: /concours/, en: /contest/ }, opens: { ui: "contest" } },
  // Au palier 0, rien ne produit encore : la fiche ne parle pas de production (7e relecture).
  { words: { fr: /production/, en: /production/ }, opens: { ui: "productionRate" } },
  { words: { fr: /défi/, en: /challenge/ }, opens: null },
];

const isOpen = (opens: (typeof NAMED)[number]["opens"], tier: number): boolean =>
  opens !== null && ("ui" in opens ? isVisible(opens.ui, tier) : isOrderOpen(opens.order, tier));

describe("la fiche entière ne nomme rien avant son palier (6e relecture du gardien)", () => {
  it("à chaque palier, réserve pleine ou non, en français et en anglais", () => {
    const named: string[] = [];
    for (let tier = 0; tier <= 29; tier++) {
      const base: PlayerState = { ...createPlayer(1, 0, 1000), tier };
      const full: PlayerState = {
        ...base,
        resources: {
          sugar: capacity(base, "sugar"),
          bricks: capacity(base, "bricks"),
          proteins: capacity(base, "proteins"),
        },
      };
      for (const shown of [base, full]) {
        for (const id of RESOURCE_IDS) {
          for (const lang of ["fr", "en"] as const) {
            const text = renderToStaticMarkup(
              createElement(ResourceSheet, { state: shown, lang, id, onClose: () => undefined }),
            )
              // Le texte lu par le joueur, sans les balises ni leurs attributs.
              .replace(/<[^>]*>/g, " ")
              .toLowerCase();
            for (const { words, opens } of NAMED) {
              if (!isOpen(opens, tier) && words[lang].test(text)) {
                named.push(`palier ${String(tier)}, ${id}, ${lang} : ${words[lang].source}`);
              }
            }
          }
        }
      }
    }
    expect(named).toEqual([]);
  });
});
