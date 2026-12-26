import { FRIEND_ARRIVALS, FriendCodeSchema } from "@o27/data";
import type { FriendArrival } from "@o27/data";
import { HOME_ORIGIN } from "./newAddress";
import { writeText } from "./shelf";
import type { Shelf } from "./shelf";

export const FRIEND_KEY = "o27.ami.v1";
const FRIEND_PARAM = "ami";

export const friendUrl = (code: string): string => `${HOME_ORIGIN}/?${FRIEND_PARAM}=${code}`;

export function friendCodeOf(value: unknown): string | null {
  const read = FriendCodeSchema.safeParse(
    typeof value === "string" ? value.trim().toUpperCase() : value,
  );
  return read.success ? read.data : null;
}

export interface FriendAddress {
  readonly given: boolean;
  readonly code: string | null;
  readonly search: string;
}

export function friendAddress(search: string): FriendAddress {
  const query = new URLSearchParams(search);
  const given = query.has(FRIEND_PARAM);
  if (!given) return { given, code: null, search };
  const code = friendCodeOf(query.get(FRIEND_PARAM));
  query.delete(FRIEND_PARAM);
  const left = query.toString();
  return { given, code, search: left === "" ? "" : `?${left}` };
}

export function keptFriend(shelf: Pick<Shelf, "getItem">): string | null {
  try {
    return friendCodeOf(shelf.getItem(FRIEND_KEY));
  } catch {
    return null;
  }
}

export function keepFriend(shelf: Shelf, code: string): boolean {
  return writeText(shelf, FRIEND_KEY, code);
}

export function forgetFriend(shelf: Shelf): void {
  if (keptFriend(shelf) !== null) writeText(shelf, FRIEND_KEY, "");
}

export interface Invited {
  readonly code: string;
  readonly arrival: FriendArrival;
}

export function invitedIn(
  payload: Readonly<Record<string, unknown>>,
  code: string | null,
): Invited | null {
  const arrival = FRIEND_ARRIVALS.find((one) => one === payload.friend);
  return code === null || arrival === undefined ? null : { code, arrival };
}
