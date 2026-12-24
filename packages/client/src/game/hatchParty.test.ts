import { HERO_RARITIES } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { revealFor } from "../ui/reveals.fixture";
import { contourOf, giantPose, partyActors } from "./hatchMotion";
import type { PartyBox, Pose } from "./hatchMotion";
import { PARTIES, partyLevel } from "./hatchParty";
import { BOX, figureCount } from "./hatchParty.fixture";
import type { PartyLevel } from "./hatchParty";
import { isUnlocked } from "./revealKind";
import { readTokens } from "./tokenSheet.fixture";

const LEVELS: readonly PartyLevel[] = ["again", ...HERO_RARITIES];

function rising(values: readonly number[], factor = 1): void {
  values.slice(1).forEach((value, index) => {
    expect(value, String(LEVELS[index + 1])).toBeGreaterThan((values[index] ?? 0) * factor);
  });
}

function posesAt(level: PartyLevel, at: number, box: PartyBox = BOX): Pose[] {
  return partyActors(PARTIES[level], box).map((actor) => {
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
    for (const rarity of HERO_RARITIES) {
      expect(partyLevel(revealFor(rarity, "new"), rarity)).toBe(rarity);
      expect(partyLevel(revealFor(rarity, "formed"), rarity)).toBe(rarity);
    }
  });

  it("un héros déjà à vous : la petite fête, même pour un Mythique", () => {
    const reveal = revealFor("mythic", "double");
    expect(isUnlocked(reveal)).toBe(false);
    expect(partyLevel(reveal, "mythic")).toBe("again");
  });

  it("des essences seules : aucune fête", () => {
    for (const rarity of HERO_RARITIES) {
      expect(isUnlocked(revealFor(rarity, "cells"))).toBe(false);
      expect(partyLevel(revealFor(rarity, "cells"), rarity)).toBeNull();
    }
  });
});

describe("la fête d'une étoile acquise (ADR 0173)", () => {
  it("une couronne d'étoiles de mer, en moins d'une seconde (G-55)", () => {
    expect(PARTIES.star.garlands.map(({ figure }) => figure)).toEqual(["star"]);
    expect(readTokens().seconds(PARTIES.star.duration)).toBeLessThan(1);
  });

  it("la couronne ne descend jamais sous le portrait, donc jamais sur le nom", () => {
    for (const half of [60, 68, 80, 96, 110]) {
      const box = { ...BOX, x: 150, y: 150, halfWidth: half, halfHeight: half, mouthX: 150 };
      const portrait = { ...box, mouthY: box.y + half / 2 };
      for (let at = 0; at <= 1; at += 0.02)
        for (const actor of partyActors({ ...PARTIES.star, swarms: [] }, portrait)) {
          actor.place(at, actor.pose);
          if (actor.pose.alpha > 0)
            expect(actor.pose.y + actor.size / 2, String(half)).toBeLessThan(box.y + half);
        }
    }
  });

  it("les bulles d'une étoile restent dans le dessin, sous l'en-tête", () => {
    const { value } = readTokens();
    const space = Number.parseFloat(value("--space-6"));
    const header = Number.parseFloat(value("--touch"));
    expect([space, header]).toEqual([32, 48]);
    for (let half = 44; half <= 110; half++) {
      const box = {
        width: 2 * half + 4 * space,
        height: 2 * half + 2 * space,
        x: half + 2 * space,
        y: half + 2 * space,
        halfWidth: half,
        halfHeight: half,
        mouthX: half + 2 * space,
        mouthY: 2 * space + 1.5 * half,
      };
      const bubbles = partyActors({ ...PARTIES.star, garlands: [] }, box);
      for (let at = 0; at <= 1; at += 0.02)
        for (const { size, pose, place } of bubbles) {
          place(at, pose);
          if (pose.alpha <= 0) continue;
          const name = `${String(half)} à ${at.toFixed(2)}`;
          expect(pose.x - size / 2, name).toBeGreaterThanOrEqual(0);
          expect(pose.x + size / 2, name).toBeLessThanOrEqual(box.width);
          expect(pose.y - size / 2, name).toBeGreaterThanOrEqual(header);
          expect(pose.y + size / 2, name).toBeLessThanOrEqual(box.height);
        }
    }
  });
});

describe("plus c'est rare, plus c'est beau et festif (ADR 0166)", () => {
  it("chaque palier a nettement plus de monde que le précédent", () => {
    rising(
      LEVELS.map((level) => figureCount(PARTIES[level])),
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

  it("à la fin, chaque figure de la couronne est à sa place, d'où que vienne la capsule", () => {
    for (const level of LEVELS) {
      const kept = [BOX, { ...BOX, mouthY: BOX.mouthY + 140 }].map((box) =>
        posesAt(level, 1, box).filter((pose) => pose.alpha > 0.01),
      );
      const [one = [], other = []] = kept;
      expect(other).toHaveLength(one.length);
      one.forEach((pose, index) => {
        expect(other[index]?.x, level).toBeCloseTo(pose.x, 3);
        expect(other[index]?.y, level).toBeCloseTo(pose.y, 3);
      });
    }
  });

  it("le plancton du Mythique est réuni quand la carte part", () => {
    const { seconds } = readTokens();
    const { duration, gathering } = PARTIES.mythic;
    const poses = posesAt("mythic", seconds("--dur-gather") / seconds(duration));
    expect(gathering).toBeGreaterThan(0);
    for (const pose of poses.slice(0, gathering)) expect(pose.alpha).toBe(0);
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
