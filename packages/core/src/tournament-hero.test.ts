import { BALANCE, HEROES, HERO_IDS, TOURNAMENT, TROOP_IDS } from "@o27/data";
import type { HeroId } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { heroPower } from "./heroes";
import { partyOf } from "./hunt";
import { tournamentEntry } from "./tournament-entry";
import { apexUnit, heroUnit } from "./tournament-units";
import { apexPlayer } from "./tournament.fixture";
import type { TournamentUnit } from "./tournament";
import type { OwnedHero, PlayerState } from "./types";

const HERO = TOURNAMENT.hero;
const SYMBIOSOME = BALANCE.apex.allBuildingsLevel;
const NEW: OwnedHero = { level: 1, stars: 0, absorbed: 0 };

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

function strength(state: PlayerState, withUnit: boolean): number {
  const found = tournamentEntry(state);
  if (found === null) throw new Error("entrée attendue");
  const hero = withUnit ? found.hero : null;
  const cells = (pick: "power" | "defense") =>
    TROOP_IDS.reduce((sum, id) => sum + found.troops[id] * BALANCE.troops[id][pick], 0);
  return (
    (cells("power") + found.apex.attack + (hero?.attack ?? 0)) * (100 + found.attackPercent) +
    (cells("defense") + found.wall + found.apex.defense + (hero?.defense ?? 0)) *
      (100 + found.defensePercent)
  );
}

const total = (unit: TournamentUnit | null): number => (unit?.attack ?? 0) + (unit?.defense ?? 0);

describe("le héros du joueur comme unité du tournoi (ADR 0170)", () => {
  it("n'existe pas sans héros placé, même avec un Symbiosome au plus haut", () => {
    const state = led({});
    expect(heroUnit(state)).toBeNull();
    expect(tournamentEntry(state)?.hero).toBeNull();
    expect(tournamentEntry(state)).not.toHaveProperty("heroId");
  });

  it("sa force vient de la sienne et du Symbiosome, partagée selon son rôle", () => {
    const state = led({ offense: ["heros-limule", NEW] });
    const base =
      heroPower("heros-limule", NEW) * HERO.perPowerTenth + SYMBIOSOME * HERO.perSymbiosomeLevel;
    expect(heroUnit(state)).toEqual({
      attack: Math.floor((base * HERO.roles.attack.attackPercent) / 100),
      defense: Math.floor((base * HERO.roles.attack.defensePercent) / 100),
    });
    expect(tournamentEntry(state)).toMatchObject({ hero: heroUnit(state), heroId: "heros-limule" });
  });

  it("grandit avec ses niveaux, ses étoiles et la maison des héros", () => {
    const at = (owned: OwnedHero, more: Partial<PlayerState> = {}) =>
      total(heroUnit(led({ offense: ["heros-limule", owned] }, more)));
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
    const unit = heroUnit(guard);
    expect(unit?.defense ?? 0).toBeGreaterThan(unit?.attack ?? 0);
  });

  it("il reste plus petit que l'APEX, quel que soit le héros et sa force", () => {
    const owned = fc.record({
      level: fc.integer({ min: 1, max: HEROES.maxLevel }),
      stars: fc.integer({ min: 0, max: HEROES.maxStars }),
      absorbed: fc.integer({ min: 0, max: 20_000 }),
    });
    fc.assert(
      fc.property(fc.constantFrom(...HERO_IDS), owned, (hero, mine) => {
        const slot = HEROES.heroes[hero].role === "defense" ? "defense" : "offense";
        const state = led({ [slot]: [hero, mine] });
        expect(total(heroUnit(state))).toBeGreaterThan(0);
        expect(total(heroUnit(state))).toBeLessThan(total(apexUnit(state)));
      }),
    );
  });

  it("unité et bonus ensemble, il ne dépasse jamais 25 % de l'armée (ADR 0145)", () => {
    const owned = fc.record({
      level: fc.integer({ min: 1, max: HEROES.maxLevel }),
      stars: fc.integer({ min: 0, max: HEROES.maxStars }),
      absorbed: fc.integer({ min: 0, max: 20_000 }),
    });
    const hunters = fc.integer({ min: 0, max: 50_000 });
    fc.assert(
      fc.property(fc.constantFrom(...HERO_IDS), owned, hunters, (hero, mine, hunter) => {
        const slot = HEROES.heroes[hero].role === "defense" ? "defense" : "offense";
        const state = led({ [slot]: [hero, mine] }, { troops: partyOf({ hunter, guardian: 30 }) });
        const alone = { ...state, heroes: { ...state.heroes, [slot]: null } };
        const whole = strength(state, true);
        const share = ((whole - strength(alone, false)) * 100) / whole;
        expect(share).toBeLessThanOrEqual(HEROES.maxArmySharePercent);
        expect(share).toBeGreaterThan(0);
      }),
    );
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
    const without = tournamentEntry(led({}));
    const withHero = tournamentEntry(led({ offense: ["heros-limule", NEW] }));
    expect(withHero?.attackPercent ?? 0).toBeGreaterThan(without?.attackPercent ?? 0);
  });
});
