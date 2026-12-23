/**
 * L'entrée d'un APEX dans le tournoi (ADR 0111) : sa partie figée à la fermeture du monde
 * (décision 6) devient une armée qui ne bouge plus. L'APEX lui-même (décision 2) et son héros
 * (décision 11) y combattent comme des unités, à côté de ses cellules filles.
 */
import { HEROES, HERO_SLOTS, TOURNAMENT } from "@o27/data";
import type { HeroId } from "@o27/data";
import { apexLineage } from "./apex";
import { heroPower } from "./heroes";
import { chosenPaths } from "./paths";
import { cellPower } from "./power";
import { defenseParts } from "./rivals";
import { speciesOf } from "./species";
import { modifierPercent } from "./stats";
import type { TournamentEntry, TournamentUnit } from "./tournament";
import { aliveParty } from "./troop-force";
import type { PlayerState } from "./types";

/**
 * L'unité APEX : une part de la puissance de la cellule (organites, mutations, évolutions, zone),
 * en attaque et en défense selon la lignée. Choix de Claude (spécification du tournoi, partie 5).
 */
export function apexUnit(state: PlayerState): TournamentUnit {
  const base = cellPower(state);
  const split = TOURNAMENT.lineages[apexLineage(state)];
  return {
    attack: Math.floor((base * split.attackPercent) / 100),
    defense: Math.floor((base * split.defensePercent) / 100),
  };
}

export function tournamentHero(state: PlayerState): HeroId | null {
  const { heroes } = state;
  for (const slot of HERO_SLOTS) {
    const hero = heroes[slot];
    if (hero !== null && heroes.owned[hero] !== undefined) return hero;
  }
  return null;
}

export function heroUnit(state: PlayerState): TournamentUnit | null {
  const hero = tournamentHero(state);
  const owned = hero === null ? undefined : state.heroes.owned[hero];
  if (hero === null || owned === undefined) return null;
  const rules = TOURNAMENT.hero;
  const apex = apexUnit(state);
  const base = Math.min(
    heroPower(hero, owned) * rules.perPowerTenth +
      state.organelles.symbiosome * rules.perSymbiosomeLevel,
    Math.floor(((apex.attack + apex.defense) * rules.maxApexPercent) / 100),
  );
  const split = rules.roles[HEROES.heroes[hero].role];
  return {
    attack: Math.floor((base * split.attackPercent) / 100),
    defense: Math.floor((base * split.defensePercent) / 100),
  };
}

/**
 * L'entrée d'un APEX, depuis sa partie figée ; `null` s'il n'a pas pris pied sur la terre
 * ferme. Les cellules en formation ne sont pas nées ; les voisins et les renforts ne comptent
 * pas : chacun combat avec sa propre armée.
 */
export function tournamentEntry(state: PlayerState): TournamentEntry | null {
  if (state.apex === null || state.apex.place === 0) return null;
  const home = { ...state, sorties: [] };
  const heroId = tournamentHero(state);
  return {
    slot: state.slot,
    name: speciesOf(state).name,
    lineage: apexLineage(state),
    banner: state.alliance?.banner ?? null,
    human: true,
    landedAt: state.apex.endsAt,
    troops: aliveParty(state),
    paths: chosenPaths(state),
    attackPercent: modifierPercent(home, "attack"),
    defensePercent: modifierPercent(home, "defense"),
    lossesPercent: modifierPercent(home, "losses"),
    wall: defenseParts(state).wall,
    apex: apexUnit(state),
    hero: heroUnit(state),
    ...(heroId === null ? {} : { heroId }),
  };
}
