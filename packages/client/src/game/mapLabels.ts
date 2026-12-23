import { BoxSet } from "./mapBoxes";
import type { Box } from "./mapBoxes";

export const RING_PX = 52;
export const HOME_PX = 64;
const RING_GAP = 6;
const LABEL_HIGH = 20;
const AIMED_HIGH = 36;
const LABEL_GAP = 4;
const LETTER_PX = 7.2;
const LABEL_PAD = 14;
export const LABEL_MAX = 150;

export type LabelSide = "below" | "above";

const BELOW_FIRST: readonly LabelSide[] = ["below", "above"];
const ABOVE_FIRST: readonly LabelSide[] = ["above", "below"];

export interface Standing<T> {
  readonly item: T;
  readonly label: LabelSide | null;
}

export interface StandingCrowd<T> {
  readonly standing: readonly Standing<T>[];
  readonly isFree: (box: Box) => boolean;
}

interface Named {
  readonly id: string;
  readonly x: number;
  readonly y: number;
}

const ringBox = (spot: Named, cell: number, size: number): Box => ({
  x: spot.x * cell,
  y: spot.y * cell,
  width: size,
  height: size,
});

function labelBox(spot: Named, cell: number, name: string, height: number, side: LabelSide): Box {
  const far = RING_PX / 2 + height / 2 + LABEL_GAP;
  return {
    x: spot.x * cell,
    y: spot.y * cell + (side === "below" ? far : -far),
    width: Math.min(LABEL_MAX, name.length * LETTER_PX + LABEL_PAD),
    height,
  };
}

export function standOut<T extends Named>(
  items: readonly T[],
  cell: number,
  home: { readonly x: number; readonly y: number },
  aimed: ReadonlySet<string>,
  nameOf: (item: T) => string,
): StandingCrowd<T> {
  const rings = new BoxSet();
  const labels = new BoxSet();
  rings.add(ringBox({ id: "", ...home }, cell, HOME_PX));
  const isFree = (box: Box): boolean => !rings.hits(box) && !labels.hits(box);
  const freeSide = (item: T, high: number, sides = BELOW_FIRST): LabelSide | null => {
    return sides.find((one) => isFree(labelBox(item, cell, nameOf(item), high, one))) ?? null;
  };
  const write = (item: T, high: number, side: LabelSide): void => {
    labels.add(labelBox(item, cell, nameOf(item), high, side));
  };
  const first = items.filter((item) => aimed.has(item.id));
  for (const item of first) rings.add(ringBox(item, cell, RING_PX));
  const led = first.map((item): Standing<T> => {
    const away = item.y < home.y ? ABOVE_FIRST : BELOW_FIRST;
    const label = freeSide(item, AIMED_HIGH, away) ?? away[0] ?? "below";
    write(item, AIMED_HIGH, label);
    return { item, label };
  });
  const rest = items.filter((item) => {
    if (aimed.has(item.id)) return false;
    if (!isFree(ringBox(item, cell, RING_PX + RING_GAP))) return false;
    rings.add(ringBox(item, cell, RING_PX));
    return true;
  });
  const standing = [
    ...led,
    ...rest.map((item): Standing<T> => {
      const label = freeSide(item, LABEL_HIGH);
      if (label !== null) write(item, LABEL_HIGH, label);
      return { item, label };
    }),
  ];
  return { standing, isFree };
}
