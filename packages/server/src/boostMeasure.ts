import type { BoostGesture } from "@o27/data";
import { acceptedOrder } from "./acceptedOrder";
import type { OrderReply } from "./service";

const GESTURE = {
  hour: "boostHour",
  finish: "boostFinish",
  all: "boostAll",
} as const satisfies Record<string, BoostGesture>;

export function boostMeasure(body: unknown, reply: OrderReply): Readonly<Record<string, number>> {
  const order = acceptedOrder(body, reply)?.order;
  return order?.type === "useBoost" ? { [GESTURE[order.through?.goal ?? "hour"]]: 1 } : {};
}
