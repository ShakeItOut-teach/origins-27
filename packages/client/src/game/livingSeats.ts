import type { PigmentId } from "@o27/data";
import type { RingSlot, SlotLook } from "./cellSlots";
import type { Movable } from "./slidePlace";

export const isLiving = ({ level, endsAt }: SlotLook): boolean => level > 0 && endsAt === null;

export function livingSeats(
  slots: readonly RingSlot[],
  wash: Readonly<Partial<Record<Movable, PigmentId>>>,
): string {
  return slots
    .filter(isLiving)
    .map(({ id }) => `${id}:${wash[id] ?? ""}`)
    .join(" ");
}
