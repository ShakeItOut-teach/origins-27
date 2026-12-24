import { BALANCE, HEROES } from "@o27/data";
import type { HeroId } from "@o27/data";
import type { Battle, BattleLine, BattleLineKey, BattleSide, GameEvent } from "./types";

export type FightEvent = Extract<
  GameEvent,
  {
    readonly type:
      | "huntReturned"
      | "raidReturned"
      | "attackRepelled"
      | "attackSuffered"
      | "leviathanRepelled"
      | "leviathanStruck";
  }
>;

export const FIGHT_FOES = ["pve", "leviathan", "human"] as const;
export type FightFoe = (typeof FIGHT_FOES)[number];

interface Fight {
  readonly battle: Battle;
  readonly hero: HeroId | null;
  readonly foe: FightFoe;
}

function tripFight(
  event: Extract<FightEvent, { readonly type: "huntReturned" | "raidReturned" }>,
): Fight | null {
  if (event.cancelled || event.battle === undefined) return null;
  const { battle, leader } = event;
  const hero = battle.attacker.hero?.hero ?? leader ?? null;
  if (event.type === "raidReturned") {
    return { battle, hero, foe: event.versus === true ? "human" : "pve" };
  }
  return { battle, hero, foe: event.prey.startsWith("e:") ? "leviathan" : "pve" };
}

function fightOf(event: GameEvent): Fight | null {
  if (event.type === "huntReturned" || event.type === "raidReturned") return tripFight(event);
  const suffered = event.type === "attackRepelled" || event.type === "attackSuffered";
  if (suffered || event.type === "leviathanRepelled" || event.type === "leviathanStruck") {
    const foe = !suffered ? "leviathan" : event.versus === true ? "human" : "pve";
    return { battle: event.battle, hero: event.battle.defender.hero?.hero ?? null, foe };
  }
  return null;
}

export function isFight(event: GameEvent): event is FightEvent {
  return fightOf(event) !== null;
}

function percentOf(side: BattleSide, key: BattleLineKey): number {
  return side.lines.find((line) => line.key === key)?.percent ?? 0;
}

function helpersSum(side: BattleSide, read: (line: BattleLine) => number): number {
  return side.lines.reduce(
    (sum, line) => sum + (line.key === "reinforcements" ? read(line) : 0),
    0,
  );
}

interface Camps {
  readonly own: BattleSide;
  readonly foe: BattleSide;
  readonly attacking: boolean;
}

function campsOf(battle: Battle): Camps {
  return battle.mine === "attacker"
    ? { own: battle.attacker, foe: battle.defender, attacking: true }
    : { own: battle.defender, foe: battle.attacker, attacking: false };
}

function slainForce({ own, foe, attacking }: Camps): number {
  const slain = foe.troops.reduce((sum, troop) => sum + troop.lost * troop.each, 0);
  const grown = 100 + percentOf(foe, attacking ? "defenseBonus" : "attackBonus");
  const weakened = 100 + (attacking ? percentOf(own, "attackBonus") : 0);
  const helpers = helpersSum(foe, (line) => line.lost ?? 0);
  return Math.floor((slain * grown + helpers * 100) / weakened);
}

function routedForce({ own, foe, attacking }: Camps): number {
  const rules = BALANCE.rivals.combat;
  const base = attacking ? rules.defenderLossPercent : rules.attackerLossPercent;
  return Math.floor(Math.min(foe.total * rules.maxLossPercent, own.total * base) / 100);
}

export function defeatedForce(battle: Battle, human: boolean): number {
  const camps = campsOf(battle);
  const { own, attacking } = camps;
  const bonus = human && attacking ? percentOf(own, "attackBonus") : 0;
  const force = own.total - helpersSum(own, (line) => line.value);
  const most = (force * HEROES.experience.maxOwnForcePercent) / (100 + bonus);
  return Math.floor(Math.min(most, human ? slainForce(camps) : routedForce(camps)));
}

function lesson(fight: Fight): number {
  const force = defeatedForce(fight.battle, fight.foe === "human");
  return Math.floor(Math.sqrt(force * HEROES.experience.forceTimes));
}

function evenness({ attacker, defender }: Battle): number {
  const enough = Math.max(defender.total, 1) * HEROES.experience.evenForcePercent;
  return Math.min(100, Math.floor((attacker.total * 10_000) / enough));
}

export interface FightExperience {
  readonly hero: HeroId;
  readonly experience: number;
  readonly foe: FightFoe;
}

export function experienceOf(event: GameEvent): FightExperience | null {
  const fight = fightOf(event);
  if (fight === null || fight.hero === null) return null;
  const { hero, foe } = fight;
  const { timesPve, timesLeviathan, timesHuman } = HEROES.experience;
  const learned = lesson(fight);
  if (foe !== "human") {
    return { hero, foe, experience: learned * (foe === "leviathan" ? timesLeviathan : timesPve) };
  }
  const percent = 100 * timesPve + (timesHuman - timesPve) * evenness(fight.battle);
  return { hero, foe, experience: Math.floor((learned * percent) / 100) };
}

export function amberOf(event: GameEvent): number {
  const fight = fightOf(event);
  return fight === null ? 0 : Math.floor(lesson(fight) / HEROES.experience.perAmber);
}
