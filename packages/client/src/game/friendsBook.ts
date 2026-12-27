import type { FriendsRequest } from "@o27/data";
import {
  FriendAnsweredReadSchema,
  FriendAskedReadSchema,
  FriendsPageReadSchema,
} from "@o27/data/friends-page";
import type { FriendAnswered, FriendAsked, FriendsPageRead } from "@o27/data/friends-page";
import type { GameStore } from "./store";
import { subscriber } from "./subscriber";

export type AskFriends = (request: FriendsRequest) => Promise<Response>;

export type FriendsView =
  | { readonly status: "waiting" }
  | { readonly status: "failed" }
  | { readonly status: "ready"; readonly page: FriendsPageRead };

export const PAGE_FRESH_MS = 30_000;

type BookStore = Pick<
  GameStore,
  "friendPageAsked" | "getFriendRequests" | "getSeenRequests" | "getFriendChests"
>;

export interface BookDesk {
  readonly ask: AskFriends;
  readonly clock: () => number;
  readonly store: BookStore;
}

const NO_STORE: BookStore = {
  friendPageAsked: () => () => undefined,
  getFriendRequests: () => 0,
  getSeenRequests: () => new Set(),
  getFriendChests: () => 0,
};

function announcesMore(store: BookStore, { requests, chests }: FriendsPageRead): boolean {
  const waiting = store.getFriendRequests() + store.getSeenRequests().size;
  return waiting > (requests?.length ?? waiting) || store.getFriendChests() > chests;
}

export interface FriendsBook {
  readonly read: () => FriendsView;
  readonly subscribe: (listener: () => void) => () => void;
  readonly visit: () => void;
  readonly open: () => Promise<void>;
  readonly newsShown: () => void;
  readonly taken: () => void;
  readonly end: (id: number) => Promise<boolean>;
  readonly ask: (slot: number) => Promise<FriendAsked | "failed">;
  readonly answer: (slot: number, accept: boolean) => Promise<FriendAnswered | "failed">;
}

async function endFriendship(ask: AskFriends, id: number): Promise<boolean> {
  try {
    return (await ask({ finir: id })).ok;
  } catch {
    return false;
  }
}

async function answerTo<T>(
  asked: Promise<Response>,
  read: (body: unknown) => { readonly success: boolean; readonly data?: T | undefined },
): Promise<T | null> {
  try {
    const response = await asked;
    return response.ok ? (read(await response.json()).data ?? null) : null;
  } catch {
    return null;
  }
}

const fetchPage = (ask: AskFriends): Promise<FriendsPageRead | null> =>
  answerTo(ask({}), (body) => FriendsPageReadSchema.safeParse(body));

const without = (requests: FriendsPageRead["requests"], slot: number) =>
  requests?.filter((one) => one.slot !== slot) ?? null;

const shared = new WeakMap<AskFriends, FriendsBook>();

export function sharedFriendsBook({ ask, clock, store }: BookDesk): FriendsBook {
  const book = shared.get(ask) ?? createFriendsBook(ask, clock, store);
  shared.set(ask, book);
  return book;
}

interface OpenBook {
  readonly ask: AskFriends;
  readonly pageAsked: GameStore["friendPageAsked"];
  readonly read: () => FriendsView;
  readonly change: (next: (page: FriendsPageRead) => Partial<FriendsPageRead>) => void;
  readonly open: () => Promise<void>;
}

function requestMoves(desk: OpenBook): Pick<FriendsBook, "ask" | "answer"> {
  const { ask, pageAsked, read, change, open } = desk;
  const settled = (slot: number): void => {
    change(({ requests }) => ({ requests: without(requests, slot) }));
    const view = read();
    if (view.status === "ready") pageAsked()({ requests: view.page.requests });
  };
  return {
    async ask(slot) {
      const reply = await answerTo(ask({ demander: slot }), (body) =>
        FriendAskedReadSchema.safeParse(body),
      );
      const asked = reply?.asked ?? "failed";
      if (asked === "sent")
        change(({ sent }) => ({ sent: sent === null ? null : [...new Set([...sent, slot])] }));
      if (asked === "friend") settled(slot);
      void open();
      return asked;
    },
    async answer(slot, accept) {
      const reply = await answerTo(ask({ repondre: slot, accepte: accept }), (body) =>
        FriendAnsweredReadSchema.safeParse(body),
      );
      const answered = reply?.answered ?? "failed";
      if (answered === "friend" || answered === "refused" || answered === "none") settled(slot);
      void open();
      return answered;
    },
  };
}

export function createFriendsBook(
  ask: AskFriends,
  clock: () => number,
  store: BookStore = NO_STORE,
): FriendsBook {
  const pageAsked = store.friendPageAsked;
  let view: FriendsView = { status: "waiting" };
  let asked = 0;
  let answered = 0;
  let readAt = Number.NEGATIVE_INFINITY;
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
    answered = mine;
    if (page !== null) {
      readAt = clock();
      ready(page);
      heard(page);
    } else if (view.status !== "ready") show({ status: "failed" });
  };
  const change = (next: (page: FriendsPageRead) => Partial<FriendsPageRead>): void => {
    if (view.status === "ready") ready({ ...view.page, ...next(view.page) });
  };
  return {
    read: () => view,
    subscribe: subscriber(listeners),
    visit() {
      const age = clock() - readAt;
      const page = view.status === "ready" ? view.page : null;
      const isBehind = page !== null && announcesMore(store, page);
      const isOld = age < 0 || age >= PAGE_FRESH_MS || isBehind;
      if (page !== null && isOld) show({ status: "waiting" });
      const isWhole = page !== null && page.requests !== null && page.sent !== null;
      if (answered === asked && (isOld || !isWhole)) void open();
    },
    open,
    newsShown() {
      if (view.status !== "ready") return;
      const fresh = view.page.news.filter(({ id, seen }) => !seen && id > told);
      if (fresh.length === 0) return;
      tellSeen(Math.max(...fresh.map(({ id }) => id)));
      ready(view.page);
    },
    taken() {
      change(() => ({ chests: 0 }));
      void open();
    },
    async end(id) {
      const ended = await endFriendship(ask, id);
      if (ended)
        change(({ friends }) => ({ friends: friends.filter((friend) => friend.id !== id) }));
      void open();
      return ended;
    },
    ...requestMoves({ ask, pageAsked, read: () => view, change, open }),
  };
}
