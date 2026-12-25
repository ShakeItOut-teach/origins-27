import { DAY_MS, seasonEndOf } from "@o27/core";
import type { ApexTitle } from "@o27/core";
import { APEX_LINEAGES, SEASON_CLOSING } from "@o27/data";
import { DbFailure, isRecord, unreadable } from "./db";
import type { DbClient, DbResult } from "./db";
import { latestSeason } from "./season";

export interface ApexTitleDeps {
  readonly db: DbClient;
  readonly clock: () => number;
  readonly log: (error: unknown) => void;
}

function dataOf({ data, error }: DbResult): unknown {
  if (error !== null) throw new DbFailure(error);
  return data;
}

async function seasonBefore(db: DbClient, seasonStart: number): Promise<number | null> {
  const row = dataOf(await latestSeason(db, "debut", seasonStart - 1));
  if (row === null) return null;
  const start = isRecord(row) && typeof row.debut === "string" ? Date.parse(row.debut) : Number.NaN;
  if (Number.isNaN(start)) throw unreadable("saisons");
  return start;
}

async function lookUp(
  { db, clock }: ApexTitleDeps,
  seasonStart: number,
  playerId: string,
): Promise<ApexTitle | null> {
  const before = await seasonBefore(db, seasonStart);
  if (before === null) return "none";
  const row = dataOf(
    await db
      .from("planches")
      .select("planche")
      .eq("joueur", playerId)
      .eq("saison", before)
      .maybeSingle(),
  );
  const plate = isRecord(row) && isRecord(row.planche) ? row.planche : {};
  const lineage = APEX_LINEAGES.find((known) => known === plate.lineage);
  if (lineage !== undefined) return lineage;
  const closed = seasonEndOf(before) + SEASON_CLOSING.keepDays * DAY_MS;
  return clock() >= closed ? "none" : null;
}

export async function readApexTitle(
  deps: ApexTitleDeps,
  seasonStart: number,
  playerId: string,
): Promise<ApexTitle | null> {
  try {
    return await lookUp(deps, seasonStart, playerId);
  } catch (error) {
    deps.log(error);
    return null;
  }
}
