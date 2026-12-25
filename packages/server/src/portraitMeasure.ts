import { GESTURE_KEEP_DAYS, GESTURE_MAX, OrderRequestSchema, portraitGestures } from "@o27/data";
import { dayOf } from "./community";
import type { OrderReply } from "./service";

export function portraitMeasure(body: unknown, reply: OrderReply): Record<string, unknown> | null {
  if (reply.status !== "done" || !reply.outcome.ok || reply.replayed === true) return null;
  const parsed = OrderRequestSchema.safeParse(body);
  if (!parsed.success || parsed.data.order.type !== "choosePortrait") return null;
  const { now, tier } = reply.state;
  return {
    p_jour: dayOf(now),
    p_palier: tier,
    p_gestes: Object.fromEntries(portraitGestures(parsed.data.order).map((name) => [name, 1])),
    p_plafond: GESTURE_MAX,
    p_garder_jours: GESTURE_KEEP_DAYS,
  };
}
