import { HEROES, HERO_SLOTS, TOURNAMENT } from "@o27/data";
import type { ApexLineage, HeroId, HeroSlot } from "@o27/data";
import { apexLineage } from "./apex";
import { heroPower } from "./heroes";
import { cellPower } from "./power";
import { defenseParts } from "./rivals";
import { armyHundredths } from "./stats";
import type { TournamentUnit } from "./tournament";
import { troopForce } from "./troop-force";
import type { OwnedHero, PlayerState } from "./types";

export function apexUnit(
  state: PlayerState,
  lineage: ApexLineage = apexLineage(state),
): TournamentUnit {
  return splitUnit(cellPower(state), TOURNAMENT.lineages[lineage]);
}

interface PlacedHero {
  readonly slot: HeroSlot;
  readonly hero: HeroId;
  readonly owned: OwnedHero;
}

export interface TournamentLead {
  readonly hero: HeroId | null;
  readonly unit: TournamentUnit | null;
  readonly percent: TournamentUnit;
}

const BOOSTED = { offense: "attack", defense: "defense" } as const satisfies Record<
  HeroSlot,
  keyof TournamentUnit
>;

function placedHero({ heroes }: PlayerState): PlacedHero | null {
  for (const slot of HERO_SLOTS) {
    const hero = heroes[slot];
    const owned = hero === null ? undefined : heroes.owned[hero];
    if (hero !== null && owned !== undefined) return { slot, hero, owned };
  }
  return null;
}

function hundredthsOf(state: PlayerState): TournamentUnit {
  const home = { ...state, sorties: [] };
  return { attack: armyHundredths(home, "attack"), defense: armyHundredths(home, "defense") };
}

function percentOf({ attack, defense }: TournamentUnit): TournamentUnit {
  return { attack: attack / 100, defense: defense / 100 };
}

function armyOf(state: PlayerState): TournamentUnit {
  const cells = troopForce(state);
  return { attack: cells.attack, defense: cells.defense + defenseParts(state).wall };
}

function strengthOf(army: TournamentUnit, bonus: TournamentUnit): number {
  return army.attack * (10_000 + bonus.attack) + army.defense * (10_000 + bonus.defense);
}

function splitUnit(
  base: number,
  split: { attackPercent: number; defensePercent: number },
): TournamentUnit {
  return {
    attack: Math.floor((base * split.attackPercent) / 100),
    defense: Math.floor((base * split.defensePercent) / 100),
  };
}

const PPM = 1_000_000;

function wantedBase(
  state: PlayerState,
  army: TournamentUnit,
  { hero, owned }: PlacedHero,
  lineage: ApexLineage,
): number {
  const rules = TOURNAMENT.hero;
  const apex = apexUnit(state, lineage);
  const ppm =
    heroPower(hero, owned) * rules.armyPpmPerPowerTenth +
    state.organelles.symbiosome * rules.armyPpmPerSymbiosomeLevel;
  return Math.min(
    Math.floor(((army.attack + army.defense) * ppm) / PPM),
    Math.floor(((apex.attack + apex.defense) * rules.maxApexPercent) / 100),
  );
}

export function tournamentLead(
  state: PlayerState,
  lineage: ApexLineage = apexLineage(state),
): TournamentLead {
  const led = hundredthsOf(state);
  const placed = placedHero(state);
  if (placed === null) return { hero: null, unit: null, percent: percentOf(led) };
  const { slot, hero } = placed;
  const boosted = BOOSTED[slot];
  const none = hundredthsOf({
    ...state,
    heroes: { ...state.heroes, offense: null, defense: null },
  });
  const army = armyOf(state);
  const ceiling = (strengthOf(army, none) * 100) / (100 - HEROES.maxArmySharePercent);
  const least = { ...led, [boosted]: Math.min(none[boosted], led[boosted]) };
  const split = TOURNAMENT.hero.roles[HEROES.heroes[hero].role];
  const weight =
    split.attackPercent * (10_000 + least.attack) + split.defensePercent * (10_000 + least.defense);
  const room = Math.floor((Math.max(0, ceiling - strengthOf(army, least)) * 100) / weight);
  const unit = splitUnit(Math.min(wantedBase(state, army, placed, lineage), room), split);
  const full = { attack: army.attack + unit.attack, defense: army.defense + unit.defense };
  const left = Math.floor((ceiling - strengthOf(full, least)) / Math.max(1, full[boosted]));
  const bonus = { ...led, [boosted]: Math.min(led[boosted], least[boosted] + Math.max(0, left)) };
  return { hero, unit, percent: percentOf(bonus) };
}
