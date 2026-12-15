// L'entrée d'un APEX dans le tournoi (ADR 0111, décisions 2 et 6) et son unité APEX.
import { MUTATION_IDS, TOURNAMENT } from "@o27/data";
import { describe, expect, it } from "vitest";
import { partyOf } from "./hunt";
import { cellPower } from "./power";
import { apexUnit, tournamentEntry } from "./tournament-entry";
import { apexLineage } from "./apex";
import { apexPlayer } from "./tournament.fixture";
import type { PlayerState } from "./types";

describe("l'unité APEX", () => {
  it("vaut une part de la puissance de la cellule, selon la lignée", () => {
    const state = apexPlayer();
    const split = TOURNAMENT.lineages[apexLineage(state)];
    expect(apexUnit(state)).toEqual({
      attack: Math.floor((cellPower(state) * split.attackPercent) / 100),
      defense: Math.floor((cellPower(state) * split.defensePercent) / 100),
    });
  });

  it("grandit avec les mutations et les évolutions", () => {
    const state = apexPlayer();
    const mutated = { ...state, mutations: MUTATION_IDS.slice(0, 4) };
    const evolved = { ...state, evolutions: { ...state.evolutions, venom: 5 } };
    const total = (unit: { attack: number; defense: number }) => unit.attack + unit.defense;
    expect(total(apexUnit(mutated))).toBeGreaterThan(total(apexUnit(state)));
    expect(total(apexUnit(evolved))).toBeGreaterThan(total(apexUnit(state)));
  });
});

describe("l'entrée d'un APEX dans le tournoi", () => {
  it("n'existe pas sans sortie des eaux achevée", () => {
    expect(tournamentEntry(apexPlayer({ apex: null }))).toBeNull();
    expect(tournamentEntry(apexPlayer({ apex: { endsAt: 9_000, place: 0 } }))).toBeNull();
  });

  it("fige l'armée, les bonus, la bannière et l'instant de la sortie des eaux", () => {
    const state = apexPlayer();
    const found = tournamentEntry(state);
    expect(found).not.toBeNull();
    expect(found?.slot).toBe(state.slot);
    expect(found?.human).toBe(true);
    expect(found?.landedAt).toBe(5_000);
    expect(found?.banner).toBeNull();
    expect(found?.troops).toEqual(partyOf({ hunter: 200, guardian: 30 }));
    expect(found?.apex).toEqual(apexUnit(state));
  });

  it("compte les cellules en route, sans les mortes", () => {
    const state = apexPlayer();
    const raided: PlayerState = {
      ...state,
      escort: {
        attack: "a1",
        slot: 9,
        party: partyOf({ toxic: 12 }),
        startedAt: 0,
        arrivesAt: 10,
        returnsAt: 20,
        losses: partyOf({ toxic: 2 }),
        held: false,
      },
    };
    expect(tournamentEntry(raided)?.troops).toEqual(
      partyOf({ hunter: 200, guardian: 30, toxic: 10 }),
    );
  });

  it("ne touche pas à la partie, et deux appels donnent la même entrée", () => {
    const state = Object.freeze(apexPlayer());
    expect(tournamentEntry(state)).toEqual(tournamentEntry(state));
    expect(state.troops.hunter).toBe(200);
  });
});
