import { DAY_MS, createPlayer, partyOf, withCrowd } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { humanCard } from "./human.fixture";

const SEASON = 1_800_000_000_000;

export function atRank(rank: number, day = 6): PlayerState {
  const now = SEASON + (day - 1) * DAY_MS + 3_600_000;
  const born = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
  const cards = Array.from({ length: rank - 1 }, (_, index) => {
    const card = humanCard(400 + index);
    return { ...card, scores: { ...card.scores, power: 900_000_000 - index } };
  });
  return withCrowd({ ...born, tier: 9, troops: partyOf({ hunter: 2_000_000 }) }, { cards });
}
