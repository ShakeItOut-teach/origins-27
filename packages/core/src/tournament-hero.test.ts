import { APEX_LINEAGES, BALANCE, HEROES, HERO_IDS, TOURNAMENT, TROOP_IDS } from "@o27/data";
import type { HeroId } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { heroPower } from "./heroes";
import { partyOf } from "./hunt";
import { defenseParts } from "./rivals";
import { troopForce } from "./troop-force";
import { tournamentEntry } from "./tournament-entry";
import { apexUnit, tournamentLead } from "./tournament-units";
import { apexPlayer } from "./tournament.fixture";
import type { TournamentUnit } from "./tournament";
import type { OwnedHero, PlayerState } from "./types";

const HERO = TOURNAMENT.hero;
const SYMBIOSOME = BALANCE.apex.allBuildingsLevel;
const NEW: OwnedHero = { level: 1, stars: 0, experience: 0 };
const ARMY: Partial<PlayerState> = { troops: partyOf({ hunter: 10_000, guardian: 3000 }) };
const ANY_OWNED = fc.record({
  level: fc.integer({ min: 1, max: HEROES.maxLevel }),
  stars: fc.integer({ min: 0, max: HEROES.maxStars }),
  experience: fc.constant(0),
});
const ANY_TROOPS = fc
  .record({
    hunter: fc.integer({ min: 0, max: 50_000 }),
    guardian: fc.integer({ min: 0, max: 50_000 }),
  })
  .map((party) => partyOf(party));
const IS_GUARD = (hero: HeroId): boolean => HEROES.heroes[hero].role === "defense";

interface Team {
  readonly offense?: readonly [HeroId, OwnedHero];
  readonly defense?: readonly [HeroId, OwnedHero];
}

function led({ offense, defense }: Team, more: Partial<PlayerState> = {}): PlayerState {
  const { heroes } = apexPlayer();
  const placed = [offense, defense].filter((entry) => entry !== undefined);
  return apexPlayer({
    heroes: {
      ...heroes,
      owned: Object.fromEntries(placed),
      offense: offense?.[0] ?? null,
      defense: defense?.[0] ?? null,
    },
    ...more,
  });
}

function strength(state: PlayerState, withApex: boolean): number {
  const found = tournamentEntry(state);
  if (found === null) throw new Error("entrée attendue");
  const { hero } = found;
  const apex = withApex ? found.apex : { attack: 0, defense: 0 };
  const cells = (pick: "power" | "defense") =>
    TROOP_IDS.reduce((sum, id) => sum + found.troops[id] * BALANCE.troops[id][pick], 0);
  return (
    (cells("power") + apex.attack + (hero?.attack ?? 0)) * (100 + found.attackPercent) +
    (cells("defense") + found.wall + apex.defense + (hero?.defense ?? 0)) *
      (100 + found.defensePercent)
  );
}

function heroesShare(state: PlayerState): number {
  const none = { ...state, heroes: { ...state.heroes, offense: null, defense: null } };
  const whole = strength(state, false);
  return ((whole - strength(none, false)) * 100) / whole;
}

const total = (unit: TournamentUnit | null): number => (unit?.attack ?? 0) + (unit?.defense ?? 0);

const armyForce = (state: PlayerState): number => {
  const cells = troopForce(state);
  return cells.attack + cells.defense + defenseParts(state).wall;
};
const wantedPpm = (owned: OwnedHero): number =>
  heroPower("heros-limule", owned) * HERO.armyPpmPerPowerTenth +
  SYMBIOSOME * HERO.armyPpmPerSymbiosomeLevel;

describe("le héros du joueur comme unité du tournoi (ADR 0170)", () => {
  it("une armée deux fois plus grande a une unité deux fois plus grande : la part ne tient qu'au héros (ADR 0173)", () => {
    const unitOf = (hunter: number): number => {
      const state = led(
        { offense: ["heros-limule", NEW] },
        { troops: partyOf({ hunter, guardian: 3000 }) },
      );
      return total(tournamentLead(state).unit) / armyForce(state);
    };
    expect(unitOf(4000)).toBeGreaterThan(0);
    expect(unitOf(4000) / unitOf(10_000)).toBeCloseTo(1, 1);
  });

  it("une étoile qui ne change pas le pour cent entier change quand même le bonus d'attaque du tournoi", () => {
    const attack = (stars: number): number => {
      const state = led({ offense: ["heros-limule", { ...NEW, stars }] }, ARMY);
      return tournamentEntry(state)?.attackPercent ?? 0;
    };
    expect(Math.trunc(attack(1))).toBe(Math.trunc(attack(0)));
    expect(attack(1) - attack(0)).toBeCloseTo(0.3, 5);
  });

  it("n'existe pas sans héros placé, même avec un Symbiosome au plus haut", () => {
    const state = led({});
    expect(tournamentLead(state).unit).toBeNull();
    expect(tournamentEntry(state)?.hero).toBeNull();
    expect(tournamentEntry(state)).not.toHaveProperty("heroId");
  });

  it("elle est une part de l'armée : la force du héros et le Symbiosome, partagée selon son rôle", () => {
    const state = led({ offense: ["heros-limule", NEW] }, ARMY);
    const base = Math.floor((armyForce(state) * wantedPpm(NEW)) / 1_000_000);
    expect(tournamentLead(state).unit).toEqual({
      attack: Math.floor((base * HERO.roles.attack.attackPercent) / 100),
      defense: Math.floor((base * HERO.roles.attack.defensePercent) / 100),
    });
    expect(tournamentEntry(state)).toMatchObject({
      hero: tournamentLead(state).unit,
      heroId: "heros-limule",
    });
  });

  it("grandit avec ses niveaux, ses étoiles et la maison des héros", () => {
    const at = (owned: OwnedHero, more: Partial<PlayerState> = {}) =>
      total(tournamentLead(led({ offense: ["heros-limule", owned] }, { ...ARMY, ...more })).unit);
    expect(at({ ...NEW, level: 5 })).toBeGreaterThan(at(NEW));
    expect(at({ ...NEW, stars: 2 })).toBeGreaterThan(at(NEW));
    const { organelles } = apexPlayer();
    expect(at(NEW, { organelles: { ...organelles, symbiosome: 1 } })).toBeLessThan(at(NEW));
  });

  it("c'est le héros d'attaque ; sans lui, celui qui garde la cellule", () => {
    const both = led({ offense: ["heros-limule", NEW], defense: ["heros-ammonite", NEW] });
    expect(tournamentEntry(both)?.heroId).toBe("heros-limule");
    const guard = led({ defense: ["heros-ammonite", NEW] });
    expect(tournamentEntry(guard)?.heroId).toBe("heros-ammonite");
    const unit = tournamentLead(guard).unit;
    expect(unit?.defense ?? 0).toBeGreaterThan(unit?.attack ?? 0);
  });

  it("il reste plus petit que l'APEX, quel que soit le héros et sa force", () => {
    fc.assert(
      fc.property(fc.constantFrom(...HERO_IDS), ANY_OWNED, (hero, mine) => {
        const slot = IS_GUARD(hero) ? "defense" : "offense";
        const state = led({ [slot]: [hero, mine] }, ARMY);
        expect(total(tournamentLead(state).unit)).toBeGreaterThan(0);
        expect(total(tournamentLead(state).unit)).toBeLessThan(total(apexUnit(state)));
      }),
    );
  });

  it("dans une autre lignée, il se limite à la moitié de l'APEX de cette lignée (ADR 0266)", () => {
    const owned = { level: HEROES.maxLevel, stars: HEROES.maxStars, experience: 0 };
    const state = led({ offense: ["heros-megalodon", owned] }, ARMY);
    const units = APEX_LINEAGES.map((lineage) => {
      const unit = total(tournamentLead(state, lineage).unit);
      const most = (total(apexUnit(state, lineage)) * HERO.maxApexPercent) / 100;
      expect(unit, lineage).toBeLessThanOrEqual(most);
      return unit;
    });
    expect(Math.min(...units)).toBeLessThan(total(tournamentLead(state).unit));
    expect(Math.max(...units)).toBeGreaterThan(Math.min(...units));
  });

  it("unité et bonus ensemble, un héros seul ne dépasse jamais 25 % de l'armée, sans l'APEX (ADR 0145)", () => {
    fc.assert(
      fc.property(fc.constantFrom(...HERO_IDS), ANY_OWNED, ANY_TROOPS, (hero, mine, troops) => {
        const slot = IS_GUARD(hero) ? "defense" : "offense";
        const share = heroesShare(led({ [slot]: [hero, mine] }, { troops }));
        expect(share).toBeLessThanOrEqual(HEROES.maxArmySharePercent);
        expect(share).toBeGreaterThan(0);
      }),
    );
  });

  it("les deux héros placés ensemble ne dépassent jamais 25 % de l'armée, sans l'APEX", () => {
    const leader = fc.constantFrom(...HERO_IDS.filter((hero) => !IS_GUARD(hero)));
    const guard = fc.constantFrom(...HERO_IDS.filter(IS_GUARD));
    fc.assert(
      fc.property(
        fc.tuple(leader, ANY_OWNED),
        fc.tuple(guard, ANY_OWNED),
        ANY_TROOPS,
        (offense, defense, troops) => {
          const share = heroesShare(led({ offense, defense }, { troops }));
          expect(share).toBeLessThanOrEqual(HEROES.maxArmySharePercent);
          expect(share).toBeGreaterThan(0);
        },
      ),
    );
  });

  it("un APEX sans aucune cellule fille garde une entrée aux nombres finis", () => {
    const { organelles } = apexPlayer();
    const bare = { troops: partyOf(), organelles: { ...organelles, wall: 0 } };
    for (const hero of ["heros-limule", "heros-ammonite"] as const) {
      const slot = IS_GUARD(hero) ? "defense" : "offense";
      const found = tournamentEntry(led({ [slot]: [hero, NEW] }, bare));
      const numbers = [found?.attackPercent, found?.defensePercent, found?.hero?.attack];
      expect(numbers.every(Number.isFinite)).toBe(true);
    }
  });

  it("un héros plus fort n'affaiblit pas l'armée, à l'arrondi du pour cent près", () => {
    for (const hunter of [100, 1000, 3000, 10_000, 40_000]) {
      const at = (level: number) =>
        strength(
          led(
            { offense: ["heros-limule", { ...NEW, level }] },
            { troops: partyOf({ hunter, guardian: 3000 }) },
          ),
          true,
        );
      for (let level = 2; level <= HEROES.maxLevel; level += 1) {
        expect(at(level)).toBeGreaterThan(at(level - 1) * 0.99);
      }
    }
  });

  it("garde ses bonus : l'entrée a plus d'attaque avec un héros d'attaque", () => {
    const without = tournamentEntry(led({}, ARMY));
    const withHero = tournamentEntry(led({ offense: ["heros-limule", NEW] }, ARMY));
    expect(withHero?.attackPercent ?? 0).toBeGreaterThan(without?.attackPercent ?? 0);
  });
});
