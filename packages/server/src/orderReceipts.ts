import { ORDER_RECEIPTS } from "@o27/data";
import type { DbClient } from "./db";

interface PurgeDeps {
  readonly db: DbClient;
  readonly log: (error: unknown) => void;
}

const LOT = {
  p_limite: ORDER_RECEIPTS.purgeBatch,
  p_garder_jours: ORDER_RECEIPTS.keepDays,
} as const;

export async function purgeOrders({ db, log }: PurgeDeps): Promise<void> {
  for (let pass = 0; pass < ORDER_RECEIPTS.purgePasses; pass += 1) {
    const { data, error } = await db.rpc("purger_ordres", LOT);
    if (error !== null) {
      log(error);
      return;
    }
    if (data !== LOT.p_limite) return;
  }
}
