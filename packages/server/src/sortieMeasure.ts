import { GESTURE_KEEP_DAYS, GESTURE_MAX, OrderRequestSchema, SORTIE_GESTURES } from "@o27/data";
import type { Order } from "@o27/data";
import { dayOf } from "./community";
import type { OrderReply } from "./service";

const DEPARTURES: readonly Order["type"][] = [
  "sendExpedition",
  "gather",
  "sendHunt",
  "huntPredator",
  "tamePredator",
  "huntLeviathan",
  "sendRaid",
];

export function sortieMeasure(body: unknown, reply: OrderReply): Record<string, unknown> | null {
  if (reply.status !== "done" || !reply.outcome.ok || reply.replayed === true) return null;
  const parsed = OrderRequestSchema.safeParse(body);
  if (!parsed.success || !DEPARTURES.includes(parsed.data.order.type)) return null;
  const { sorties, now, tier } = reply.state;
  const gesture = SORTIE_GESTURES[Math.min(sorties.length, SORTIE_GESTURES.length) - 1];
  if (gesture === undefined) return null;
  return {
    p_jour: dayOf(now),
    p_palier: tier,
    p_gestes: { [gesture]: 1 },
    p_plafond: GESTURE_MAX,
    p_garder_jours: GESTURE_KEEP_DAYS,
  };
}
