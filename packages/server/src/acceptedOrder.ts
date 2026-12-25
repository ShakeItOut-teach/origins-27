import type { PlayerState } from "@o27/core";
import { OrderRequestSchema } from "@o27/data";
import type { Order } from "@o27/data";
import type { OrderReply } from "./service";

export function acceptedOrder(
  body: unknown,
  reply: OrderReply,
): { readonly order: Order; readonly state: PlayerState } | null {
  if (reply.status !== "done" || !reply.outcome.ok || reply.replayed === true) return null;
  const parsed = OrderRequestSchema.safeParse(body);
  return parsed.success ? { order: parsed.data.order, state: reply.state } : null;
}
