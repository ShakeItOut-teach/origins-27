import { SORTIE_ORDERS } from "@o27/core";
import { SORTIE_GESTURES } from "@o27/data";
import { acceptedOrder } from "./acceptedOrder";
import type { OrderReply } from "./service";

export function sortieMeasure(body: unknown, reply: OrderReply): Readonly<Record<string, number>> {
  const accepted = acceptedOrder(body, reply);
  if (accepted === null || !SORTIE_ORDERS.includes(accepted.order.type)) return {};
  const { sorties } = accepted.state;
  const gesture = SORTIE_GESTURES[Math.min(sorties.length, SORTIE_GESTURES.length) - 1];
  return gesture === undefined ? {} : { [gesture]: 1 };
}
