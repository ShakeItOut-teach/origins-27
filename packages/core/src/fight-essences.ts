import { ESSENCE_SOURCES, FIGHT_ESSENCES, HEROES, HERO_RARITIES } from "@o27/data";
import type { EssenceSource, HeroId } from "@o27/data";
import { foeMark } from "./crowd";
import { isEven } from "./experience";
import { addCells, heroCellsNeeded } from "./heroes";
import { HOUR_MS } from "./types";
import type {
  EssenceGain,
  GameEvent,
  HeroEssences,
  Heroes,
  OrderErrorCode,
  PlayerState,
  Step,
} from "./types";
import { orderTier, seasonDay } from "./unlock";

export const REVENGE_MS = FIGHT_ESSENCES.revengeHours * HOUR_MS;

const NONE: HeroEssences = {
  followed: null,
  waiting: 0,
  day: 0,
  paid: {},
  attackers: {},
  repelled: [],
  formed: [],
};

export function essencesOf(heroes: Heroes): HeroEssences {
  return heroes.essences ?? NONE;
}

export function essencesOpen(state: Pick<PlayerState, "tier">): boolean {
  return state.tier >= orderTier("followHero");
}

export function essencesWanted(heroes: Heroes, hero: HeroId): number {
  const owned = heroes.owned[hero];
  const lots = owned === undefined ? HEROES.maxStars + 1 : HEROES.maxStars - owned.stars;
  return Math.max(0, lots * heroCellsNeeded(hero) - heroes.cells[hero]);
}

export function paidToday(state: PlayerState, source: EssenceSource, at: number): number {
  const { day, paid } = essencesOf(state.heroes);
  return day === seasonDay(state, at) ? (paid[source] ?? 0) : 0;
}

export function attackToAvenge(
  state: PlayerState,
  rival: string,
  human: boolean,
  at: number,
): number | null {
  const attackedAt = essencesOf(state.heroes).attackers[foeMark(state, rival, human)];
  return attackedAt === undefined || at - attackedAt > REVENGE_MS ? null : attackedAt;
}

type Foe = Extract<GameEvent, { readonly type: "attackRepelled" | "attackSuffered" }>;
type Pillage = Extract<GameEvent, { readonly type: "raidReturned" }>;

export const markOf = (state: PlayerState, event: Foe | Pillage): string =>
  (event.type === "raidReturned" ? event.foe : undefined) ??
  foeMark(state, event.rival, event.versus === true);

const meant = (event: Foe): boolean =>
  event.friend !== true && (event.versus !== true || isEven(event.battle));

function sourcesOf(state: PlayerState, event: GameEvent): readonly EssenceSource[] {
  if (event.type === "attackRepelled") {
    const known = essencesOf(state.heroes).repelled.includes(markOf(state, event));
    return meant(event) && !known ? ["repelled"] : [];
  }
  if (event.type === "huntReturned") {
    return event.won && !event.cancelled && event.prey.startsWith("e:") ? ["leviathan"] : [];
  }
  if (event.type !== "raidReturned" || !event.won || event.cancelled || event.friend) return [];
  return [
    ...(event.avenges === undefined ? [] : (["revenge"] as const)),
    ...(event.newFoe === true ? (["newFoe"] as const) : []),
  ];
}

function withEssences(state: PlayerState, more: Partial<HeroEssences>): PlayerState {
  const { heroes } = state;
  return { ...state, heroes: { ...heroes, essences: { ...essencesOf(heroes), ...more } } };
}

function attacked(state: PlayerState, event: GameEvent): PlayerState {
  if (event.type !== "attackRepelled" && event.type !== "attackSuffered") return state;
  if (!meant(event)) return state;
  const { attackers } = essencesOf(state.heroes);
  const recent = Object.entries({ ...attackers, [markOf(state, event)]: event.at })
    .filter(([, at]) => event.at - at <= REVENGE_MS)
    .sort(([one], [other]) => (one < other ? -1 : 1));
  return withEssences(state, { attackers: Object.fromEntries(recent) });
}

function settled(state: PlayerState, event: GameEvent): PlayerState {
  if (event.type !== "raidReturned" || !event.won || event.avenges === undefined) return state;
  if (event.friend !== true && event.essences?.gains.revenge === undefined) return state;
  const mark = markOf(state, event);
  const { attackers } = essencesOf(state.heroes);
  if ((attackers[mark] ?? Infinity) > event.avenges) return state;
  const left = Object.entries(attackers).filter(([other]) => other !== mark);
  return withEssences(state, { attackers: Object.fromEntries(left) });
}

export function poured(state: PlayerState, at: number): Step {
  const { followed, waiting } = essencesOf(state.heroes);
  if (followed === null) return { state, events: [] };
  const given = Math.min(waiting, essencesWanted(state.heroes, followed));
  if (given === 0) return { state, events: [] };
  const events: GameEvent[] = [];
  const left = withEssences(state, { waiting: waiting - given });
  const heroes = addCells(left.heroes, followed, given, { at, events });
  const next = { ...left, heroes };
  if (events.length === 0) return { state: next, events };
  const formed = [...essencesOf(heroes).formed, followed].sort();
  const told = events.map((event) =>
    event.type === "heroGained" ? { ...event, byFights: true as const } : event,
  );
  return { state: withEssences(next, { formed }), events: told };
}

function paidFor(state: PlayerState, event: GameEvent): Step {
  const sources = sourcesOf(state, event).filter(
    (source) => paidToday(state, source, event.at) < FIGHT_ESSENCES.gains[source].perDay,
  );
  if (sources.length === 0) return { state, events: [event] };
  const gains = Object.fromEntries(
    sources.map((source) => [source, FIGHT_ESSENCES.gains[source].essences]),
  ) as EssenceGain["gains"];
  const amount = sources.reduce((sum, source) => sum + FIGHT_ESSENCES.gains[source].essences, 0);
  const before = essencesOf(state.heroes);
  const paid = Object.fromEntries(
    ESSENCE_SOURCES.flatMap((source) => {
      const count = paidToday(state, source, event.at) + (sources.includes(source) ? 1 : 0);
      return count === 0 ? [] : [[source, count]];
    }),
  );
  const repelled =
    event.type === "attackRepelled"
      ? [...before.repelled, markOf(state, event)].sort()
      : before.repelled;
  const earned = withEssences(state, {
    ...{ day: seasonDay(state, event.at), paid, repelled },
    waiting: before.waiting + amount,
  });
  const step = poured(earned, event.at);
  const waiting = Math.min(amount, essencesOf(step.state.heroes).waiting);
  const essences: EssenceGain = { hero: before.followed, gains, waiting };
  return { state: step.state, events: [{ ...event, essences } as GameEvent, ...step.events] };
}

export function trackEssences(state: PlayerState, events: readonly GameEvent[]): Step {
  if (!essencesOpen(state)) return { state, events };
  let current = state;
  const told: GameEvent[] = [];
  for (const event of events) {
    const step = paidFor(attacked(current, event), event);
    current = step.events.reduce<PlayerState>((known, one) => settled(known, one), step.state);
    told.push(...step.events);
  }
  return { state: current, events: told };
}

export function followRefusal(
  heroes: Heroes,
  hero: HeroId,
): Extract<OrderErrorCode, "tooRare" | "maxStars"> | null {
  const { rarity } = HEROES.heroes[hero];
  const highest = HERO_RARITIES.indexOf(FIGHT_ESSENCES.highestRarity);
  if (HERO_RARITIES.indexOf(rarity) > highest) return "tooRare";
  return essencesWanted(heroes, hero) === 0 ? "maxStars" : null;
}

export function followHero(
  state: PlayerState,
  hero: HeroId,
): Step | { readonly error: OrderErrorCode } {
  const refused = followRefusal(state.heroes, hero);
  if (refused !== null) return { error: refused };
  return poured(withEssences(state, { followed: hero }), state.now);
}
