import { describe, expect, it } from "vitest";
import { advance, applyOrder, deserializeState, partySize, serializeState } from "./index";
import { SAVE_V34_COMPANION, SAVE_V34_TAMING, SAVE_V35 } from "./saves-compagnon.fixture";
import { inHalfPoints, renumbered, withExperience, withoutCounter } from "./save-former.fixture";
import { findPredator } from "./predators";
import { firstSortie } from "./sorties";

type Raw = Record<string, unknown>;

const parsed = (save: string): Raw => JSON.parse(save) as Raw;
const again = (save: string): Raw => parsed(serializeState(deserializeState(save)));

describe("une partie d'avant, avec un compagnon (ADR 0170, B-20)", () => {
  it("se relit sans lui ; ses réserves, ses gènes, ses héros et ses troupes n'ont pas changé", () => {
    const before = parsed(inHalfPoints(withExperience(withoutCounter(SAVE_V34_COMPANION))));
    expect(before.companion).not.toBeNull();
    const after = again(SAVE_V34_COMPANION);
    expect(after).not.toHaveProperty("companion");
    for (const key of ["resources", "mutations", "heroes", "troops", "sorties"]) {
      expect(after[key], key).toEqual(before[key]);
    }
    expect(after.organelles).toEqual({ ...(before.organelles as Raw), spliceosome: 0 });
  });

  it("son tuto déjà récompensé est oublié, sans casser la relecture ; un tuto inconnu la casse", () => {
    expect(parsed(SAVE_V34_COMPANION).tutorialRewards).toEqual(["Companion"]);
    expect(deserializeState(SAVE_V34_COMPANION).tutorialRewards).toEqual([]);
    const odd = JSON.stringify({ ...parsed(SAVE_V34_COMPANION), tutorialRewards: ["Dragon"] });
    expect(() => deserializeState(odd)).toThrow(TypeError);
  });

  it("un compagnon abîmé n'empêche plus de relire la partie", () => {
    const odd = JSON.stringify({ ...parsed(SAVE_V34_COMPANION), companion: 7 });
    expect(deserializeState(odd)).toEqual(deserializeState(SAVE_V34_COMPANION));
  });
});

describe("l'exemple figé de la version 35", () => {
  it("une partie de la version 35 ne change que de numéro, gagne l'expérience, à zéro, et oublie le compteur du garanti (B-20)", () => {
    expect(parsed(SAVE_V35).version).toBe(35);
    expect(serializeState(deserializeState(SAVE_V35))).toBe(
      renumbered(withExperience(withoutCounter(SAVE_V35)), 35, deserializeState(SAVE_V35)),
    );
  });
});

describe("un apprivoisement en cours devient une chasse ordinaire", () => {
  const state = deserializeState(SAVE_V34_TAMING);
  const hunt = firstSortie(state, "hunt");
  if (hunt === null) throw new Error("chasse attendue");

  it("mêmes horaires, même groupe, et les protéines de la bête au lieu d'un compagnon", () => {
    const [before] = parsed(inHalfPoints(SAVE_V34_TAMING)).sorties as readonly Raw[];
    if (before === undefined) throw new Error("sortie attendue");
    const { taming, proteins, ...rest } = before;
    expect(taming).toBe(1);
    expect(proteins).toBe(0);
    const [after] = again(SAVE_V34_TAMING).sorties as readonly Raw[];
    const prize = findPredator(state.worldSeed, hunt.prey, hunt.startedAt)?.proteins;
    expect(prize).toBeGreaterThan(0);
    expect(after).toEqual({ ...rest, proteins: prize });
  });

  it("gagnée, elle rapporte ; les cellules filles survivantes rentrent", () => {
    const arrived = advance(state, hunt.arrivesAt).state;
    const struck = applyOrder(arrived, { type: "strikeHunt" }, hunt.arrivesAt);
    if (!struck.ok) throw new Error(struck.error);
    const outcome = firstSortie(struck.state, "hunt")?.outcome;
    expect(outcome?.won).toBe(true);
    const home = advance(struck.state, hunt.returnsAt).state;
    expect(home.sorties).toEqual([]);
    expect(home.resources.proteins).toBeGreaterThan(struck.state.resources.proteins);
    const back = partySize(hunt.party) - partySize(outcome?.losses ?? hunt.party);
    expect(partySize(home.troops)).toBe(partySize(state.troops) + back);
  });

  it("rappelée, tout le groupe rentre", () => {
    const recalled = applyOrder(state, { type: "cancelHunt" }, state.now);
    if (!recalled.ok) throw new Error(recalled.error);
    const back = firstSortie(recalled.state, "hunt");
    const home = advance(recalled.state, back?.returnsAt ?? state.now).state;
    expect(partySize(home.troops)).toBe(partySize(state.troops) + partySize(hunt.party));
  });

  it("une bête disparue de la carte ne rapporte rien, sans empêcher la relecture", () => {
    const raw = parsed(SAVE_V34_TAMING);
    const sorties = (raw.sorties as readonly Raw[]).map((one) => ({ ...one, prey: "p:0:0:1" }));
    const lost = firstSortie(deserializeState(JSON.stringify({ ...raw, sorties })), "hunt");
    expect(lost?.proteins).toBe(0);
  });
});
