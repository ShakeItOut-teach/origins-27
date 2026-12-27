import { nameProblem, tidyName } from "@o27/core";
import { PLAYER_NAME } from "@o27/data";
import type { NameRequest } from "@o27/data";
import { NameReadSchema, enProfileName, frProfileName } from "@o27/data/profile-name";
import type { NameAnswer, NameRead, ProfileNameTextKey } from "@o27/data/profile-name";
import type { GameStore } from "./store";
import { subscriber } from "./subscriber";
import { fillText, formatTimer, translate } from "./text";
import type { Lang } from "./text";

export type AskName = (request: NameRequest) => Promise<Response>;
export type NameStore = Pick<GameStore, "renamed">;

export type NameView =
  | { readonly status: "waiting" }
  | { readonly status: "failed" }
  | { readonly status: "known"; readonly nextAt: number | null; readonly isWithdrawn?: true };

export type NameRefusal = Exclude<NameAnswer, "done" | "locked"> | "failed" | "tooMany";

export interface NameBook {
  readonly read: () => NameView;
  readonly subscribe: (listener: () => void) => () => void;
  readonly look: () => Promise<void>;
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
  let turn = 0;
  const show = (next: NameView): void => {
    view = next;
    for (const listener of listeners) listener();
  };
  const adopt = ({ name, nextAt, withdrawn }: NameRead): void => {
    store.renamed(name);
    show({ status: "known", nextAt, ...(withdrawn === true ? { isWithdrawn: true } : {}) });
  };
  return {
    read: () => view,
    subscribe: subscriber(listeners),
    async look() {
      const mine = ++turn;
      if (view.status === "failed") show({ status: "waiting" });
      const read = await asked(ask, {});
      if (mine !== turn) return;
      if (read !== null && read !== "tooMany") adopt(read);
      else if (view.status !== "known") show({ status: "failed" });
    },
    async choose(typed) {
      turn += 1;
      const name = tidyName(typed);
      const reply = await asked(ask, { choisir: name });
      if (reply === "tooMany") return reply;
      const read = reply ?? (await asked(ask, {}));
      if (read === null || read === "tooMany") return "failed";
      adopt(read);
      if (read.name === name) return null;
      return reply === null ? "failed" : refusalOf(reply);
    },
  };
}

const shared = new WeakMap<AskName, NameBook>();

export function sharedNameBook(ask: AskName, store: NameStore): NameBook {
  const book = shared.get(ask) ?? createNameBook(ask, store);
  shared.set(ask, book);
  return book;
}

const WEEK_MS = PLAYER_NAME.changeDays * 86_400_000;
const TYPED = ["characters", "short", "long", "letters"] as const;
const UNFINISHED: readonly NameRefusal[] = ["short", "letters"];

export function typedProblem(typed: string): (typeof TYPED)[number] | null {
  if (tidyName(typed) === "") return null;
  const problem = nameProblem(typed);
  return TYPED.find((one) => one === problem) ?? null;
}

export const isUnfinished = (refusal: NameRefusal): boolean => UNFINISHED.includes(refusal);

export const nameLength = (typed: string): number => Array.from(tidyName(typed)).length;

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
