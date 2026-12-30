import { isCount, isRecord } from "./save-guards";

const FIRST_VERSION_IN_HALVES = 54;
const HALVES_PER_POINT = 2;

type Convert = (value: unknown) => unknown;

function inHalves(value: unknown): unknown {
  if (!isRecord(value) || !isCount(value.energy)) return value;
  return { ...value, energy: value.energy * HALVES_PER_POINT };
}

function eachInHalves(value: unknown): unknown {
  return Array.isArray(value) ? value.map(inHalves) : value;
}

const HOLDERS = new Map<string, Convert>([
  ["expedition", inHalves],
  ["hunt", inHalves],
  ["raid", inHalves],
  ["sorties", eachInHalves],
  ["chests", eachInHalves],
]);

export function withHalfPoints(raw: unknown): unknown {
  if (!isRecord(raw) || typeof raw.version !== "number") return raw;
  if (raw.version >= FIRST_VERSION_IN_HALVES) return raw;
  const held = Object.entries(raw).map(([key, value]) => {
    const convert = HOLDERS.get(key);
    return [key, convert === undefined ? value : convert(value)];
  });
  return inHalves(Object.fromEntries(held));
}
