import { TRAIN_COUNT_MAX } from "@o27/data";

const GROUP_SEPARATOR = /(?<=\d)[\s.,'’](?=\d{3}(?!\d))/g;

export function cleanCount(raw: string): string {
  const digits = /\d+/.exec(raw.replace(GROUP_SEPARATOR, ""))?.[0];
  return digits === undefined ? "" : String(Math.min(TRAIN_COUNT_MAX, Number(digits)));
}

export function countOf(text: string): number {
  return Number(text);
}

export function addOne(text: string): string {
  return cleanCount(String(countOf(text) + 1));
}
