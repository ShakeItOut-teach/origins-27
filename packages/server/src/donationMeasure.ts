import type { DonationGesture } from "@o27/data";
import { acceptedOrder } from "./acceptedOrder";
import type { OrderReply } from "./service";

export function donationMeasure(
  body: unknown,
  reply: OrderReply,
): Readonly<Record<string, number>> {
  const order = acceptedOrder(body, reply)?.order;
  if (order?.type !== "donate") return {};
  const { count = 1 } = order;
  const lot: DonationGesture = count > 1 ? "donationMany" : "donationOne";
  return { [lot]: 1, donationsGiven: count } satisfies Partial<Record<DonationGesture, number>>;
}
