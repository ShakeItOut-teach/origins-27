import { isValidElement } from "react";
import type { ReactElement } from "react";

const slots: unknown[] = [];
let at = 0;

function slot(first: () => unknown): number {
  const key = at++;
  if (!(key in slots)) slots[key] = first();
  return key;
}

export const heldHooks = {
  useState: (first: unknown) => {
    const key = slot(() => (typeof first === "function" ? (first as () => unknown)() : first));
    const set = (next: unknown): void => {
      slots[key] =
        typeof next === "function" ? (next as (was: unknown) => unknown)(slots[key]) : next;
    };
    return [slots[key], set];
  },
  useReducer: (reduce: (was: unknown, action: unknown) => unknown, first: unknown) => {
    const key = slot(() => first);
    return [
      slots[key],
      (action: unknown): void => {
        slots[key] = reduce(slots[key], action);
      },
    ];
  },
  useSyncExternalStore: (_: unknown, read: () => unknown) => read(),
  useEffectEvent: (run: unknown) => run,
  useRef: (first: unknown) => slots[slot(() => ({ current: first }))],
  useEffect: () => undefined,
  useLayoutEffect: () => undefined,
  useMemo: (make: () => unknown) => make(),
  useCallback: (run: unknown) => run,
};

export function forgetHooks(): void {
  slots.length = 0;
}

export function renderHeld<P>(component: (props: P) => unknown, props: P): unknown {
  at = 0;
  return component(props);
}

type Kids = { readonly children?: unknown };

export function walk(node: unknown, found: ReactElement<Kids>[] = []): ReactElement<Kids>[] {
  if (Array.isArray(node)) for (const child of node) walk(child, found);
  else if (isValidElement<Kids>(node)) {
    found.push(node);
    walk(node.props.children, found);
  }
  return found;
}

export function propsOf<P>(node: unknown, component: (props: P) => unknown): P | null {
  const found = walk(node).find((element) => element.type === component);
  return found === undefined ? null : (found.props as P);
}
