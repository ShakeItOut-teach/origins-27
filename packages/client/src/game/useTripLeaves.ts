import { BALANCE } from "@o27/data";
import { useRef } from "react";
import type { CutTrip } from "./cutTrips";
import { filamentReach } from "./mapLayout";

interface LeaveNote {
  readonly seenAt: number;
  readonly leavesAt: number;
}

export type LeaveNotes = ReadonlyMap<string, LeaveNote>;

interface Settled {
  readonly trips: readonly CutTrip[];
  readonly notes: LeaveNotes;
}

const WATCHED_MS = 1000;

const keyOf = ({ target, times }: CutTrip): string => `${target} ${String(times.startedAt)}`;

function leaveOf({ times, party, left }: CutTrip, now: number, note?: LeaveNote): number {
  if (times.cancelled || party === null) return times.leavesAt;
  if (left === null) return Infinity;
  if (note === undefined) return Math.min(times.leavesAt, now);
  if (note.leavesAt !== Infinity) return note.leavesAt;
  return now - note.seenAt < WATCHED_MS ? now : Math.min(times.leavesAt, now);
}

export function settledTrips(trips: readonly CutTrip[], now: number, notes: LeaveNotes): Settled {
  const kept = new Map<string, LeaveNote>();
  const settled = trips.map((trip): CutTrip => {
    const key = keyOf(trip);
    const leavesAt = leaveOf(trip, now, notes.get(key));
    kept.set(key, { seenAt: now, leavesAt });
    if (leavesAt === trip.times.leavesAt) return trip;
    const times = { ...trip.times, leavesAt };
    return { ...trip, times, reach: filamentReach(times, BALANCE.expedition.cancelSpeedup, now) };
  });
  return { trips: settled, notes: kept };
}

export function useTripLeaves(trips: readonly CutTrip[], now: number): readonly CutTrip[] {
  const kept = useRef<LeaveNotes>(new Map());
  const settled = settledTrips(trips, now, kept.current);
  kept.current = settled.notes;
  return settled.trips;
}
