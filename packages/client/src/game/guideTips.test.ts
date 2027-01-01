import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, STRONG_AGAINST, TROOP_IDS } from "@o27/data";
import { GUIDE_TIPS, GUIDE_WAITS } from "@o27/data/guide";
import type { GuideWait } from "@o27/data/guide";
import { describe, expect, it } from "vitest";
import { guideText } from "./guideText";
import { nextTip, tipFill, tipMark } from "./guideTips";

const at = (tier: number, more: Partial<PlayerState> = {}): PlayerState => ({
  ...createPlayer(7, 0, 1_000, { worldSeed: 27, slot: 4 }),
  ...more,
  tier,
});

function readAll(state: PlayerState, wait: GuideWait, seen = new Set<string>()): string[] {
  const read: string[] = [];
  for (let tip = nextTip(state, seen, wait); tip !== null; tip = nextTip(state, seen, wait)) {
    seen.add(tipMark(tip));
    read.push(tip.id);
  }
  return read;
}

describe("les astuces pendant un trajet (ADR 0279)", () => {
  it("la première parle de ce qui se passe, et aucune ne revient", () => {
    const seen = new Set<string>();
    const boosted = { boostMs: 3_600_000, startBoostMs: 3_600_000 };
    const reads = [
      readAll(at(3, boosted), "expedition", seen),
      readAll(at(4, boosted), "hunt", seen),
      readAll(at(5, boosted), "raid", seen),
    ];
    expect(reads.map(([first]) => first)).toEqual(["rest", "weak", "carry"]);
    const all = reads.flat();
    expect(new Set(all).size).toBe(all.length);
  });

  it("rien sur une mécanique pas encore ouverte, ni sur une réserve vide", () => {
    const early = readAll(at(3, { boostMs: 0, startBoostMs: 0 }), "expedition");
    expect(early).toEqual(["rest", "marches", "touch"]);
    for (const wait of GUIDE_WAITS) expect(readAll(at(3), wait)).not.toContain("reports");
  });

  it("chaque chiffre vient de l'équilibrage", () => {
    const said = (id: string): string => {
      const tip = GUIDE_TIPS.find((one) => one.id === id);
      if (tip === undefined) throw new Error(id);
      return guideText("fr", tip.say, tipFill(tip));
    };
    expect(said("marches")).toContain(`*${String(BALANCE.sorties.places)} marches*`);
    expect(said("weak")).toContain(`*${String(BALANCE.hunt.strongMultiplier)} fois*`);
    const kinds = new Set(TROOP_IDS.map((id) => STRONG_AGAINST[id]).filter((one) => one !== null));
    expect(kinds.size).toBeGreaterThan(1);
  });

  it("deux lignes au plus sur un téléphone", () => {
    for (const lang of ["fr", "en"] as const)
      for (const tip of GUIDE_TIPS)
        expect([tip.id, guideText(lang, tip.say, tipFill(tip)).length <= 84]).toEqual([
          tip.id,
          true,
        ]);
  });
});
