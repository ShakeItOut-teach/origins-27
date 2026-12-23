const GROUP_SEPARATOR = /(\d)[\s.,'’](?=\d{3}(?!\d))/g;

export interface CountRange {
  readonly min: number;
  readonly max: number;
}

export interface ReadCount {
  readonly text: string;
  readonly value: number;
}

export function withinRange(value: number, { min, max }: CountRange): number {
  return Math.max(min, Math.min(max, value));
}

export function readCount(raw: string, range: CountRange): ReadCount {
  const digits = /\d+/.exec(raw.replace(GROUP_SEPARATOR, "$1"))?.[0];
  if (digits === undefined || Number(digits) < range.min) return { text: "", value: range.min };
  const value = withinRange(Number(digits), range);
  return { text: String(value), value };
}

export function shareOf(value: number, max: number): number {
  return max > 0 ? withinRange(value, { min: 0, max }) / max : 0;
}
