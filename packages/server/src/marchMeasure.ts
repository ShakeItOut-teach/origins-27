import { MARCH_GESTURES } from "@o27/data";
import { acceptedOrder } from "./acceptedOrder";
import type { OrderReply } from "./service";

export function marchMeasure(body: unknown, reply: OrderReply): Readonly<Record<string, number>> {
  const order = acceptedOrder(body, reply)?.order;
  if (order?.type === "setMarch") return { [MARCH_GESTURES.set]: 1 };
  if (order?.type === "placeGuards") return { [MARCH_GESTURES.guards]: 1 };
  if (order?.type !== "sendHunt" && order?.type !== "sendRaid") return {};
  return order.march === undefined ? {} : { [MARCH_GESTURES.sent]: 1 };
}
