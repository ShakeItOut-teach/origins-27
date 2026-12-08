/**
 * Le bandeau d'une attaque rentrée : ce qu'il montre, tiré de l'événement du moteur.
 */
import { MICRO } from "@o27/core";
import type { GameEvent } from "@o27/core";
import type { ResourceId } from "@o27/data";
import { noteGesture } from "./gestures";
import { isOrderOpen } from "./unlock";

type RaidReturned = Extract<GameEvent, { type: "raidReturned" }>;

/** Le résultat de la dernière attaque rentrée, tel que le bandeau le montre. */
export interface RaidResult {
  readonly at: number;
  readonly won: boolean;
  /** Les ressources rapportées, une ligne par ressource, seulement celles d'au moins une unité. */
  readonly gained: readonly { readonly id: ResourceId; readonly amount: number }[];
  readonly losses: number;
  /** Accélérateurs gagnés contre un nouvel ennemi (ADR 0080) ; 0 avant leur palier. */
  readonly boosts: number;
}

const LOOT: readonly ResourceId[] = ["sugar", "bricks", "proteins"];

/** Ce que le bandeau retient d'une attaque rentrée, au palier du joueur. */
export function raidResult(event: RaidReturned, tier: number): RaidResult {
  return {
    at: event.at,
    won: event.won,
    gained: event.won
      ? LOOT.filter((id) => event.gained[id] >= MICRO).map((id) => ({
          id,
          amount: event.gained[id],
        }))
      : [],
    losses: event.losses,
    boosts: isOrderOpen("useBoost", tier) ? event.boosts : 0,
  };
}

/** Compte les accélérateurs que le bandeau annonce (mesure C-17, sans donnée personnelle). */
export function countNewFoe(note: RaidResult): RaidResult {
  noteGesture("newFoeBoost", note.boosts);
  return note;
}
