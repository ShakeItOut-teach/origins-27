import {
  DAY_MS,
  advance,
  applyOrder,
  createPlayer,
  isAlly,
  newHeroes,
  partyOf,
  reachableRivals,
} from "@o27/core";
import type { Heroes, PlayerState, Raid } from "@o27/core";
import { orderTier } from "@o27/core";
import { FIGHT_ESSENCES, HEROES } from "@o27/data";
import type { HeroId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { followOrder, starWaitsEssences } from "./heroes";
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

const noted = (attackers: Record<string, number>, paid = {}, followed: HeroId | null = null) => ({
  essences: { followed, waiting: 0, day: 10, paid, attackers, repelled: [], formed: [] },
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

  const TRIP = 3_600_000;

  it("une revanche due vaut sa part, un ennemi nouveau la sienne, plus rien une fois payées", () => {
    const [foe, other] = ["o:12", "o:13"].map((id) => ({ id, human: false }) as const);
    if (foe === undefined || other === undefined) throw new Error("deux rivaux attendus");
    const due = robot(noted({ [foe.id]: NOW - 1 }));
    expect(essencesFrom(due, foe, NOW, TRIP)).toBe(revenge.essences + newFoe.essences);
    expect(essencesFrom(due, other, NOW, TRIP)).toBe(newFoe.essences);
    const beaten = { ...due, beatenRivals: [foe.id] };
    expect(essencesFrom(beaten, foe, NOW, TRIP)).toBe(revenge.essences);
    const paid = { revenge: revenge.perDay, newFoe: newFoe.perDay };
    const done = robot(noted({ [foe.id]: NOW - 1 }, paid));
    expect(essencesFrom(done, foe, NOW, TRIP)).toBe(0);
    expect(essencesFrom({ ...due, tier: OPEN - 1 }, foe, NOW, TRIP)).toBe(0);
  });

  it("une revanche déjà en route prend la part du jour, comme à l'écran (T1-4)", () => {
    const start = robot();
    const [near, far] = reachableRivals(start).filter((one) => !one.human && !isAlly(start, one));
    if (near === undefined || far === undefined) throw new Error("deux rivaux attendus");
    const state = robot(noted({ [near.id]: NOW - 1, [far.id]: NOW - 1 }));
    const party = partyOf({ hunter: 1_000 });
    const step = applyOrder(state, { type: "sendRaid", rival: near.id, party }, NOW);
    if (!step.ok) throw new Error(step.error);
    expect((step.state.sorties[0] as Raid).avenges).toBe(NOW - 1);
    expect(essencesFrom(step.state, far, NOW, TRIP)).toBe(newFoe.essences);
  });

  const [LEGEND] = LEGENDS;
  const STAR = HEROES.rarities.legendary;
  const led = (cells: number, amber: number, owed: Record<string, number> = {}): PlayerState =>
    robot({
      ...{ offense: LEGEND, owned: { [LEGEND]: OWN }, amber },
      cells: { ...newHeroes().cells, [LEGEND]: cells },
      ...noted(owed, {}, LEGEND),
    });
  const NEAREST = 12;
  const wantsRevenge = (amber: number) => {
    const rivals = reachableRivals(led(0, amber)).filter(({ human }) => !human);
    const richest = raidTarget(led(0, amber), NOW, new Set())?.id;
    return rivals.slice(0, NEAREST).some(({ id }) => {
      const owed = led(0, amber, { [id]: NOW - 1 });
      return id !== richest && raidTarget(owed, NOW, new Set())?.id === id;
    });
  };

  it("les essences lui servent si elles seules manquent à l'étoile du héros placé qu'il suit", () => {
    expect(starWaitsEssences(led(STAR.cells - 1, STAR.amberPerStar))).toBe(true);
    expect(starWaitsEssences(led(STAR.cells, STAR.amberPerStar))).toBe(false);
    expect(starWaitsEssences(led(STAR.cells - 1, STAR.amberPerStar - 1))).toBe(false);
    const ready = led(0, STAR.amberPerStar);
    const { heroes } = ready;
    const patched = (patch: Partial<Heroes>) => ({ ...ready, heroes: { ...heroes, ...patch } });
    expect(starWaitsEssences(patched({ offense: null }))).toBe(false);
    expect(starWaitsEssences(patched({ owned: { [LEGEND]: FULL } }))).toBe(false);
    expect(starWaitsEssences(patched(noted({})))).toBe(false);
    expect(starWaitsEssences(patched({ owned: {} }))).toBe(false);
  });

  it("une étoile les attend : il va se venger plutôt que piller le plus riche", () => {
    expect(wantsRevenge(STAR.amberPerStar)).toBe(true);
  });

  it("sans étoile à payer, il pille le plus riche, même s'il a une vengeance due (T1-34)", () => {
    expect(wantsRevenge(STAR.amberPerStar - 1)).toBe(false);
  });
});
