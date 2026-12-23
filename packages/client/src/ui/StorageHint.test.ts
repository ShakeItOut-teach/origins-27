import { capacity, createPlayer, maxLevelOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { ResourceId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { StorageHint } from "./StorageHint";

/** L'aide de la réserve : un prix trop gros mène à la Vacuole, ou dit le chemin qui reste (G-38). */
const SEASON = 1_800_000_000_000;
const base = createPlayer(7, SEASON, SEASON + 1000);
const tooBig = (state: PlayerState): Record<ResourceId, number> =>
  Object.fromEntries(RESOURCE_IDS.map((id) => [id, capacity(state, id) + 1])) as Record<
    ResourceId,
    number
  >;
const hint = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(StorageHint, {
      state,
      cost: tooBig(state),
      lang: "fr",
      onOpenStore: () => undefined,
    }),
  );

describe("l'aide de la réserve", () => {
  it("la Vacuole peut monter : le bouton mène à sa fiche", () => {
    const state = { ...base, organelles: { ...base.organelles, vacuole: 3 } };
    expect(hint(state)).toContain("votre Vacuole.");
    expect(hint(state)).toContain("Améliorer la Vacuole");
    expect(hint(state)).toContain('data-testid="storage-hint-open"');
  });

  it("la Vacuole au plus haut sous l'eau : plus de bouton, le chemin qui reste", () => {
    const top = maxLevelOf(base, "vacuole");
    const state = { ...base, organelles: { ...base.organelles, vacuole: top } };
    const html = hint(state);
    expect(html).not.toContain("Améliorer la Vacuole");
    expect(html).not.toContain('data-testid="storage-hint-open"');
    expect(html).toContain("Grandes réserves");
  });
});
