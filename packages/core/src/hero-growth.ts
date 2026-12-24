import { HEROES } from "@o27/data";
import { guardsToday } from "./duels";
import { experienceOf, foeOf, isFight } from "./experience";
import type { FightEvent } from "./experience";
import type { GameEvent, OwnedHero, PlayerState, Step } from "./types";
import { seasonDay } from "./unlock";

export function experienceNeeded(level: number): number | null {
  if (level >= HEROES.maxLevel) return null;
  const { firstLevel, perLevel } = HEROES.experience;
  return firstLevel + perLevel * (level - 1);
}

export function withExperience(owned: OwnedHero, gained: number): OwnedHero {
  let level = owned.level;
  let experience = owned.experience + gained;
  for (;;) {
    const needed = experienceNeeded(level);
    if (needed === null) return { ...owned, level, experience: 0 };
    if (experience < needed) return { ...owned, level, experience };
    experience -= needed;
    level += 1;
  }
}

function firstToday(state: PlayerState, event: FightEvent): boolean {
  if (foeOf(event) === "leviathan") {
    return state.heroes.leviathanDay !== seasonDay(state, event.at);
  }
  if (event.type !== "attackRepelled" && event.type !== "attackSuffered") return true;
  return event.versus !== true || guardsToday(state, event.rival) <= 1;
}

function taught(state: PlayerState, event: FightEvent): Step {
  const untouched = { state, events: [event] };
  const earned = experienceOf(event, firstToday(state, event));
  if (earned === null || earned.experience === 0) return untouched;
  const { hero, foe, experience } = earned;
  const owned = state.heroes.owned[hero];
  if (owned === undefined || owned.level >= HEROES.maxLevel) return untouched;
  const grown = withExperience(owned, experience);
  const trained = { hero, experience, level: grown.level, from: owned.level };
  const told: GameEvent = { ...event, trained };
  const lesson = foe === "leviathan" ? { leviathanDay: seasonDay(state, event.at) } : {};
  const owns = { ...state.heroes.owned, [hero]: grown };
  const heroes = { ...state.heroes, owned: owns, ...lesson };
  return { state: { ...state, heroes }, events: [told] };
}

export function teachHeroes(state: PlayerState, events: readonly GameEvent[]): Step {
  if (state.tier < HEROES.growTier || !events.some(isFight)) return { state, events };
  let current = state;
  const told: GameEvent[] = [];
  for (const event of events) {
    if (!isFight(event)) {
      told.push(event);
      continue;
    }
    const step = taught(current, event);
    current = step.state;
    told.push(...step.events);
  }
  return { state: current, events: told };
}
