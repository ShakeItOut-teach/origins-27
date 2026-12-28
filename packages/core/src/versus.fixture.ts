import { BALANCE, BANNER_IDS } from "@o27/data";
import type { BannerId } from "@o27/data";
import {
  DAY_MS,
  advance,
  applyOrder,
  capacity,
  createPlayer,
  humanCard,
  oceanRivals,
  partyOf,
  withCrowd,
} from "./index";
import type { PlayerState } from "./index";

export const SEASON = 1_800_000_000_000;
export const NOW = SEASON + 9 * DAY_MS + 12 * 3_600_000;
const WORLD = 27;

export function banner(index: number): BannerId {
  const found = BANNER_IDS[index];
  if (found === undefined) throw new Error("bannière attendue");
  return found;
}

interface Own {
  readonly flag: BannerId;
  readonly levels?: number;
  readonly when?: number;
}

export function human(
  seed: number,
  slot: number,
  hunters: number,
  { flag, levels = 0, when = NOW }: Own,
): PlayerState {
  const born = createPlayer(seed, SEASON, when, { worldSeed: WORLD, slot });
  const ready: PlayerState = {
    ...born,
    organelles: { ...born.organelles, vacuole: born.organelles.vacuole + levels },
    tier: 9,
    energy: BALANCE.energy.max,
    energyAt: when,
    firstHour: null,
    troops: partyOf({ hunter: hunters }),
    shieldUntil: 0,
    nextRaidAt: NOW + 20 * DAY_MS,
    firstRaidDone: true,
  };
  const half = (id: "sugar" | "bricks" | "proteins"): number => Math.floor(capacity(ready, id) / 2);
  const rich: PlayerState = {
    ...ready,
    resources: { sugar: half("sugar"), bricks: half("bricks"), proteins: half("proteins") },
  };
  const step = advance(rich, when).state;
  if (step.alliance === null) throw new Error("alliance attendue");
  return { ...step, alliance: { ...step.alliance, banner: flag } };
}

export function pair(
  attackers = 40,
  defenders = 20,
  levels = 30,
): { a: PlayerState; d: PlayerState } {
  const alone = human(7, 4, attackers, { flag: banner(0) });
  const near = oceanRivals(alone)[0];
  if (near === undefined) throw new Error("voisin attendu");
  const slot = Number(near.id.slice(2));
  const d0 = human(8, slot, defenders, { flag: banner(1), levels });
  return {
    a: withCrowd(alone, { cards: [humanCard(d0)] }),
    d: withCrowd(d0, { cards: [humanCard(alone)] }),
  };
}

export function send(a: PlayerState, d: PlayerState, count: number) {
  return applyOrder(
    a,
    { type: "sendRaid", rival: `o:${String(d.slot)}`, party: partyOf({ hunter: count }) },
    a.now,
    { opponent: d },
  );
}
