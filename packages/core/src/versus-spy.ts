import { BALANCE } from "@o27/data";
import { partyOf, partySize } from "./hunt";
import { protectedUntil } from "./protection";
import { defenseParts, reinforcements } from "./rivals";
import type { Rival } from "./rivals";
import { marginSpan } from "./span";
import { humanSpied, receptorLevel, spiedLevel, spiesAt, spyPower, spyReveal } from "./spy";
import type { HumanIntel, PlayerState } from "./types";
import { at, humanTarget, lootable } from "./versus";
import type { Outcome } from "./versus";

const HOUR_MS = 3_600_000;
const RULES = BALANCE.rivals.versus;

function cellsSeen(
  cells: number,
  margin: number | null,
): { readonly troopsLow: number; readonly troopsHigh: number } {
  if (margin === null) return { troopsLow: 0, troopsHigh: 0 };
  const { low, high } = marginSpan(cells, margin);
  return { troopsLow: low, troopsHigh: high };
}

function fullDefense(state: PlayerState, when: number): number {
  return defenseParts(state).total + reinforcements(state, when);
}

export function intelOf(target: PlayerState, level: number, when: number): HumanIntel {
  const reveal = spyReveal(level);
  const res = target.resources;
  const loot = lootable(target, when);
  const cells = partySize(target.troops);
  return {
    at: when,
    level,
    total: reveal.total ? res.sugar + res.bricks + res.proteins : 0,
    sugar: reveal.available ? loot.sugar : 0,
    bricks: reveal.available ? loot.bricks : 0,
    proteins: reveal.available ? loot.proteins : 0,
    defense: reveal.power ? fullDefense(target, when) : 0,
    ...cellsSeen(cells, reveal.troopsMargin),
    troops: reveal.everything ? partyOf(target.troops) : null,
    shieldUntil: reveal.everything ? protectedUntil(target, when) : 0,
  };
}

export function spyHuman(state: PlayerState, rival: Rival, opponent?: PlayerState | null): Outcome {
  if (receptorLevel(state) <= 0) return { error: "notBuilt" };
  const target = humanTarget(state, rival, opponent);
  if (target === null) return { error: opponent === null ? "human" : "unknownRival" };
  if (target.tier < RULES.tier) return { error: "newcomer" };
  const level = spyPower(state);
  if (spiedLevel(state, rival.id) >= level) return { error: "alreadySpied" };
  const probes = spiesAt(state, state.now);
  if (probes.spies <= 0) return { error: "noSpies" };
  const spent: PlayerState = { ...state, spies: probes.spies - 1, spiesAt: probes.spiesAt };
  if (opponent && spyPower(opponent) > level) {
    return { state: spent, events: [{ type: "rivalSpyFailed", at: state.now, rival: rival.id }] };
  }
  const view = opponent ? at(opponent, state.now).state : null;
  const intel = view === null ? null : intelOf(view, level, state.now);
  return {
    state: {
      ...spent,
      spiedUntil: {
        ...state.spiedUntil,
        [rival.id]: state.now + BALANCE.rivals.spy.hours * HOUR_MS,
      },
      spyLevels: { ...state.spyLevels, [rival.id]: level },
      intel: intel === null ? state.intel : { ...state.intel, [rival.id]: intel },
    },
    events: [humanSpied(state.now, rival.id, level, intel)],
  };
}
