import { attackEndsShield, humansBySlot, isSheltered, slotOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { fillText, translate } from "./text";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

export function isProtected(state: PlayerState, id: string): boolean {
  const slot = slotOf(id);
  const card = slot === null ? undefined : humansBySlot(state).get(slot);
  return card !== undefined && isSheltered(card, state.now);
}

export const amProtected = (state: PlayerState): boolean =>
  isVisible("protections", state.tier) && attackEndsShield(state, state.now);

export function protectedCount(state: PlayerState): number {
  let count = 0;
  for (const card of humansBySlot(state).values()) if (isSheltered(card, state.now)) count += 1;
  return count;
}

export const saidProtected = (lang: Lang, name: string, isSafe = false): string =>
  isSafe
    ? fillText(translate(lang, "cut.target"), { n: name, s: translate(lang, "cut.protected") })
    : name;
