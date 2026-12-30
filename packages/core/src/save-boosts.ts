import { BOOST_MS } from "./boost";
import { isCount } from "./save-guards";
import { allBoostsOpen, startPurse } from "./start-boost";
import type { PlayerState } from "./types";

type Purse = Pick<PlayerState, "boostMs" | "startBoostMs">;
type Raw = Readonly<Record<string, unknown>>;

function readTotal(raw: Raw, version: number): number {
  if (version < 45) return isCount(raw.boosts) ? raw.boosts * BOOST_MS : 0;
  if (!isCount(raw.boostMs)) throw new TypeError("sauvegarde invalide : accélérateurs");
  return raw.boostMs;
}

export function readBoosts(raw: Raw, version: number, tier: number): Purse {
  const boostMs = readTotal(raw, version);
  if (version < 50) return { boostMs, startBoostMs: allBoostsOpen(tier) ? 0 : startPurse(boostMs) };
  const { startBoostMs = 0 } = raw;
  if (!isCount(startBoostMs) || startBoostMs > boostMs)
    throw new TypeError("sauvegarde invalide : heure offerte");
  return { boostMs, startBoostMs };
}

export function writeBoosts({ boostMs, startBoostMs }: PlayerState): Partial<Purse> {
  return startBoostMs === 0 ? { boostMs } : { boostMs, startBoostMs };
}
