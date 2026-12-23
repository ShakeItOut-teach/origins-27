/**
 * Relire une réponse du serveur champ par champ : rien n'y est cru sur parole. Un champ absent
 * ou d'un autre type vaut zéro, un texte vide ou une liste vide.
 */
import type { MuseumPlate } from "@o27/core";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function num(value: unknown): number {
  const found = typeof value === "string" ? Number(value) : value;
  return typeof found === "number" && Number.isFinite(found) ? found : 0;
}

export function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function rows(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

export function readPlates(payload: unknown): MuseumPlate[] {
  if (!isRecord(payload)) return [];
  return rows(payload.plates)
    .filter((row) => typeof row.season === "number" && typeof row.name === "string")
    .map((row) => ({
      season: num(row.season),
      name: text(row.name),
      cousin: text(row.cousin),
      rank: num(row.rank),
      of: num(row.of),
      league: num(row.league),
      lineage: text(row.lineage),
      place: num(row.place),
      crisis: text(row.crisis),
    }));
}
