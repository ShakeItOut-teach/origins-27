import { BANNER_IDS } from "@o27/data";
import { readDonations, readResearch } from "./save-donations";
import { isCount, isRecord } from "./save-guards";
import type { Alliance } from "./types";

export function readAlliance(value: unknown, version: number): Alliance | null {
  if (value === null) return null;
  if (!isRecord(value)) throw new TypeError("sauvegarde invalide : alliance");
  const banner = BANNER_IDS.find((id) => id === value.banner);
  const { freeUntil, points, credits, day, helped, gift, syncedAt } = value;
  if (
    banner === undefined ||
    !isCount(freeUntil) ||
    !isCount(points) ||
    !isCount(credits) ||
    !isCount(day) ||
    !isCount(helped) ||
    typeof gift !== "boolean" ||
    !isCount(syncedAt)
  ) {
    throw new TypeError("sauvegarde invalide : alliance");
  }
  return {
    banner,
    freeUntil,
    points,
    credits,
    day,
    ...readDonations(value, version),
    helped,
    gift,
    ...readResearch(value, version),
    syncedAt,
    ...(isCount(value.vote) ? { vote: value.vote } : {}),
  };
}
