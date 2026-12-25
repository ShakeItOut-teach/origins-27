import { OrderRequestSchema } from "@o27/data";
import type { DonationGesture } from "@o27/data";
import type { OrderReply } from "./service";

export function donationMeasure(
  body: unknown,
  reply: OrderReply,
): Readonly<Record<string, number>> {
  if (reply.status !== "done" || !reply.outcome.ok || reply.replayed === true) return {};
  const parsed = OrderRequestSchema.safeParse(body);
  if (!parsed.success || parsed.data.order.type !== "donate") return {};
  const { count = 1 } = parsed.data.order;
  const lot: DonationGesture = count > 1 ? "donationMany" : "donationOne";
  return { [lot]: 1, donationsGiven: count } satisfies Partial<Record<DonationGesture, number>>;
}
