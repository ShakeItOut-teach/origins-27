import { SPLICED_CELLS_MAX, TROOP_NEXT } from "@o27/data";
import type { SplicingGesture } from "@o27/data";
import { acceptedOrder } from "./acceptedOrder";
import type { OrderReply } from "./service";

export function splicingMeasure(
  body: unknown,
  reply: OrderReply,
): Readonly<Record<string, number>> {
  const order = acceptedOrder(body, reply)?.order;
  if (order?.type !== "transformTroop") return {};
  const cells = Math.min(order.count, SPLICED_CELLS_MAX);
  const counts: Partial<Record<SplicingGesture, number>> =
    TROOP_NEXT[order.troop] === order.into
      ? { spliceNext: 1, spliceCells: cells }
      : { spliceFar: 1, spliceCells: cells, spliceFarCells: cells };
  return counts;
}
