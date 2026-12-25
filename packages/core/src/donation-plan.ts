import { BALANCE, RESOURCE_IDS } from "@o27/data";
import type { AllianceTechId, ResourceId } from "@o27/data";
import { allianceToday, donateOnce, donationCost } from "./alliance";
import { allianceView, techThreshold } from "./banners";
import { DAY_MS } from "./types";
import type { OrderErrorCode, PlayerState } from "./types";
import { seasonDay } from "./unlock";

export interface DonationLot {
  readonly credits: number;
  readonly research: number;
}

export interface DonationPlan {
  readonly refusal: OrderErrorCode | null;
  readonly lots: readonly DonationLot[];
}

const creditsOf = (state: PlayerState): number => state.alliance?.credits ?? 0;

export function donationPlan(state: PlayerState, tech: AllianceTechId): DonationPlan {
  const lots: DonationLot[] = [];
  const room =
    techThreshold(BALANCE.alliance.tech.maxLevel) - (allianceView(state)?.tech[tech] ?? 0);
  let step = donateOnce(state, tech);
  while (!("error" in step)) {
    const credits = creditsOf(step.state) - creditsOf(state);
    lots.push({ credits, research: Math.min(room, credits) });
    step = donateOnce(step.state, tech);
  }
  return { refusal: lots.length === 0 ? step.error : null, lots };
}

export function givenToday(state: PlayerState): Readonly<Record<ResourceId, number>> {
  const { donations } = allianceToday(state);
  const cost = donationCost();
  const given: Record<ResourceId, number> = { sugar: 0, bricks: 0, proteins: 0 };
  for (const id of RESOURCE_IDS) given[id] = donations * cost[id];
  return given;
}

export function donationsBackAt(state: PlayerState): number {
  return state.seasonStart + seasonDay(state, state.now) * DAY_MS;
}
