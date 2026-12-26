import type { AllianceTechId, DonationGesture } from "@o27/data";
import { acceptedOrder } from "./acceptedOrder";
import type { OrderReply } from "./service";

const GIVEN_TO: Partial<Record<AllianceTechId, DonationGesture>> = {
  donations: "givenToDonations",
  helping: "givenToHelping",
};

export function donationMeasure(
  body: unknown,
  reply: OrderReply,
): Readonly<Record<string, number>> {
  const order = acceptedOrder(body, reply)?.order;
  if (order?.type !== "donate") return {};
  const { count = 1, tech } = order;
  const lot: DonationGesture = count > 1 ? "donationMany" : "donationOne";
  const counts: Partial<Record<DonationGesture, number>> = { [lot]: 1, donationsGiven: count };
  const target = GIVEN_TO[tech];
  return target === undefined ? counts : { ...counts, [target]: count };
}
