import { BALANCE } from "@o27/data";
import type { ResourceId } from "@o27/data";
import { along } from "./curve";
import type { RankRow } from "./power";
import { MICRO } from "./types";

function middlePower(rows: readonly RankRow[]): number {
  const half = rows.length / 2;
  const around = rows.slice(Math.ceil(half) - 1, Math.floor(half) + 1);
  return around.reduce((sum, { score }) => sum + score, 0) / Math.max(1, around.length);
}

export function middleProduction(
  rows: readonly RankRow[],
  hours: number,
): Readonly<Pick<Record<ResourceId, number>, "sugar" | "bricks">> {
  const { sugarPerHour, bricksPercent } = BALANCE.leagueReward;
  const sugar = Math.floor(hours * along(sugarPerHour, middlePower(rows)));
  return { sugar: sugar * MICRO, bricks: Math.floor((sugar * bricksPercent) / 100) * MICRO };
}
