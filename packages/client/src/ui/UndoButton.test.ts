import { MICRO, applyOrder, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TrainingNote } from "./TrainingNote";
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
  it("dans la minute, il dit que tout est rendu et le temps qui reste", () => {
    const state = launch(player());
    const left = Math.ceil(Math.min(60_000, (state.training?.nextAt ?? 0) - state.now) / 1000);
    expect(html(state)).toContain(`Annuler · tout est rendu · ${String(left)} s`);
    expect(html(state, "en")).toContain(`Undo · everything back · ${String(left)} s`);
  });

  it("sans lancement, ou la minute passée, il n'existe pas", () => {
    expect(html(player())).toBe("");
    const state = launch(player());
    expect(html({ ...state, now: (state.undo?.until ?? 0) + 1 })).toBe("");
  });

  it("sous les cellules filles : les naissances en cours, puis le bouton", () => {
    const state = launch(player());
    const note = renderToStaticMarkup(
      createElement(TrainingNote, { state, lang: "fr", onOrder: () => undefined }),
    );
    expect(note).toContain('data-testid="training"');
    expect(note).toContain('data-testid="undo-training"');
    expect(
      renderToStaticMarkup(
        createElement(TrainingNote, { state: player(), lang: "fr", onOrder: () => undefined }),
      ),
    ).toBe("");
  });
});
