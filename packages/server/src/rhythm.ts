import { RHYTHM, RhythmRequestSchema } from "@o27/data/rhythm";
import type { DbClient } from "./db";
import { json, serverError } from "./http";
import type { GameResponse } from "./http";

const HOUR_SECONDS = 3600;

export interface RhythmDeps {
  readonly db: DbClient;
  readonly log: (error: unknown) => void;
}

export function asksRhythms(body: unknown): boolean {
  return RhythmRequestSchema.safeParse(body).success;
}

export async function handleRhythms(deps: RhythmDeps, playerId: string): Promise<GameResponse> {
  const { data, error } = await deps.db.rpc("statistiques_rythmes", {
    p_joueur: playerId,
    p_jours: RHYTHM.shownDays,
    p_pauses: RHYTHM.pauseHours.map((hours) => hours * HOUR_SECONDS),
    p_parts: RHYTHM.equalShares,
    p_heures: RHYTHM.playedHours,
    p_minimum: RHYTHM.fewReturns,
  });
  if (error !== null) {
    deps.log(error);
    return serverError();
  }
  if (data === null) return json(403, { error: "gardien" });
  return json(200, { rythmes: data });
}
