// Les pertes d'un combat en temps borné : `takeLosses` donne exactement ce que donnait le retrait
// cellule par cellule, quel que soit le groupe (règle B-22 : le coût d'un combat est borné).
import { TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { partyOf, partySize, plannedLosses, spareLosses, spreadLosses, takeLosses } from "./hunt";

type Party = Record<TroopId, number>;

/** L'ancienne façon : une cellule à la fois, dans la sorte la plus nombreuse. */
function oneByOne(party: Party, percent: number, keepOne: boolean): Party {
  const size = TROOP_IDS.reduce((sum, id) => sum + party[id], 0);
  const most = keepOne ? Math.max(0, size - 1) : size;
  return removed(party, Math.min(most, Math.floor((size * percent) / 100)));
}

function removed(party: Party, count: number): Party {
  let toLose = count;
  const left: Party = { ...party };
  const lost = partyOf();
  while (toLose > 0) {
    let biggest: TroopId = "hunter";
    for (const id of TROOP_IDS) if (left[id] > left[biggest]) biggest = id;
    left[biggest] -= 1;
    lost[biggest] += 1;
    toLose -= 1;
  }
  return lost;
}

const party = fc
  // De petits nombres aussi : les égalités entre sortes sont le cas délicat.
  .array(fc.oneof(fc.integer({ min: 0, max: 4 }), fc.integer({ min: 0, max: 400 })), {
    minLength: TROOP_IDS.length,
    maxLength: TROOP_IDS.length,
  })
  .map((counts) => {
    const made = partyOf();
    TROOP_IDS.forEach((id, index) => {
      made[id] = counts[index] ?? 0;
    });
    return made;
  });

describe("les pertes d'un combat", () => {
  it("sont les mêmes que cellule par cellule, pour tout groupe", () => {
    fc.assert(
      fc.property(
        party,
        fc.integer({ min: 0, max: 100 }),
        fc.boolean(),
        (troops, percent, keep) => {
          const lost = takeLosses(troops, percent, keep);
          expect(lost).toEqual(oneByOne(troops, percent, keep));
          // Le nombre prévu, lu aussi par la fiche de combat, est celui que le moteur prend.
          expect(partySize(lost)).toBe(plannedLosses(partySize(troops), percent, keep));
        },
      ),
      { numRuns: 400 },
    );
  });

  it("un nombre exact de pertes se répartit comme cellule par cellule, jusqu'au groupe entier", () => {
    fc.assert(
      fc.property(party, fc.nat(), (troops, wanted) => {
        const count = wanted % (partySize(troops) + 1);
        const lost = spreadLosses(troops, count);
        expect(lost).toEqual(removed(troops, count));
        expect(partySize(lost)).toBe(count);
      }),
      { numRuns: 400 },
    );
  });

  it("à égalité, retirent d'abord dans l'ordre des sortes", () => {
    const troops = partyOf({ hunter: 3, armored: 3, swift: 3 });
    expect(takeLosses(troops, 34, false)).toEqual(partyOf({ hunter: 1, armored: 1, swift: 1 }));
    expect(takeLosses(troops, 23, false)).toEqual(partyOf({ hunter: 1, armored: 1 }));
  });

  it("gardent une survivante quand on le demande", () => {
    expect(takeLosses(partyOf({ toxic: 5 }), 100, true)).toEqual(partyOf({ toxic: 4 }));
    expect(takeLosses(partyOf({ toxic: 5 }), 100, false)).toEqual(partyOf({ toxic: 5 }));
    expect(takeLosses(partyOf(), 100, true)).toEqual(partyOf());
  });

  it("une partie des pertes est épargnée, arrondie en dessous, sorte par sorte", () => {
    const losses = partyOf({ hunter: 10, toxic: 5 });
    expect(spareLosses(losses, 0)).toEqual(losses);
    expect(spareLosses(losses, -20)).toEqual(partyOf({ hunter: 8, toxic: 4 }));
    expect(spareLosses(losses, -150)).toEqual(partyOf());
  });
});
