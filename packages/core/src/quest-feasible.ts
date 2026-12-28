import { BALANCE, EVOLUTION_IDS, TROOP_IDS } from "@o27/data";
import type { QuestId } from "@o27/data";
import { benchOf } from "./crowd";
import { researchOffer } from "./evolutions";
import { canChooseGenes } from "./gene-grid";
import { partyOf, partyPower } from "./hunt";
import { reachablePredators } from "./predators";
import { allyToApproach } from "./quest-approach";
import { foePower, maxLevelOf } from "./stats";
import { aliveParty } from "./troop-force";
import { HOUR_MS } from "./types";
import type { PlayerState } from "./types";
import { nextSeasonDayAt } from "./unlock";

const allied = (state: PlayerState): boolean => state.alliance !== null;

const talks = (state: PlayerState): boolean =>
  state.alliance !== null && benchOf(state, state.alliance.banner).length > 0;

function canStartEvolution(state: PlayerState): boolean {
  const { research } = state;
  if (research !== null && research.endsAt > nextSeasonDayAt(state) - HOUR_MS) return false;
  return EVOLUTION_IDS.some((id) => researchOffer(state, id).blocked === null);
}

function canBeatPredator(state: PlayerState): boolean {
  const party = aliveParty(state);
  if (TROOP_IDS.every((id) => party[id] === 0)) return false;
  return reachablePredators(state).some(
    ({ kind, power }) => partyPower(partyOf(party), kind) > foePower(state, power),
  );
}

const RULES: Partial<Readonly<Record<QuestId, (state: PlayerState) => boolean>>> = {
  mutate: canChooseGenes,
  upgradeStore: (state) => state.organelles.vacuole < maxLevelOf(state, "vacuole"),
  boostBuild: (state) => state.boostMs > 0,
  startEvolution: canStartEvolution,
  beatPredator: canBeatPredator,
  giveAlliance: allied,
  sayHello: talks,
  sendEmoji: talks,
  helpAllies: allied,
  takeGift: allied,
  nearAlly: (state) => allyToApproach(state, BALANCE.quests.pool.nearAlly.max) !== null,
};

export function feasible(state: PlayerState, id: QuestId): boolean {
  if (BALANCE.quests.pool[id].tier > state.tier) return false;
  return RULES[id]?.(state) ?? true;
}
