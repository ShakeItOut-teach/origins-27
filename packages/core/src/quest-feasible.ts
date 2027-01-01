import { ALLIANCE_TECH_IDS, BALANCE, EVOLUTION_IDS, ORGANELLE_IDS, TROOP_IDS } from "@o27/data";
import type { QuestId } from "@o27/data";
import { allianceView, nextRecommended } from "./banners";
import { benchOf } from "./crowd";
import { researchOffer } from "./evolutions";
import { canChooseGenes } from "./gene-grid";
import { partyOf, partyPower } from "./hunt";
import { organelleOpen } from "./open-organelles";
import { reachablePredators } from "./predators";
import { foePower, maxLevelOf } from "./stats";
import { aliveParty } from "./troop-force";
import { HOUR_MS } from "./types";
import type { PlayerState, Quest } from "./types";
import { nextSeasonDayAt } from "./unlock";

const allied = (state: PlayerState): boolean => state.alliance !== null;

const talks = (state: PlayerState): boolean =>
  state.alliance !== null && benchOf(state, state.alliance.banner).length > 0;

const canBuild = (state: PlayerState): boolean =>
  ORGANELLE_IDS.some(
    (id) => organelleOpen(state, id) && state.organelles[id] < maxLevelOf(state, id),
  );

function canGive(state: PlayerState): boolean {
  const view = allianceView(state);
  return view !== null && nextRecommended(view.tech, ALLIANCE_TECH_IDS) !== null;
}

function canStartEvolution(state: PlayerState): boolean {
  const { research } = state;
  const opens = (then: PlayerState): boolean =>
    EVOLUTION_IDS.some((id) => researchOffer(then, id).blocked === null);
  if (research === null) return opens(state);
  if (research.endsAt > nextSeasonDayAt(state) - HOUR_MS) return false;
  const evolutions = { ...state.evolutions, [research.evolution]: research.toLevel };
  return opens({ ...state, research: null, evolutions });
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
  upgradeStore: canBuild,
  build: canBuild,
  boostBuild: (state) => state.boostMs > 0 && canBuild(state),
  startEvolution: canStartEvolution,
  beatPredator: canBeatPredator,
  giveAlliance: canGive,
  sayHello: talks,
  sendEmoji: talks,
  helpAllies: allied,
  takeGift: allied,
  nearAlly: allied,
};

export function feasible(state: PlayerState, id: QuestId): boolean {
  if (BALANCE.quests.pool[id].tier > state.tier) return false;
  return RULES[id]?.(state) ?? true;
}

const SAME_ACTIONS: readonly (readonly QuestId[])[] = [
  ["build", "upgradeStore"],
  ["tapSugar", "sugarFromMap"],
];

export function sameAsDrawn(id: QuestId, drawn: readonly Quest[]): boolean {
  return SAME_ACTIONS.some(
    (same) => same.includes(id) && drawn.some((quest) => same.includes(quest.id)),
  );
}
