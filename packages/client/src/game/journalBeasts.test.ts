import {
  DAY_MS,
  createPlayer,
  oceanPredators,
  partyOf,
  visibleEvents,
  visiblePrey,
} from "@o27/core";
import type { Battle, PlayerState, Report } from "@o27/core";
import { describe, expect, it } from "vitest";
import { againChoice, againOrder, againRefusal } from "./journal";
import { translate } from "./text";

const SEASON = 1_800_000_000_000;
const HOUR = 3_600_000;

const side = { lines: [], total: 40, lossPercent: 0 };
const battle: Battle = {
  mine: "attacker",
  attacker: {
    ...side,
    troops: [{ troop: "hunter", count: 20, each: 2, strong: false, lost: 1 }],
  },
  defender: { ...side, troops: [], lossPercent: null },
  attackerWon: false,
  kind: "soft",
};

function hunted(who: string, won = true): Report {
  const loot = { sugar: 0, bricks: 0, proteins: 0, lost: 0 };
  return { at: 0, kind: "hunt", won, who, troops: 1, battle, ...loot };
}

function player(hour = 8 * 24): PlayerState {
  const base = createPlayer(7, SEASON, SEASON + hour * HOUR, { worldSeed: 27, slot: 4 });
  return { ...base, tier: 20, energy: 100, zone: 2, troops: partyOf({ hunter: 20 }) };
}

function besideLeviathan(): { readonly state: PlayerState; readonly id: string } {
  for (let hour = 8 * 24; hour < (27 * DAY_MS) / HOUR; hour++) {
    const state = player(hour);
    const event = visibleEvents(state).find((one) => one.kind === "leviathan" && one.zone === 0);
    if (event !== undefined) return { state, id: event.id };
  }
  throw new Error("Léviathan attendu");
}

const resting = (state: PlayerState, id: string): PlayerState => ({
  ...state,
  placeReadyAt: { [id]: state.now + HOUR },
});

function refused(state: PlayerState, report: Report): string | null {
  const refusal = againChoice(state, report, true)?.refusal ?? null;
  return refusal === null ? null : againRefusal(state, report, refusal, "fr");
}

describe("« Refaire » une chasse de bête", () => {
  const sea = player();
  const predator = oceanPredators(sea.worldSeed, sea.now).find((one) => one.zone === 0)?.id ?? "";

  it("refait une chasse de prédateur avec l'ordre du prédateur", () => {
    expect(predator).toMatch(/^p:/);
    expect(againOrder(hunted(predator))).toMatchObject({ type: "huntPredator", predator });
    expect(againChoice(sea, hunted(predator), true)).toMatchObject({
      order: { type: "huntPredator" },
      refusal: null,
    });
    expect(refused(sea, hunted("p:0:0:9999"))).toBe(translate("fr", "again.gone"));
  });

  it("un Léviathan ou un prédateur vaincu ne se remet pas : le refus ne dit pas de revenir", () => {
    const { state, id } = besideLeviathan();
    expect(againChoice(state, hunted(id), true)?.refusal).toBeNull();
    for (const won of [true, false])
      expect(refused(resting(state, id), hunted(id, won))).toBe(
        translate("fr", "event.leviathan.beaten"),
      );
    expect(refused(resting(sea, predator), hunted(predator))).toBe(translate("fr", "again.gone"));
    const prey = visiblePrey(sea.worldSeed, sea.slot)[0]?.id ?? "";
    expect(refused(resting(sea, prey), hunted(prey))).toBe(translate("fr", "again.resting"));
  });
});
