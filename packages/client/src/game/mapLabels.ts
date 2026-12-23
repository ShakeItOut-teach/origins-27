import { BoxSet } from "./mapBoxes";
import type { Box } from "./mapBoxes";

export const RING_PX = 52;
export const HOME_PX = 64;
const RING_GAP = 6;
const POINT_PX = 10;
export const LABEL_HIGH = 20;
export const AIMED_HIGH = 36;
const LABEL_GAP = 4;
const LETTER_PX = 7.2;
const LABEL_PAD = 14;
const TIME_LETTERS = 13;
export const LABEL_MAX = 150;

export const timedName = (name: string): string => name.padEnd(TIME_LETTERS);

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

export interface CrowdLook<T> {
  readonly cell: number;
  readonly home: { readonly x: number; readonly y: number };
  readonly aimed: ReadonlySet<string>;
  readonly nameOf: (item: T) => string;
  readonly kept?: readonly Box[];
  readonly quiet?: readonly Box[];
  readonly high?: number;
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

export function labelBox(
  spot: Named,
  cell: number,
  name: string,
  height: number,
  side: LabelSide,
): Box {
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
  look: CrowdLook<T>,
): StandingCrowd<T> {
  const { cell, home, aimed, kept = [], quiet = [], high: restHigh = LABEL_HIGH } = look;
  const nameOf = (item: T): string =>
    aimed.has(item.id) ? timedName(look.nameOf(item)) : look.nameOf(item);
  const rings = new BoxSet();
  const labels = new BoxSet();
  rings.add(ringBox({ id: "", ...home }, cell, HOME_PX));
  for (const box of kept) rings.add(box);
  const buttons = new BoxSet();
  for (const box of quiet) buttons.add(box);
  const isFree = (box: Box): boolean => !rings.hits(box) && !labels.hits(box);
  const freeSide = (item: T, high: number): LabelSide | null =>
    awayFrom(item).find((one) => {
      const box = labelBox(item, cell, nameOf(item), high, one);
      return isFree(box) && !buttons.hits(box);
    }) ?? null;
  const awayFrom = (item: T): readonly LabelSide[] => (item.y < home.y ? ABOVE_FIRST : BELOW_FIRST);
  const write = (item: T, high: number, side: LabelSide): void => {
    labels.add(labelBox(item, cell, nameOf(item), high, side));
  };
  const first = items.filter((item) => aimed.has(item.id));
  for (const item of first) rings.add(ringBox(item, cell, RING_PX));
  const led = first.map((item): Standing<T> => {
    const label = freeSide(item, AIMED_HIGH) ?? awayFrom(item)[0] ?? "below";
    write(item, AIMED_HIGH, label);
    return { item, label };
  });
  const rest = items.filter((item) => {
    if (aimed.has(item.id)) return false;
    if (!isFree(ringBox(item, cell, RING_PX + RING_GAP))) return false;
    rings.add(ringBox(item, cell, RING_PX));
    return true;
  });
  const tall = new Set([...first, ...rest]);
  for (const item of items) if (!tall.has(item)) buttons.add(ringBox(item, cell, POINT_PX));
  const standing = [
    ...led,
    ...rest.map((item): Standing<T> => {
      const label = freeSide(item, restHigh);
      if (label !== null) write(item, restHigh, label);
      return { item, label };
    }),
  ];
  return { standing, isFree };
}
