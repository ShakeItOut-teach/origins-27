import { FRIENDS } from "@o27/data";
import type { FriendRead, FriendsPageRead } from "@o27/data/friends-page";

export type FriendPlace =
  | { readonly kind: "friend"; readonly friend: FriendRead }
  | { readonly kind: "waiting"; readonly friend: FriendRead }
  | { readonly kind: "take"; readonly count: number }
  | { readonly kind: "held" }
  | { readonly kind: "empty" }
  | { readonly kind: "bonus" };

export interface PlacesView {
  readonly done: number;
  readonly of: number;
  readonly places: readonly FriendPlace[];
}

export const PLACES_SHOWN = FRIENDS.bonusAt;

const byAge = (a: FriendRead, b: FriendRead): number => a.id - b.id;

function filledPlaces(page: FriendsPageRead, done: number, season: boolean): FriendPlace[] {
  const known = page.friends
    .filter(({ counted, thisSeason }) => counted === true && (!season || thisSeason !== false))
    .sort(byAge);
  const shown = done === 0 ? [] : known.slice(-done);
  return [
    ...Array.from({ length: done - shown.length }, () => ({ kind: "held" }) as const),
    ...shown.map((friend) => ({ kind: "friend", friend }) as const),
  ];
}

function firstOfTen(done: number, chests: number, of: number): number {
  const last = chests > 0 ? Math.max(done - 1, 0) : Math.min(done, of - 1);
  return Math.floor(last / PLACES_SHOWN) * PLACES_SHOWN;
}

export function friendPlaces(page: FriendsPageRead): PlacesView {
  const { counted, chests } = page;
  const toBonus = counted < FRIENDS.bonusAt || (counted === FRIENDS.bonusAt && chests > 0);
  const of = toBonus ? FRIENDS.bonusAt : FRIENDS.paidPerSeason;
  const done = Math.min(toBonus ? counted : page.paid, of);
  const start = firstOfTen(done, chests, of);
  const places = filledPlaces(page, done, !toBonus).slice(start, start + PLACES_SHOWN);
  if (chests > 0) places.splice(Math.max(places.length - 1, 0), 1, { kind: "take", count: chests });
  const room = PLACES_SHOWN - (counted < FRIENDS.bonusAt ? 1 : 0);
  const waiting = page.friends.filter((friend) => friend.counted === false).sort(byAge);
  for (const friend of waiting.slice(0, Math.max(room - places.length, 0)))
    places.push({ kind: "waiting", friend });
  while (places.length < room) places.push({ kind: "empty" });
  if (room < PLACES_SHOWN) places.push({ kind: "bonus" });
  return { done, of, places };
}
