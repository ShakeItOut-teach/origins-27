import type { PlayerState } from "@o27/core";
import { nameShape, tidyName } from "@o27/core/player-name";
import type { NameShape } from "@o27/core/player-name";
import { PLAYER_NAME } from "@o27/data";
import type { NameRequest } from "@o27/data";
import { NameReadSchema, enProfileName, frProfileName } from "@o27/data/profile-name";
import type { NameAnswer, NameRead, ProfileNameTextKey } from "@o27/data/profile-name";
import type { GameStore } from "./store";
import { subscriber } from "./subscriber";
import { fillText, formatTimer, translate } from "./text";
import type { Lang } from "./text";

const WEEK_MS = PLAYER_NAME.changeDays * 86_400_000;
const FRESH_MS = 30_000;

export type AskName = (request: NameRequest) => Promise<Response>;
export type NameStore = Pick<GameStore, "renamed">;

export type NameView =
  | { readonly status: "none" }
  | { readonly status: "waiting" }
  | { readonly status: "failed" }
  | { readonly status: "known"; readonly nextAt: number | null; readonly isWithdrawn?: true };

export type NameRefusal = Exclude<NameAnswer, "done" | "locked"> | "failed" | "tooMany";

export interface NameSent {
  readonly name: string;
  readonly refusal: NameRefusal | null;
}

export interface NameBook {
  readonly read: () => NameView;
  readonly sent: () => NameSent | null;
  readonly forget: () => void;
  readonly subscribe: (listener: () => void) => () => void;
  readonly look: () => Promise<void>;
  readonly visit: (game: Pick<PlayerState, "now" | "seed">) => Promise<void>;
  readonly choose: (typed: string) => Promise<NameRefusal | null>;
}

async function asked(ask: AskName, request: NameRequest): Promise<NameRead | "tooMany" | null> {
  try {
    const response = await ask(request);
    if (response.status === 429) return "tooMany";
    if (!response.ok) return null;
    const read = NameReadSchema.safeParse(await response.json());
    return read.success ? read.data : null;
  } catch {
    return null;
  }
}

function refusalOf({ chosen }: NameRead): NameRefusal | null {
  if (chosen === "done") return null;
  return chosen === undefined || chosen === "locked" ? "failed" : chosen;
}

export function createNameBook(ask: AskName, store: NameStore): NameBook {
  const listeners = new Set<() => void>();
  let view: NameView = { status: "waiting" };
  let sent: NameSent | null = null;
  let visited = { now: 0, seed: 0 };
  let turn = 0;
  const tell = (): void => {
    for (const listener of listeners) listener();
  };
  const show = (next: NameView): void => {
    view = next;
    tell();
  };
  const post = (next: NameSent | null): void => {
    sent = next;
    tell();
  };
  const adopt = ({ name, nextAt, withdrawn }: NameRead): void => {
    const chosenAt = nextAt === null ? null : nextAt - WEEK_MS;
    store.renamed(name, withdrawn === true ? Infinity : chosenAt);
    show({ status: "known", nextAt, ...(withdrawn === true ? { isWithdrawn: true } : {}) });
  };
  const look = async (): Promise<void> => {
    const mine = ++turn;
    if (view.status === "failed") show({ status: "waiting" });
    const read = await asked(ask, {});
    if (mine !== turn) return;
    if (read !== null && read !== "tooMany") adopt(read);
    else if (view.status !== "known") show({ status: "failed" });
  };
  const send = async (name: string): Promise<NameRefusal | null> => {
    turn += 1;
    const reply = await asked(ask, { choisir: name });
    if (reply === "tooMany") return reply;
    const read = reply ?? (await asked(ask, {}));
    if (read === null || read === "tooMany") return "failed";
    turn += 1;
    adopt(read);
    if (read.name === name) return null;
    return reply === null ? "failed" : refusalOf(reply);
  };
  return {
    read: () => view,
    sent: () => sent,
    forget() {
      if (sent !== null && sent.refusal !== null) post(null);
    },
    subscribe: subscriber(listeners),
    look,
    async visit({ now, seed }) {
      const age = now - visited.now;
      const isFresh = seed === visited.seed && age >= 0 && age < FRESH_MS;
      if (view.status === "known" && isFresh) return;
      visited = { now, seed };
      await look();
    },
    async choose(typed) {
      const name = tidyName(typed);
      post({ name, refusal: null });
      const refusal = await send(name);
      post(refusal === null ? null : { name, refusal });
      return refusal;
    },
  };
}

const shared = new WeakMap<AskName, NameBook>();

export function sharedNameBook(ask: AskName, store: NameStore): NameBook {
  const book = shared.get(ask) ?? createNameBook(ask, store);
  shared.set(ask, book);
  return book;
}

const UNFINISHED: readonly NameRefusal[] = ["short", "letters"];
const NOT_THE_NAME: readonly NameRefusal[] = ["tooSoon", "sanctioned", "failed", "tooMany"];

export function typedProblem(typed: string): NameShape["problem"] {
  const { length, problem } = nameShape(typed);
  return length === 0 ? null : problem;
}

export const isUnfinished = (refusal: NameRefusal): boolean => UNFINISHED.includes(refusal);

export const blamesName = (refusal: NameRefusal): boolean => !NOT_THE_NAME.includes(refusal);

export const nameLength = (typed: string): number => nameShape(typed).length;

export function mayRename(view: NameView, now: number): boolean {
  return view.status === "known" && (view.nextAt === null || view.nextAt <= now);
}

export function nextChange(view: NameView, now: number): number | null {
  const nextAt = view.status === "known" ? view.nextAt : null;
  return nextAt === null || nextAt <= now ? null : Math.min(nextAt - now, WEEK_MS);
}

const TEXTS = { fr: frProfileName, en: enProfileName } as const;

export function nameText(lang: Lang, key: ProfileNameTextKey, left = 0): string {
  return fillText(TEXTS[lang][key], {
    min: PLAYER_NAME.minLength,
    max: PLAYER_NAME.maxLength,
    t: formatTimer(left, lang),
  });
}

export function refusalText(lang: Lang, refusal: NameRefusal, left: number): string {
  return refusal === "tooMany"
    ? translate(lang, "account.tooMany")
    : nameText(lang, `name.${refusal}`, left);
}
