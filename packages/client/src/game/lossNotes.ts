import { MICRO } from "@o27/core";
import type { GameEvent } from "@o27/core";
import type { ResourceId } from "@o27/data";

export interface Loss {
  readonly resource: ResourceId;
  readonly amount: number;
}

export const firstNote = <T>(notes: readonly T[]): T | null => notes[0] ?? null;

export function withLoss(notes: readonly Loss[], event: GameEvent): readonly Loss[] {
  if (event.type !== "expeditionReturned" || event.lost < MICRO) return notes;
  const { resource, lost } = event;
  if (!notes.some((note) => note.resource === resource)) {
    return [...notes, { resource, amount: lost }];
  }
  return notes.map((note) =>
    note.resource === resource ? { resource, amount: note.amount + lost } : note,
  );
}
