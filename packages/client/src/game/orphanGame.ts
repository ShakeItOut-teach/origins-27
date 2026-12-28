import { forgetArrival } from "./arrival";
import { hasLeft } from "./passageDoor";
import { SESSION_KEY, loadSession } from "./session";
import { SAVE_KEY } from "./store";
import { TUTORIALS_KEY } from "./tutorial";

type Shelf = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function dropOrphanGame(storage: Shelf): void {
  if (loadSession(storage, SESSION_KEY) !== null) return;
  storage.removeItem(SAVE_KEY);
  if (!hasLeft(storage)) storage.removeItem(TUTORIALS_KEY);
  forgetArrival(storage);
}

export function forgetGame(storage: Shelf): void {
  storage.removeItem(SAVE_KEY);
  forgetArrival(storage);
  dropOrphanGame(storage);
}
