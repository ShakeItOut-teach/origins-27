/**
 * Une entrée du tournoi des APEX pour les tests : cent cellules de rang 1, une membrane, aucune
 * unité ni bonus. Chaque test n'écrit que ce qui le distingue.
 */
import { partyOf } from "./hunt";
import { NO_PATHS } from "./paths";
import type { TournamentEntry } from "./tournament";

export function entry(slot: number, more: Partial<TournamentEntry> = {}): TournamentEntry {
  return {
    slot,
    name: `Espèce ${String(slot)}`,
    lineage: "pterosaur",
    banner: null,
    human: true,
    landedAt: 1_000 + slot,
    troops: partyOf({ hunter: 100 }),
    paths: NO_PATHS,
    attackPercent: 0,
    defensePercent: 0,
    lossesPercent: 0,
    wall: 1,
    apex: { attack: 0, defense: 0 },
    hero: null,
    ...more,
  };
}
