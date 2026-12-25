import { MICRO, applyOrder, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BirthQueue } from "./BirthQueue";
import { UndoButton } from "./UndoButton";

const SEASON = 1_800_000_000_000;

function player(): PlayerState {
  const base = createPlayer(7, SEASON, SEASON + 5 * 86_400_000, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 4,
    counters: { ...base.counters, harvests: 10, organellesBuilt: 3, mutationsChosen: 1 },
    organelles: { ...base.organelles, nucleus: 2, mitochondrion: 1, nursery: 1 },
    resources: { sugar: 1000 * MICRO, bricks: 1000 * MICRO, proteins: 1000 * MICRO },
  };
}

function launch(state: PlayerState): PlayerState {
  const result = applyOrder(state, { type: "trainTroop", troop: "hunter", count: 2 }, state.now);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

const html = (state: PlayerState, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(
    createElement(UndoButton, { state, lang, target: "training", onOrder: () => undefined }),
  );

describe("le bouton « Annuler » (QV-12)", () => {
  it("dans la minute, il dit « Annuler », et rien de plus", () => {
    const state = launch(player());
    const said = (lang: "fr" | "en"): string => html(state, lang).replace(/<[^>]*>/g, "");
    expect([said("fr"), said("en")]).toEqual(["Annuler", "Undo"]);
  });

  it("sans lancement, ou la minute passée, il n'existe pas", () => {
    expect(html(player())).toBe("");
    const state = launch(player());
    expect(html({ ...state, now: (state.undo?.until ?? 0) + 1 })).toBe("");
  });

  it("dans la file des naissances : à la place du temps, tant qu'on peut annuler", () => {
    const line = (state: PlayerState): string =>
      renderToStaticMarkup(
        createElement(BirthQueue, {
          ...{ state, lang: "fr", open: false },
          onOpen: () => undefined,
          onOrder: () => undefined,
        }),
      );
    const state = launch(player());
    expect(line(state)).toContain('data-testid="undo-training"');
    expect(line(state)).not.toContain('data-icon="time"');
    const later = { ...state, now: (state.undo?.until ?? 0) + 1 };
    expect(line(later)).not.toContain('data-testid="undo-training"');
    expect(line(later)).toContain('data-icon="time"');
    expect(line(player())).toBe('<div class="births"></div>');
  });
});
