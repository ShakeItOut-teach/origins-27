import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import { advance, applyOrder, defensePower, freeTroops, partyOf, partySize } from "./index";
import type { OrderErrorCode, PlayerState } from "./index";
import { bestGuards, keepGuards, withoutGuards } from "./guards";
import { marchViews } from "./march-view";
import { HOUR, PREYS, ok, player } from "./sorties.fixture";
import { maxSpliced } from "./splicing";

const refusal = (state: PlayerState, order: Order): OrderErrorCode | null => {
  const result = applyOrder(state, order, state.now);
  return result.ok ? null : result.error;
};
const place = (party: Partial<PlayerState["troops"]>): Order => ({
  ...{ type: "placeGuards", party: partyOf(party) },
});
const hunt = (party: Partial<PlayerState["troops"]>): Order => ({
  ...{ type: "sendHunt", prey: PREYS[0] ?? "", party: partyOf(party) },
});

describe("les cellules filles placées à la Paroi (ADR 0280)", () => {
  const guarded = ok(player(), place({ hunter: 50, armored: 60 }));

  it("une cellule placée ne part jamais : ni à la main, ni dans une marche", () => {
    expect(freeTroops(guarded)).toMatchObject({ hunter: 10, armored: 0, swift: 60 });
    expect(refusal(guarded, hunt({ hunter: 11 }))).toBe("noTroops");
    expect(refusal(guarded, hunt({ hunter: 10 }))).toBeNull();
    const left = marchViews(guarded).reduce((sum, { party }) => sum + party.hunter, 0);
    expect(left).toBe(10);
    expect(marchViews(guarded).every(({ party }) => party.armored === 0)).toBe(true);
    expect(withoutGuards(guarded)).toMatchObject({ troops: { hunter: 10 }, guards: partyOf() });
  });

  it("ni au Spliceosome, qui la changerait de sorte", () => {
    expect(maxSpliced(guarded, "armored", "guardian")).toBe(0);
  });

  it("placer ou retirer ne change pas la défense : toutes celles de la maison défendent", () => {
    expect(defensePower(guarded)).toBe(defensePower(player()));
    const freed = ok(guarded, place({}));
    expect(freed.guards).toEqual(partyOf());
    expect(defensePower(freed)).toBe(defensePower(guarded));
  });

  it("le même ordre deux fois donne la même garde, et trop de cellules est refusé", () => {
    const again = ok(guarded, place({ hunter: 50, armored: 60 }));
    expect(again.guards).toEqual(guarded.guards);
    expect(refusal(guarded, place({ hunter: 61 }))).toBe("noTroops");
    expect(refusal({ ...player(), tier: 4 }, place({ hunter: 1 }))).toBe("locked");
  });

  it("tombées, elles quittent la garde ; sinon rien ne bouge", () => {
    expect(keepGuards(guarded)).toBe(guarded);
    const hungry = {
      ...ok(guarded, place({ hunter: 60, armored: 60, swift: 60 })),
      ...{ organelles: { ...guarded.organelles, mitochondrion: 0 } },
      resources: { ...guarded.resources, sugar: 0 },
    };
    const later = advance(hungry, hungry.now + 6 * HOUR).state;
    expect(partySize(later.troops)).toBeLessThan(180);
    expect(later.guards).toEqual(later.troops);
  });

  it("la proposition : celles faites pour la garde, sinon un tiers", () => {
    expect(bestGuards(player())).toEqual(partyOf({ armored: 60 }));
    expect(bestGuards({ troops: partyOf({ hunter: 10 }) })).toEqual(partyOf({ hunter: 4 }));
  });
});
