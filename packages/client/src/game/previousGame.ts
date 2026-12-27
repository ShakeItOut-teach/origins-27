import type { KeptGames } from "./keptGames";
import {
  PREVIOUS_KEY,
  PREVIOUS_LOCK,
  REFRESH_PATH,
  isRecord,
  loadSession,
  readSession,
  withLock,
} from "./session";
import type { Post, Session, SessionLocks, SessionStorage } from "./session";

interface Transfer {
  readonly storage: SessionStorage;
  readonly post: Post;
  readonly call: (path: string, body: unknown) => Promise<Response>;
  readonly keep: KeptGames["keep"];
  readonly locks?: SessionLocks | undefined;
}

async function isLeftBehind(reply: Response): Promise<boolean> {
  if (reply.status === 400) return true;
  if (!reply.ok) throw new Error("transfert indisponible");
  const said: unknown = await reply.json();
  return !isRecord(said) || (said.moved !== true && said.kept !== false);
}

async function bring({ storage, post, call, keep }: Transfer): Promise<void> {
  const previous = loadSession(storage, PREVIOUS_KEY);
  if (previous === null) return;
  const replace = (known: Session, next: string): void => {
    const waiting = loadSession(storage, PREVIOUS_KEY);
    if (waiting?.refresh === known.refresh) storage.setItem(PREVIOUS_KEY, next);
  };
  const renewed = await post(REFRESH_PATH, { refresh_token: previous.refresh }, null);
  if (renewed.status === 400 || renewed.status === 401) {
    replace(previous, "");
    return;
  }
  const fresh = renewed.ok ? readSession(await renewed.json()) : null;
  if (fresh === null) throw new Error("ancienne session indisponible");
  replace(previous, JSON.stringify(fresh));
  const leftBehind = await isLeftBehind(await call("reprendre", { ancien: fresh.access }));
  if (leftBehind && !keep(fresh)) return;
  replace(fresh, "");
}

export async function bringPreviousGame(transfer: Transfer): Promise<void> {
  if (loadSession(transfer.storage, PREVIOUS_KEY) === null) return;
  await withLock(transfer.locks, () => bring(transfer), PREVIOUS_LOCK);
}
