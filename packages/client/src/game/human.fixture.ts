import type { HumanCard } from "@o27/core";
import { RANKING_IDS, PLAIN_PORTRAIT } from "@o27/data";

export const humanCard = (slot: number, banner: HumanCard["banner"] = null): HumanCard => ({
  slot,
  name: "Ragophe",
  hue: 0,
  tier: 6,
  zone: 1,
  scores: Object.fromEntries(RANKING_IDS.map((id) => [id, 0])) as HumanCard["scores"],
  week: 0,
  contest: 0,
  seenAt: 1,
  family: null,
  banner,
  given: 0,
  shield: 0,
  portrait: PLAIN_PORTRAIT,
});
