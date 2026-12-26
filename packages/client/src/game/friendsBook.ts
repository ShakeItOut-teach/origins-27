import type { FriendsRequest } from "@o27/data";
import { FriendsPageReadSchema } from "@o27/data/friends-page";
import type { FriendsPageRead } from "@o27/data/friends-page";
import type { GameStore } from "./store";
import { subscriber } from "./subscriber";

export type AskFriends = (request: FriendsRequest) => Promise<Response>;

export type FriendsView =
  | { readonly status: "waiting" }
  | { readonly status: "failed" }
  | { readonly status: "ready"; readonly page: FriendsPageRead };

export interface FriendsBook {
  readonly read: () => FriendsView;
  readonly subscribe: (listener: () => void) => () => void;
  readonly open: () => Promise<void>;
  readonly newsShown: () => void;
  readonly taken: () => void;
  readonly end: (id: number) => Promise<boolean>;
}

export async function endFriendship(ask: AskFriends, id: number): Promise<boolean> {
  try {
    return (await ask({ finir: id })).ok;
  } catch {
    return false;
  }
}

async function fetchPage(ask: AskFriends): Promise<FriendsPageRead | null> {
  try {
    const response = await ask({});
    if (!response.ok) return null;
    const read = FriendsPageReadSchema.safeParse(await response.json());
    return read.success ? read.data : null;
  } catch {
    return null;
  }
}

export function createFriendsBook(
  ask: AskFriends,
  pageAsked: GameStore["friendPageAsked"] = () => () => undefined,
): FriendsBook {
  let view: FriendsView = { status: "waiting" };
  let asked = 0;
  let told = 0;
  const listeners = new Set<() => void>();
  const show = (next: FriendsView): void => {
    view = next;
    for (const listener of listeners) listener();
  };
  const ready = (page: FriendsPageRead): void => {
    const news = page.news.map((one) => (one.id <= told ? { ...one, seen: true } : one));
    show({ status: "ready", page: { ...page, news } });
  };
  const tellSeen = (last: number): void => {
    const before = told;
    told = last;
    const lost = (): void => {
      if (told === last) told = before;
    };
    void ask({ vues: last }).then(({ ok }) => {
      if (!ok) lost();
    }, lost);
  };
  const open = async (): Promise<void> => {
    const mine = ++asked;
    const heard = pageAsked();
    if (view.status === "failed") show({ status: "waiting" });
    const page = await fetchPage(ask);
    if (mine !== asked) return;
    if (page !== null) {
      ready(page);
      heard(page.chests);
    } else if (view.status !== "ready") show({ status: "failed" });
  };
  return {
    read: () => view,
    subscribe: subscriber(listeners),
    open,
    newsShown() {
      if (view.status !== "ready") return;
      const fresh = view.page.news.filter(({ id, seen }) => !seen && id > told);
      if (fresh.length === 0) return;
      tellSeen(Math.max(...fresh.map(({ id }) => id)));
      ready(view.page);
    },
    taken() {
      if (view.status === "ready") ready({ ...view.page, chests: 0 });
      void open();
    },
    async end(id) {
      const ended = await endFriendship(ask, id);
      if (ended && view.status === "ready") {
        const friends = view.page.friends.filter((friend) => friend.id !== id);
        ready({ ...view.page, friends });
      }
      void open();
      return ended;
    },
  };
}
