import type { GameEvent } from "@o27/core";

export interface HuntNote {
  readonly won: boolean;
  readonly gained: number;
  readonly losses: number;
}

export function withHunt(notes: readonly HuntNote[], event: GameEvent): readonly HuntNote[] {
  if (event.type !== "huntReturned" || event.cancelled) return notes;
  return [...notes, { won: event.won, gained: event.gained, losses: event.losses }];
}
