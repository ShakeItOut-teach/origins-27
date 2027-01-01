import type { HeroId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { partyOf } from "./index";
import type { PlayerState } from "./index";
import { leadMove } from "./lead-move";
import { ATTACKER, OTHER, led, ok } from "./sorties.fixture";

const AWAY: HeroId = "heros-megalodon";

const customized = (): PlayerState => {
  const start = { ...led(ATTACKER), troops: partyOf({ hunter: 30 }) };
  const party = partyOf({ hunter: 4 });
  const custom = ok(start, { type: "setMarchMode", mode: "custom" });
  const first = ok(custom, { type: "setMarch", march: 1, hero: ATTACKER, party });
  return ok(first, { type: "setMarch", march: 2, hero: OTHER, party });
};

describe("un héros pris ailleurs (ADR 0280)", () => {
  it("il mène une autre marche : on dit laquelle le perd", () => {
    expect(leadMove(customized(), ATTACKER, 2)).toEqual({ led: 1, bare: 1 });
    expect(leadMove(customized(), OTHER, 1)).toEqual({ led: 2, bare: 2 });
  });

  it("rien à dire s'il reste à sa place, ou s'il ne mène rien", () => {
    expect(leadMove(customized(), ATTACKER, 1)).toBeNull();
    expect(leadMove(customized(), AWAY, 3)).toBeNull();
  });

  it("le défenseur de la Paroi est annoncé comme tel", () => {
    const state = customized();
    const guarded = { ...state, heroes: { ...state.heroes, defense: AWAY } };
    expect(leadMove(guarded, AWAY, 1)).toEqual({ led: null, bare: "defense" });
  });
});
