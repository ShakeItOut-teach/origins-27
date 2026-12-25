import { RESOURCE_IDS } from "@o27/data";
import type { AllianceTechId, ResourceId } from "@o27/data";
import { allianceToday, donateOnce, donationCost, oneDonation } from "./alliance";
import { allianceView } from "./banners";
import type { OrderErrorCode, PlayerState } from "./types";
import { nextSeasonDayAt, seasonEndsAt } from "./unlock";

export interface DonationLot {
  readonly credits: number;
  readonly research: number;
  readonly paid: Readonly<Record<ResourceId, number>>;
}

export interface DonationPlan {
  readonly refusal: OrderErrorCode | null;
  readonly lots: readonly DonationLot[];
  readonly single: DonationLot;
}

const creditsOf = (state: PlayerState): number => state.alliance?.credits ?? 0;

function lotBetween(before: PlayerState, after: PlayerState, tech: AllianceTechId): DonationLot {
  const pointsOf = (state: PlayerState): number => allianceView(state)?.tech[tech] ?? 0;
  const paidOf = (id: ResourceId): number => before.resources[id] - after.resources[id];
  return {
    credits: creditsOf(after) - creditsOf(before),
    research: pointsOf(after) - pointsOf(before),
    paid: { sugar: paidOf("sugar"), bricks: paidOf("bricks"), proteins: paidOf("proteins") },
  };
}

export function donationPlan(state: PlayerState, tech: AllianceTechId): DonationPlan {
  const lots: DonationLot[] = [];
  let step = donateOnce(state, tech);
  while (!("error" in step)) {
    lots.push(lotBetween(state, step.state, tech));
    step = donateOnce(step.state, tech);
  }
  const one = oneDonation(state, tech);
  return {
    refusal: lots.length === 0 ? step.error : null,
    lots,
    single: lotBetween(state, "error" in one ? state : one.state, tech),
  };
}

export function givenToday(state: PlayerState): Readonly<Record<ResourceId, number>> {
  const { donations } = allianceToday(state);
  const cost = donationCost();
  const given: Record<ResourceId, number> = { sugar: 0, bricks: 0, proteins: 0 };
  for (const id of RESOURCE_IDS) given[id] = donations * cost[id];
  return given;
}

export function donationsBackAt(state: PlayerState): number | null {
  const at = nextSeasonDayAt(state);
  return at < seasonEndsAt(state) ? at : null;
}
