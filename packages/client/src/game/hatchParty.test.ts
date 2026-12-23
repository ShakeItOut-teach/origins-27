import { describe, expect, it, vi } from "vitest";
import { RARITIES, revealFor } from "../ui/reveals.fixture";
import { contourOf, giantPose, partyActors } from "./hatchMotion";
import type { PartyBox, Pose } from "./hatchMotion";
import { PARTIES, partyLevel, partySize } from "./hatchParty";
import type { PartyLevel } from "./hatchParty";
import { isUnlocked } from "./revealKind";
import { readTokens } from "./tokenSheet.fixture";

const LEVELS: readonly PartyLevel[] = ["again", ...RARITIES];
const BOX: PartyBox = {
  width: 375,
  height: 667,
  x: 187,
  y: 270,
  halfWidth: 110,
  halfHeight: 156,
  mouthX: 187,
  mouthY: 440,
};

function rising(values: readonly number[], factor = 1): void {
  values.slice(1).forEach((value, index) => {
    expect(value, String(LEVELS[index + 1])).toBeGreaterThan((values[index] ?? 0) * factor);
  });
}

function posesAt(level: PartyLevel, at: number): Pose[] {
  return partyActors(PARTIES[level], BOX).map((actor) => {
    actor.place(at, actor.pose);
    return { ...actor.pose };
  });
}

const kept = (level: PartyLevel): number =>
  PARTIES[level].garlands.reduce(
    (sum, garland) => sum + garland.count,
    PARTIES[level].guests.length,
  );

describe("qui a droit à la fête (ADR 0166)", () => {
  it("un héros entier, ou réuni par ses essences : la fête de sa rareté", () => {
    for (const rarity of RARITIES) {
      expect(partyLevel(revealFor(rarity, "new"), rarity)).toBe(rarity);
      expect(partyLevel(revealFor(rarity, "formed"), rarity)).toBe(rarity);
    }
  });

  it("une étoile de plus ou de l'ambre : la petite fête, même pour un Mythique", () => {
    for (const reveal of [
      revealFor("mythic", "star"),
      revealFor("mythic", "amber"),
      revealFor("mythic", "formed", { stars: 1, known: true }),
      revealFor("mythic", "formed", { amber: 30, known: true }),
    ]) {
      expect(isUnlocked(reveal)).toBe(false);
      expect(partyLevel(reveal, "mythic")).toBe("again");
    }
  });

  it("des essences seules : aucune fête", () => {
    for (const rarity of RARITIES) {
      expect(isUnlocked(revealFor(rarity, "cells"))).toBe(false);
      expect(partyLevel(revealFor(rarity, "cells"), rarity)).toBeNull();
    }
  });
});

describe("plus c'est rare, plus c'est beau et festif (ADR 0166)", () => {
  it("chaque palier a nettement plus de monde que le précédent", () => {
    rising(
      LEVELS.map((level) => partySize(PARTIES[level])),
      1.3,
    );
  });

  it("chaque palier dure plus longtemps, d'après les jetons", () => {
    const { seconds } = readTokens();
    rising(LEVELS.map((level) => seconds(PARTIES[level].duration)));
  });

  it("chaque palier laisse nettement plus de figures autour de la carte, une fois calme", () => {
    rising(LEVELS.map(kept), 1.3);
  });

  it("chaque rareté a une figure ou une mise en scène que la précédente n'a pas", () => {
    const told = LEVELS.map((level) => {
      const { garlands, guests, gathering, giant } = PARTIES[level];
      return new Set<string>([
        ...[...garlands, ...guests].map((one) => one.figure),
        ...garlands.map((_, index) => `garland ${String(index)}`),
        ...(gathering > 0 ? ["gathering"] : []),
        ...(giant ? ["giant"] : []),
      ]);
    });
    told.slice(1).forEach((now, index) => {
      const fresh = [...now].filter((one) => told[index]?.has(one) !== true);
      expect(fresh, String(LEVELS[index + 1])).not.toEqual([]);
    });
  });

  it("le plancton qui se rassemble et la bête qui passe : le Mythique seul", () => {
    expect(LEVELS.filter((level) => PARTIES[level].gathering > 0)).toEqual(["mythic"]);
    expect(LEVELS.filter((level) => PARTIES[level].giant)).toEqual(["mythic"]);
  });
});

describe("la fête se rejoue à l'identique, sans rien tirer au sort (F-18)", () => {
  it("deux fêtes de même palier placent tout au même endroit", () => {
    const random = vi.spyOn(Math, "random");
    for (const level of LEVELS)
      for (const at of [0, 0.3, 0.7, 1]) expect(posesAt(level, at)).toEqual(posesAt(level, at));
    expect(random).not.toHaveBeenCalled();
    random.mockRestore();
  });

  it("au départ, rien n'est encore visible ; à la fin, l'essaim s'est éteint", () => {
    for (const level of LEVELS) {
      expect(posesAt(level, 0).every((pose) => pose.alpha === 0)).toBe(true);
      expect(posesAt(level, 1).filter((pose) => pose.alpha > 0.01)).toHaveLength(kept(level));
    }
  });

  it("la couronne finale entoure la carte et n'en couvre pas le milieu", () => {
    for (const level of LEVELS)
      for (const pose of posesAt(level, 1).filter((one) => one.alpha > 0.01)) {
        const inside =
          Math.abs(pose.x - BOX.x) < BOX.halfWidth * 0.8 &&
          Math.abs(pose.y - BOX.y) < BOX.halfHeight * 0.8;
        expect(inside, level).toBe(false);
      }
  });

  it("la bête traverse d'un bord à l'autre, puis n'est plus là", () => {
    const pose: Pose = { x: 0, y: 0, angle: 0, alpha: 0 };
    giantPose(0, BOX, 400, pose);
    expect(pose.alpha).toBe(0);
    giantPose(0.55, BOX, 400, pose);
    expect(pose.alpha).toBe(1);
    expect(pose.x).toBeGreaterThan(0);
    expect(pose.x).toBeLessThan(BOX.width);
    giantPose(1, BOX, 400, pose);
    expect(pose.alpha).toBe(0);
  });

  it("la couronne se répartit à pas égaux le long de son contour", () => {
    const contour = contourOf(100, 160);
    const at = (share: number) => {
      const out = { x: 0, y: 0, angle: 0 };
      contour.at(share, out);
      return out;
    };
    const steps = Array.from({ length: 24 }, (_, index) => {
      const [one, two] = [at(index / 24), at((index + 1) / 24)];
      return Math.hypot(two.x - one.x, two.y - one.y);
    });
    expect(Math.max(...steps) / Math.min(...steps)).toBeLessThan(1.25);
  });
});
