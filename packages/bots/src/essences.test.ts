import { DAY_MS, advance, createPlayer, newHeroes, partyOf, reachableRivals } from "@o27/core";
import type { Heroes, PlayerState } from "@o27/core";
import { orderTier } from "@o27/core";
import { FIGHT_ESSENCES, HEROES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { followOrder } from "./heroes";
import { bestRaid, essencesFrom, raidTarget } from "./raider";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS + 3_600_000;
const OPEN = orderTier("followHero");
const OWN = { level: 1, stars: 0, experience: 0 };
const FULL = { ...OWN, stars: HEROES.maxStars };
const LEGENDS = ["heros-liopleurodon", "heros-mosasaure"] as const;
const { revenge, newFoe } = FIGHT_ESSENCES.gains;

function robot(heroes: Partial<Heroes> = {}, patch: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const fed = {
    ...base,
    tier: OPEN,
    organelles: { ...base.organelles, mitochondrion: 1, vacuole: 5, nursery: 3 },
    resources: { sugar: 400_000_000, bricks: 200_000_000, proteins: 10_000_000 },
    troops: partyOf({ hunter: 5_000 }),
    heroes: { ...newHeroes(), ...heroes },
    ...patch,
  };
  return advance(fed, NOW).state;
}

const noted = (attackers: Record<string, number>, paid = {}) => ({
  essences: { followed: null, waiting: 0, day: 10, paid, attackers, repelled: [], formed: [] },
});

describe("le héros que le robot suit (ADR 0256)", () => {
  it("aucun avant le palier qui ouvre les essences", () => {
    expect(followOrder({ ...robot(), tier: OPEN - 1 })).toBeNull();
  });

  it("sans Légendaire à sa place, celui dont il a déjà le plus de cellules ; jamais un Mythique", () => {
    const [first, second] = LEGENDS;
    const cells = { ...newHeroes().cells, [second]: 12, "heros-megalodon": 400 };
    expect(followOrder(robot({ cells }))).toEqual({ type: "followHero", hero: second });
    const followed = { ...noted({}).essences, followed: second };
    expect(followOrder(robot({ cells, essences: followed }))).toBeNull();
    expect(followOrder(robot({ cells: { ...cells, [first]: 13 }, essences: followed }))).toEqual({
      type: "followHero",
      hero: first,
    });
  });

  it("d'abord un héros placé dont la prochaine étoile manque d'essences, même moins rare", () => {
    const [first] = LEGENDS;
    const guard = "heros-ammonite";
    const owned = { [first]: OWN, [guard]: OWN };
    const cells = { ...newHeroes().cells, [first]: 100 };
    const both = { cells, offense: first, defense: guard, owned } as const;
    expect(followOrder(robot(both))).toEqual({ type: "followHero", hero: guard });
    const paid = { ...both, cells: { ...cells, [first]: 99 } };
    expect(followOrder(robot(paid))).toEqual({ type: "followHero", hero: first });
  });

  it("le Légendaire qui mène ses attaques d'abord, pour ses étoiles ; l'autre une fois toutes payées", () => {
    const [first, second] = LEGENDS;
    const cells = { ...newHeroes().cells, [second]: 60 };
    const placed = { cells, offense: first, owned: { [first]: OWN } };
    expect(followOrder(robot(placed))).toEqual({ type: "followHero", hero: first });
    expect(followOrder(robot({ ...placed, owned: { [first]: FULL } }))).toEqual({
      type: "followHero",
      hero: second,
    });
  });
});

describe("le rival que le robot choisit pour ses essences", () => {
  const plan = (id: string) => ({ id, party: partyOf() });

  it("à gain positif, les essences passent d'abord ; un pillage à perte, jamais", () => {
    const rich = { plan: plan("riche"), loot: 900, cost: 10 };
    const owed = { plan: plan("dette"), loot: 50, cost: 10, essences: revenge.essences };
    const ruin = { plan: plan("ruine"), loot: 5, cost: 10, essences: 9 };
    expect(bestRaid([rich, owed, ruin])?.id).toBe("dette");
    expect(bestRaid([ruin])).toBeNull();
  });

  it("une revanche due vaut sa part, un ennemi nouveau la sienne, plus rien une fois payées", () => {
    const foe = "o:12";
    const due = robot(noted({ [foe]: NOW - 1 }));
    expect(essencesFrom(due, foe, NOW)).toBe(revenge.essences + newFoe.essences);
    expect(essencesFrom(due, "o:13", NOW)).toBe(newFoe.essences);
    expect(essencesFrom({ ...due, beatenRivals: [foe] }, foe, NOW)).toBe(revenge.essences);
    const paid = { revenge: revenge.perDay, newFoe: newFoe.perDay };
    expect(essencesFrom(robot(noted({ [foe]: NOW - 1 }, paid)), foe, NOW)).toBe(0);
    expect(essencesFrom({ ...due, tier: OPEN - 1 }, foe, NOW)).toBe(0);
  });

  it("il va se venger plutôt que piller le plus riche", () => {
    const usual = raidTarget(robot(), NOW, new Set())?.id;
    const other = reachableRivals(robot()).find(({ id, human }) => {
      if (human || id === usual) return false;
      return raidTarget(robot(noted({ [id]: NOW - 1 })), NOW, new Set())?.id === id;
    });
    expect(usual).toBeDefined();
    expect(other).toBeDefined();
  });
});
