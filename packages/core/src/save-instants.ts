import { isCount, isRecord } from "./save-guards";

function wholeInstant(value: unknown): unknown {
  return typeof value === "number" && isCount(value * 2) ? Math.floor(value) : value;
}

export function withWholeInstants(sortie: unknown): unknown {
  if (!isRecord(sortie)) return sortie;
  const { arrivesAt, resolveAt } = sortie;
  return { ...sortie, arrivesAt: wholeInstant(arrivesAt), resolveAt: wholeInstant(resolveAt) };
}
