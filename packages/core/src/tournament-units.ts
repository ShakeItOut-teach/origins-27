import { BALANCE, HEROES, HERO_SLOTS, TOURNAMENT, TROOP_IDS } from "@o27/data";
import type { HeroId, HeroSlot } from "@o27/data";
import { apexLineage } from "./apex";
import { heroPower } from "./heroes";
import { cellPower } from "./power";
import { defenseParts } from "./rivals";
import { modifierPercent } from "./stats";
import type { TournamentUnit } from "./tournament";
import { aliveParty } from "./troop-force";
import type { OwnedHero, PlayerState } from "./types";

export function apexUnit(state: PlayerState): TournamentUnit {
  const base = cellPower(state);
  const split = TOURNAMENT.lineages[apexLineage(state)];
  return {
    attack: Math.floor((base * split.attackPercent) / 100),
    defense: Math.floor((base * split.defensePercent) / 100),
  };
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

function percentsOf(state: PlayerState): TournamentUnit {
  const home = { ...state, sorties: [] };
  return { attack: modifierPercent(home, "attack"), defense: modifierPercent(home, "defense") };
}

function armyOf(state: PlayerState): TournamentUnit {
  const party = aliveParty(state);
  const apex = apexUnit(state);
  const cells = (pick: "power" | "defense"): number =>
    TROOP_IDS.reduce((sum, id) => sum + party[id] * BALANCE.troops[id][pick], 0);
  return {
    attack: cells("power") + apex.attack,
    defense: cells("defense") + defenseParts(state).wall + apex.defense,
  };
}

function strengthOf(army: TournamentUnit, percent: TournamentUnit): number {
  return army.attack * (100 + percent.attack) + army.defense * (100 + percent.defense);
}

function splitUnit(base: number, split: { attackPercent: number; defensePercent: number }) {
  return {
    attack: Math.floor((base * split.attackPercent) / 100),
    defense: Math.floor((base * split.defensePercent) / 100),
  };
}

function wantedBase(state: PlayerState, { hero, owned }: PlacedHero): number {
  const rules = TOURNAMENT.hero;
  const apex = apexUnit(state);
  return Math.min(
    heroPower(hero, owned) * rules.perPowerTenth +
      state.organelles.symbiosome * rules.perSymbiosomeLevel,
    Math.floor(((apex.attack + apex.defense) * rules.maxApexPercent) / 100),
  );
}

export function tournamentLead(state: PlayerState): TournamentLead {
  const led = percentsOf(state);
  const placed = placedHero(state);
  if (placed === null) return { hero: null, unit: null, percent: led };
  const { slot, hero } = placed;
  const boosted = BOOSTED[slot];
  const alone = percentsOf({ ...state, heroes: { ...state.heroes, [slot]: null } });
  const army = armyOf(state);
  const ceiling = (strengthOf(army, alone) * 100) / (100 - HEROES.maxArmySharePercent);
  const least = { ...led, [boosted]: Math.min(alone[boosted], led[boosted]) };
  const split = TOURNAMENT.hero.roles[HEROES.heroes[hero].role];
  const weight =
    split.attackPercent * (100 + least.attack) + split.defensePercent * (100 + least.defense);
  const room = Math.floor((Math.max(0, ceiling - strengthOf(army, least)) * 100) / weight);
  const unit = splitUnit(Math.min(wantedBase(state, placed), room), split);
  const full = { attack: army.attack + unit.attack, defense: army.defense + unit.defense };
  const left = Math.floor((ceiling - strengthOf(full, least)) / full[boosted]);
  const percent = { ...led, [boosted]: Math.min(led[boosted], least[boosted] + Math.max(0, left)) };
  return { hero, unit, percent };
}

export function heroUnit(state: PlayerState): TournamentUnit | null {
  return tournamentLead(state).unit;
}
