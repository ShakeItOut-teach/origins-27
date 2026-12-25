import type { ApexTitle } from "@o27/core";
import { APEX_LINEAGES } from "@o27/data";
import { DbFailure, dataOf, isRecord } from "./db";
import type { DbClient } from "./db";
import { currentSeason } from "./season";

export interface ApexTitleDeps {
  readonly db: DbClient;
  readonly log: (error: unknown) => void;
}

async function lookUp(db: DbClient, seasonStart: number, playerId: string): Promise<ApexTitle> {
  const before = await currentSeason(db, seasonStart - 1);
  if (before.status === "error") throw new DbFailure(before.error);
  if (before.status === "closed") return "none";
  const row = dataOf(
    await db
      .from("planches")
      .select("planche")
      .eq("joueur", playerId)
      .eq("saison", before.season.start)
      .maybeSingle(),
  );
  const plate = isRecord(row) && isRecord(row.planche) ? row.planche : {};
  return APEX_LINEAGES.find((known) => known === plate.lineage) ?? "none";
}

export async function readApexTitle(
  deps: ApexTitleDeps,
  seasonStart: number,
  playerId: string,
): Promise<ApexTitle | null> {
  try {
    return await lookUp(deps.db, seasonStart, playerId);
  } catch (error) {
    deps.log(error);
    return null;
  }
}
