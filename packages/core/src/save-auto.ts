import { PLACE_ID } from "./save-reports";
import type { PlayerState } from "./types";

type Auto = Pick<PlayerState, "autoHarvest" | "autoNext">;

export function writeAuto({ autoHarvest, autoNext }: PlayerState): Partial<Auto> {
  return autoNext === null ? { autoHarvest } : { autoHarvest, autoNext };
}

export function readAuto(raw: Readonly<Record<string, unknown>>): Auto {
  const autoNext = raw.autoNext ?? null;
  const autoHarvest = raw.autoHarvest === true;
  if (autoNext === null) return { autoHarvest, autoNext: null };
  if (!autoHarvest || typeof autoNext !== "string" || !PLACE_ID.test(autoNext))
    throw new TypeError("sauvegarde invalide : récolte automatique");
  return { autoHarvest, autoNext };
}
