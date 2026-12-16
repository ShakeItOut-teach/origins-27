/**
 * Pour les tests du tournoi des APEX. Une entrée : cent cellules de rang 1, une membrane, aucune
 * unité ni bonus. Chaque test n'écrit que ce qui le distingue.
 */
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import { partyOf } from "./hunt";
import { ZONE_COUNT } from "./ocean";
import { createPlayer } from "./player";
import { NO_PATHS } from "./paths";
import type { TournamentEntry } from "./tournament";
import type { WorldTournamentInput } from "./tournament-world";
import type { PlayerState } from "./types";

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

const LEVEL = BALANCE.apex.allBuildingsLevel;

/** Un APEX : tout au niveau 20, la dernière zone, sorti des eaux à la troisième place. */
export function apexPlayer(more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, 0, 1000);
  const all = Object.fromEntries(ORGANELLE_IDS.map((id) => [id, LEVEL]));
  return {
    ...base,
    tier: BALANCE.apex.tier,
    zone: ZONE_COUNT - 1,
    organelles: { ...base.organelles, ...all },
    apex: { endsAt: 5_000, place: 3 },
    troops: partyOf({ hunter: 200, guardian: 30 }),
    ...more,
  };
}

/**
 * Le tournoi d'un monde plein d'humains : les organismes simulés n'y jouent pas, seules les
 * entrées données combattent.
 */
export function crowded(entries: readonly TournamentEntry[]): WorldTournamentInput {
  return {
    entries,
    worldSeed: 7,
    seasonStart: 0,
    humanSlots: Array.from({ length: BALANCE.world.organisms }, (_, slot) => slot),
  };
}
