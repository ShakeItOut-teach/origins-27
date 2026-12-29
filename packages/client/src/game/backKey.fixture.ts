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
  const heard = new Map<string, ((event: BackTouch) => void)[]>();
  const later: (() => void)[] = [];
  let at = stack.length - 1;
  let isOut = false;
  const tell = (type: string, event = {}): void => {
    for (const listener of heard.get(type) ?? []) listener(event);
  };
  const go = (by: number): void => {
    if (at + by < 0) isOut = true;
    else {
      at += by;
      tell("popstate");
    }
  };
  const step = vi.fn();
  const key = create(
    {
      history: {
        get state() {
          return stack[at]?.state;
        },
        pushState: (state: unknown) => {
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
      },
      location: {
        get href() {
          return stack[at]?.href ?? HOME;
        },
      },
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
    ...{ key, step, tell, stack },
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
    settle,
    depth: () => at,
    out: () => isOut,
  };
}
