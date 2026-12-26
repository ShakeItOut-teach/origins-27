import { GESTURE_KEEP_DAYS, GESTURE_MAX } from "@o27/data";
import type { DbClient, DbResult } from "./db";

export interface NoteDeps {
  readonly db: DbClient;
  readonly log: (error: unknown) => void;
  readonly waitUntil: (work: Promise<unknown>) => void;
}

export function later(deps: NoteDeps, name: string, args: Readonly<Record<string, unknown>>): void {
  const work: PromiseLike<DbResult> = deps.db.rpc(name, args);
  const safe = Promise.resolve(work).then(
    (result) => {
      if (result.error !== null) deps.log(result.error);
    },
    (error: unknown) => {
      deps.log(error);
    },
  );
  deps.waitUntil(safe);
}

export function noteGestures(
  deps: NoteDeps,
  day: string,
  tier: number,
  gestures: Readonly<Record<string, number>>,
  max = GESTURE_MAX,
): void {
  if (Object.keys(gestures).length === 0) return;
  later(deps, "noter_gestes", {
    p_jour: day,
    p_palier: tier,
    p_gestes: gestures,
    p_plafond: max,
    p_garder_jours: GESTURE_KEEP_DAYS,
  });
}
