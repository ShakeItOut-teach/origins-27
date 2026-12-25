import { SORTIE_ORDERS } from "@o27/core";
import { OrderRequestSchema, SORTIE_GESTURES } from "@o27/data";
import type { OrderReply } from "./service";

export function sortieMeasure(body: unknown, reply: OrderReply): Readonly<Record<string, number>> {
  if (reply.status !== "done" || !reply.outcome.ok || reply.replayed === true) return {};
  const parsed = OrderRequestSchema.safeParse(body);
  if (!parsed.success || !SORTIE_ORDERS.includes(parsed.data.order.type)) return {};
  const { sorties } = reply.state;
  const gesture = SORTIE_GESTURES[Math.min(sorties.length, SORTIE_GESTURES.length) - 1];
  return gesture === undefined ? {} : { [gesture]: 1 };
}
