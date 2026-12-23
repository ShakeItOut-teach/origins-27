import { BALANCE, HEROES, HERO_IDS, TOURNAMENT } from "@o27/data";
import type { HeroId } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { heroPower } from "./heroes";
import { apexUnit, heroUnit, tournamentEntry } from "./tournament-entry";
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

  it("garde ses bonus : l'entrée a plus d'attaque avec un héros d'attaque", () => {
    const without = tournamentEntry(led({}));
    const withHero = tournamentEntry(led({ offense: ["heros-limule", NEW] }));
    expect(withHero?.attackPercent ?? 0).toBeGreaterThan(without?.attackPercent ?? 0);
  });
});
