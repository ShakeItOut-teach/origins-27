import { vi } from "vitest";
import { createBackKey } from "./backKey";
import type { BackTouch } from "./backKey";

export const HOME = "https://jeu.test/";

export function phone(
  entries: { state: unknown; href: string }[] = [],
  canQuit = true,
  create: typeof createBackKey = createBackKey,
) {
  const stack = [{ state: null as unknown, href: HOME }, ...entries];
  const heights: number[] = [];
  const heard = new Map<string, ((event: BackTouch) => void)[]>();
  const later: (() => void)[] = [];
  const page = { height: 0, now: 0 };
  let at = stack.length - 1;
  let isOut = false;
  const tell = (type: string, event = {}): void => {
    for (const listener of heard.get(type) ?? []) listener({ timeStamp: page.now, ...event });
  };
  const history = {
    scrollRestoration: "auto" as ScrollRestoration,
    get state() {
      return stack[at]?.state;
    },
    pushState: (state: unknown) => {
      heights[at] = page.height;
      stack.splice(at + 1, stack.length, { state, href: stack[at]?.href ?? HOME });
      at += 1;
    },
    replaceState: (state: unknown, _: string, url?: string | URL | null) => {
      stack[at] = { state, href: url ? String(url) : HOME };
    },
    go: (by = 0) =>
      later.push(() => {
        go(by);
      }),
  };
  const go = (by: number): void => {
    if (at + by < 0) isOut = true;
    else {
      heights[at] = page.height;
      at += by;
      if (history.scrollRestoration === "auto") page.height = heights[at] ?? 0;
      tell("popstate");
    }
  };
  const location = {
    get href() {
      return stack[at]?.href ?? HOME;
    },
  };
  const step = vi.fn();
  const key = create(
    {
      ...{ history, location },
      addEventListener: (type, listener) => {
        heard.set(type, [...(heard.get(type) ?? []), listener]);
      },
    },
    { step, canQuit },
  );
  const settle = (): void => {
    for (const run of later.splice(0)) run();
  };
  return {
    ...{ key, step, tell, stack, page, settle },
    touch: () => {
      tell("pointerdown");
      tell("pointerup");
      tell("click");
    },
    back: (isSettled = true) => {
      go(-1);
      if (isSettled) settle();
    },
    forward: () => {
      go(1);
    },
    depth: () => at,
    out: () => isOut,
  };
}
