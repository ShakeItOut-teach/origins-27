import { BALANCE } from "@o27/data";
import type { ContestPrizes, ContestTheme, ResourceId } from "@o27/data";
import { earnChest } from "./chests";
import {
  closingDay,
  contestNumber,
  contestPrizes,
  contestTheme,
  specimensCountFrom,
} from "./contest-calendar";
import { slainByHumans, slainForce } from "./contest-wins";
import { crowdStamp, humansBySlot } from "./crowd";
import { middleProduction } from "./middle-production";
import { WORLD_PLACES, isGuestPlace } from "./places";
import { organismScore, playerScore, ranking } from "./power";
import type { Ranking } from "./power";
import { organismProfile } from "./rivals";
import type { OrganismName } from "./specimen";
import { DAY_MS, MICRO } from "./types";
import type { GameEvent, PlayerState, Step } from "./types";
import { seasonDay } from "./unlock";

const RULES = BALANCE.contest;

export interface ContestGain extends Readonly<Record<ResourceId, number>> {
  readonly boosts: number;
  readonly heroChests: number;
}

export function contestChests({ topChests }: ContestPrizes, rank: number): number {
  return topChests[rank - 1] ?? 0;
}

export function contestGain(
  { rows }: Pick<Ranking, "rows">,
  rank: number,
  prizes: ContestPrizes,
): ContestGain | null {
  const band = prizes.rewards.find(({ toRank }) => rank <= toRank);
  if (rank < 1 || band === undefined) return null;
  return {
    ...middleProduction(rows, band.productionHours),
    proteins: band.proteins * MICRO,
    boosts: band.boosts,
    heroChests: contestChests(prizes, rank),
  };
}

export function contestScore(state: PlayerState, theme: ContestTheme): number {
  return theme === "slain" ? slainForce(state.contest?.wins) : playerScore(state, theme);
}

export function contestProgress(state: PlayerState): number {
  const contest = state.contest;
  if (contest === null) return 0;
  const theme = contestTheme(state.seasonStart, contest.week);
  return Math.max(0, contestScore(state, theme) - contest.base);
}

let othersKey = "";
interface Other {
  readonly slot: number;
  readonly name: OrganismName;
  readonly hue: number;
  readonly score: number;
  readonly human: boolean;
}

let others: readonly Other[] = [];

function specimenProgress(state: PlayerState, slot: number, week: number, day: number): number {
  const { worldSeed, seasonStart } = state;
  const theme = contestTheme(seasonStart, week);
  const scoreOn = (on: number) => organismScore({ worldSeed, seasonStart }, slot, on, theme);
  return Math.max(0, scoreOn(day) - scoreOn(specimensCountFrom(seasonStart, week)));
}

/** La progression de chaque autre organisme, de la plus grande à la plus petite. */
function organismsProgress(state: PlayerState, week: number, day: number): readonly Other[] {
  const { worldSeed, seasonStart } = state;
  const key = [worldSeed, seasonStart, state.slot, week, day, crowdStamp(state)].join("/");
  if (key === othersKey) return others;
  const humans = humansBySlot(state);
  const found: Other[] = [];
  for (let slot = 0; slot < WORLD_PLACES; slot++) {
    if (slot === state.slot) continue;
    const human = humans.get(slot);
    if (human !== undefined) {
      const score = human.week === week ? human.contest : (human.ended?.[week] ?? 0);
      found.push({ slot, name: human.name, hue: human.hue, score, human: true });
      continue;
    }
    if (isGuestPlace(slot)) continue;
    const { name, hue } = organismProfile(state.worldSeed, slot);
    const score = specimenProgress(state, slot, week, day);
    found.push({ slot, name, hue, score, human: false });
  }
  found.sort((one, other) => other.score - one.score || one.slot - other.slot);
  others = found;
  othersKey = key;
  return found;
}

export interface ContestRow {
  /** 1 = le premier. */
  readonly rank: number;
  readonly name: OrganismName;
  readonly hue: number;
  readonly score: number;
  readonly me: boolean;
  /** Un vrai joueur (le joueur lui-même compris). */
  readonly human: boolean;
}

export interface ContestBoard {
  readonly week: number;
  readonly theme: ContestTheme;
  /** Instant où le concours s'arrête. */
  readonly endsAt: number;
  /** Les premiers du concours, le joueur compris s'il en fait partie. */
  readonly rows: readonly ContestRow[];
  readonly mine: ContestRow;
}

export function contestEndsAt(state: Pick<PlayerState, "seasonStart">, week: number): number {
  return state.seasonStart + (closingDay(state.seasonStart, week) - 1) * DAY_MS;
}

function board(state: PlayerState, week: number, score: number): ContestBoard {
  const list = organismsProgress(state, week, seasonDay(state, state.now));
  // À progression égale, le joueur passe devant.
  const ahead = list.filter((entry) => entry.score > score).length;
  const mine: ContestRow = { rank: ahead + 1, name: "", hue: 0, score, me: true, human: true };
  const rows: ContestRow[] = [];
  for (let index = 0; index < list.length && rows.length < RULES.top; index++) {
    if (index === ahead) rows.push(mine);
    const entry = list[index];
    if (entry === undefined || rows.length >= RULES.top) break;
    rows.push({
      rank: index < ahead ? index + 1 : index + 2,
      name: entry.name,
      hue: entry.hue,
      score: entry.score,
      me: false,
      human: entry.human,
    });
  }
  return {
    week,
    theme: contestTheme(state.seasonStart, week),
    endsAt: contestEndsAt(state, week),
    rows,
    mine,
  };
}

/** Le classement du concours en cours, tel que le joueur le voit ; `null` s'il n'y en a pas. */
export function contestBoard(state: PlayerState): ContestBoard | null {
  const contest = state.contest;
  if (contest === null) return null;
  return board(state, contest.week, contestProgress(state));
}

function endContest(
  state: PlayerState,
  ended: NonNullable<PlayerState["contest"]>,
  at: number,
): Step {
  const { seasonStart } = state;
  const theme = contestTheme(seasonStart, ended.week);
  const eve = { ...state, now: contestEndsAt(state, ended.week) - 1 };
  const { rank, score } = board(eve, ended.week, contestProgress(state)).mine;
  const human = slainByHumans(ended.wins);
  const over: GameEvent = {
    ...{ type: "contestEnded", at, week: ended.week, theme, rank, score },
    ...(human === 0 ? {} : { human }),
  };
  const left = { ...state, contest: null };
  const prizes = contestPrizes(seasonStart, ended.week);
  const gain = score === 0 ? null : contestGain(ranking(eve, "power"), rank, prizes);
  if (gain === null) return { state: left, events: [over] };
  const { heroChests, ...loot } = gain;
  const chest = earnChest(left, {
    ...{ kind: "contest", at, level: rank, ...loot, energy: 0 },
    ...(heroChests === 0 ? {} : { heroChests }),
  });
  return { state: chest.state, events: [over, ...chest.events] };
}

export function contestStep(state: PlayerState, at: number): Step {
  if (state.tier < RULES.tier) return { state, events: [] };
  const { seasonStart } = state;
  const week = contestNumber(seasonStart, seasonDay(state, at));
  if ((state.contest?.week ?? -1) === week) return { state, events: [] };
  const step =
    state.contest === null ? { state, events: [] } : endContest(state, state.contest, at);
  if (week < 0) return step;
  const base = contestScore(step.state, contestTheme(seasonStart, week));
  return { ...step, state: { ...step.state, contest: { week, base } } };
}
