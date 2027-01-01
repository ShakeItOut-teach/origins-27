import { heroSlotBonusIn } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { HeroSlot } from "@o27/data";
import type { Fact } from "./facts";
import { heroBonusFact } from "./statFacts";
import type { Lang } from "./text";

export function placeBonusFact(lang: Lang, state: PlayerState, slot: HeroSlot): Fact | null {
  const bonus = heroSlotBonusIn(state, slot);
  return bonus === null ? null : heroBonusFact(lang, bonus.stat, bonus.hundredths);
}
