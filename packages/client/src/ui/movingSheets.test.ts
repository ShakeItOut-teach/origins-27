import { DAY_MS, MICRO, createPlayer, partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MigrateSheet } from "./MigrateSheet";
import { PreySheet } from "./PreySheet";

/**
 * Pendant un petit déplacement (R-141), aucune cellule ne sort et on ne remonte pas : la fiche
 * le dit, et son bouton attend l'arrivée. Les autres fiches passent par les mêmes fonctions
 * (`game/blocked.ts`), testées une à une.
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 26 * DAY_MS;
const WAIT = "Un trajet est déjà en cours";

function player(moving: boolean): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 6,
    energy: 50,
    troops: partyOf({ hunter: 3 }),
    resources: { sugar: 40_000 * MICRO, bricks: 40_000 * MICRO, proteins: 300 * MICRO },
    move: moving ? { x: 3, y: 4, startsAt: NOW - 60_000, arrivesAt: NOW + 3_600_000 } : null,
  };
}

const disabled = (html: string, testId: string): boolean =>
  new RegExp(`<button[^>]*disabled[^>]*data-testid="${testId}"`).test(html);

describe("pendant un trajet, les fiches attendent l'arrivée", () => {
  const migrate = (state: PlayerState): string =>
    renderToStaticMarkup(
      createElement(MigrateSheet, {
        state,
        lang: "fr",
        onClose: () => undefined,
        onOrder: () => true,
        onOpenStore: () => undefined,
        onMoved: () => undefined,
      }),
    );

  const prey = (state: PlayerState): string =>
    renderToStaticMarkup(
      createElement(PreySheet, {
        state,
        lang: "fr",
        target: { id: "h:3,4", kind: "soft" },
        offerOf: () => ({
          power: 1,
          proteins: MICRO,
          energy: 1,
          durationMs: 60_000,
          restMs: 60_000,
        }),
        title: "Proie",
        order: (party) => ({ type: "sendHunt", prey: "h:3,4", party }),
        onClose: () => undefined,
        onOrder: () => true,
      }),
    );

  it("« Remonter »", () => {
    expect(migrate(player(false))).not.toContain(WAIT);
    expect(disabled(migrate(player(false)), "migrate-send")).toBe(false);
    expect(migrate(player(true))).toContain(WAIT);
    expect(disabled(migrate(player(true)), "migrate-send")).toBe(true);
  });

  it("une chasse", () => {
    expect(prey(player(false))).not.toContain(WAIT);
    expect(disabled(prey(player(false)), "prey-send")).toBe(false);
    expect(prey(player(true))).toContain(WAIT);
    expect(disabled(prey(player(true)), "prey-send")).toBe(true);
  });
});
