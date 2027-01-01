import { protectedUntil } from "@o27/core";
import type { Crowd, HumanCard } from "@o27/core";
import { isCount, isRecord } from "./db";

const DAY_MINUTES = 24 * 60;

function shieldedNow(card: HumanCard, guard: unknown, at: number): HumanCard {
  if (!isRecord(guard)) return card;
  const { shieldUntil, nightStart, nightOffUntil } = guard;
  const end = protectedUntil(
    {
      shieldUntil: isCount(shieldUntil) ? shieldUntil : 0,
      nightStart: isCount(nightStart) && nightStart < DAY_MINUTES ? nightStart : null,
      nightOffUntil: isCount(nightOffUntil) ? nightOffUntil : 0,
    },
    at,
  );
  return { ...card, shield: end > at ? end : 0 };
}

export function withShields(crowd: Crowd, guards: unknown, at: number): Crowd {
  if (!isRecord(guards)) return crowd;
  return {
    ...crowd,
    cards: crowd.cards.map((card) => shieldedNow(card, guards[String(card.slot)], at)),
  };
}
