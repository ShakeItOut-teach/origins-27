import { BOOST_MS } from "./boost";

/** Un objet simple (ni `null`, ni tableau). */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Un entier sûr, positif ou nul. */
export function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function readCounts<K extends string>(
  keys: readonly K[],
  value: unknown,
  added: readonly K[] = [],
  what?: string,
): Record<K, number> {
  if (!isRecord(value)) {
    throw new TypeError(`sauvegarde invalide${what === undefined ? "" : ` : ${what}`}`);
  }
  return Object.fromEntries(
    keys.map((key) => {
      const entry = value[key] === undefined && added.includes(key) ? 0 : value[key];
      if (!isCount(entry)) throw new TypeError(`sauvegarde invalide : ${what ?? key}`);
      return [key, entry];
    }),
  ) as Record<K, number>;
}

export function readBoosts(raw: Readonly<Record<string, unknown>>, version: number): number {
  if (version < 45) return isCount(raw.boosts) ? raw.boosts * BOOST_MS : 0;
  if (!isCount(raw.boostMs)) throw new TypeError("sauvegarde invalide : accélérateurs");
  return raw.boostMs;
}
