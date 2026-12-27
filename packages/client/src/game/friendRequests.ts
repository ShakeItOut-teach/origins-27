import type { Visits } from "./returnNews";

export interface FriendPageHeard {
  readonly chests?: number;
  readonly requests: readonly { readonly slot: number }[] | null;
}

export interface RequestsHeard {
  seen: ReadonlySet<number>;
  reads: number;
}

export const noRequestHeard = (): RequestsHeard => ({ seen: new Set(), reads: 0 });

export interface RequestReaders {
  readonly getFriendRequests: () => number;
  readonly getSeenRequests: () => ReadonlySet<number>;
  readonly friendRequestSeen: (slot: number) => void;
}

export function requestsRead(
  heard: RequestsHeard,
  visits: Visits,
  requests: FriendPageHeard["requests"],
): Visits {
  if (requests === null) return visits;
  const waiting = requests.map(({ slot }) => slot).filter((slot) => heard.seen.has(slot));
  heard.seen = new Set(waiting);
  heard.reads += 1;
  return { ...visits, friendRequests: requests.length };
}

export function requestReaders(
  heard: { readonly requests: RequestsHeard; readonly visits: Visits },
  write: (visits: Visits) => void,
): RequestReaders {
  return {
    getFriendRequests: () => Math.max(0, heard.visits.friendRequests - heard.requests.seen.size),
    getSeenRequests: () => heard.requests.seen,
    friendRequestSeen(slot) {
      if (heard.requests.seen.has(slot)) return;
      heard.requests.seen = new Set([...heard.requests.seen, slot]);
      write(heard.visits);
    },
  };
}
