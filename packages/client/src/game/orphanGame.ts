import { forgetArrival } from "./arrival";
import { SESSION_KEY, loadSession } from "./session";
import { SAVE_KEY } from "./store";
import { TUTORIALS_KEY } from "./tutorial";

export function dropOrphanGame(storage: Pick<Storage, "getItem" | "setItem" | "removeItem">): void {
  if (loadSession(storage, SESSION_KEY) !== null) return;
  storage.removeItem(SAVE_KEY);
  storage.removeItem(TUTORIALS_KEY);
  forgetArrival(storage);
}
