import type { HeroId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { deserializeState, partyOf, serializeState } from "./index";
import { newMarches } from "./marches";
import { withoutTapBudget } from "./save-former.fixture";
import { SAVE_V54 } from "./saves-demi-energie.fixture";
import { SAVE_V57 } from "./saves-marches.fixture";

const SEVEN: HeroId = "heros-limule";
const broken = (change: object): string =>
  JSON.stringify({ ...(JSON.parse(SAVE_V57) as object), ...change });
const empty = { hero: null, party: {} };

describe("la garde et les marches dans la sauvegarde (ADR 0280, B-20, C-16)", () => {
  it("une partie de la version 54 garde tout, sans garde placée, en marche équilibrée", () => {
    const before = JSON.parse(withoutTapBudget(SAVE_V54)) as { readonly heroes: object };
    const state = deserializeState(SAVE_V54);
    expect(state).toMatchObject({ guards: partyOf(), marches: newMarches() });
    expect(JSON.parse(serializeState(state))).toEqual({ ...before, version: 57 });
  });

  it("une partie de la version 54 se relit sans le compteur du toucher et ne le réécrit plus", () => {
    expect(SAVE_V54).toContain('"tapBudgetAt":');
    const state = deserializeState(SAVE_V54);
    expect(state).not.toHaveProperty("tapBudgetAt");
    expect(serializeState(state)).not.toContain("tapBudgetAt");
    const without = withoutTapBudget(SAVE_V54);
    expect(without).not.toBe(SAVE_V54);
    expect(deserializeState(without)).toEqual(state);
  });

  it("l'exemple figé de la version 57 se relit et se réécrit à l'identique", () => {
    const state = deserializeState(SAVE_V57);
    expect(state.guards).toEqual(partyOf({ armored: 12 }));
    expect(state.marches.custom).toBe(true);
    expect(state.marches.plans.map(({ party }) => party.hunter)).toEqual([20, 10, 0]);
    expect(state.sorties.map((sortie) => ("march" in sortie ? sortie.march : null))).toContain(0);
    expect(serializeState(state)).toBe(SAVE_V57);
  });

  it("plus de gardes que de cellules : la garde se réduit, la partie s'ouvre", () => {
    const state = deserializeState(broken({ guards: { armored: 100_000 } }));
    expect(state.guards).toEqual(partyOf({ armored: state.troops.armored }));
  });

  it("une garde ou une marche abîmée est refusée", () => {
    for (const change of [
      { guards: { hunter: -1 } },
      { guards: { dragon: 1 } },
      { guards: [] },
      { marches: { custom: "oui", plans: [empty, empty, empty] } },
      { marches: { custom: true, plans: [empty] } },
      { marches: { custom: true, plans: [empty, { hero: SEVEN }, empty] } },
      { marches: { custom: true, plans: [empty, { ...empty, hero: "dragon" }, empty] } },
      { marches: { custom: true, plans: [null, empty, empty] } },
    ])
      expect(() => deserializeState(broken(change)), JSON.stringify(change)).toThrow(TypeError);
  });
});
