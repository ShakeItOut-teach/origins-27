import { forgetArrival } from "./arrival";
import { SESSION_KEY, loadSession } from "./session";
import { SAVE_KEY } from "./store";

export function dropOrphanGame(storage: Pick<Storage, "getItem" | "setItem" | "removeItem">): void {
  if (loadSession(storage, SESSION_KEY) !== null) return;
  storage.removeItem(SAVE_KEY);
  forgetArrival(storage);
}
