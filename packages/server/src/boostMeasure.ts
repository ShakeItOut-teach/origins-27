import type { BoostGesture } from "@o27/data";
import { acceptedOrder } from "./acceptedOrder";
import type { OrderReply } from "./service";

const WORKS = {
  hour: "boostHour",
  finish: "boostFinish",
  all: "boostAll",
} as const satisfies Record<string, BoostGesture>;
const RANKS = {
  hour: "boostRankHour",
  finish: "boostRankFinish",
  all: "boostRankAll",
} as const satisfies Record<string, BoostGesture>;

const BIRTH = "boostBirth" satisfies BoostGesture;

export function boostMeasure(body: unknown, reply: OrderReply): Readonly<Record<string, number>> {
  const order = acceptedOrder(body, reply)?.order;
  if (order?.type !== "useBoost") return {};
  if (order.target === "training") return { [BIRTH]: 1 };
  const gestures = order.target === "rankResearch" ? RANKS : WORKS;
  return { [gestures[order.through?.goal ?? "hour"]]: 1 };
}
