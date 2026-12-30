import { isValidElement } from "react";
import type { ReactElement } from "react";

const slots: unknown[] = [];
const setters = new Map<number, (next: unknown) => void>();
let at = 0;

function slot(first: () => unknown): number {
  const key = at++;
  if (!(key in slots)) slots[key] = first();
  return key;
}

type Deps = readonly unknown[] | undefined;

interface HeldEffect {
  readonly late: boolean;
  run: () => unknown;
  deps: Deps;
  due: boolean;
  stop: unknown;
}

const changed = (was: Deps, now: Deps): boolean =>
  was === undefined ||
  now === undefined ||
  now.some((value, index) => !Object.is(value, was[index]));

const heldEffect =
  (late: boolean) =>
  (run: () => unknown, deps?: readonly unknown[]): void => {
    const known = at in slots;
    const held = slots[slot(() => ({ late, run, deps, due: true, stop: null }))] as HeldEffect;
    if (!known) return;
    held.due ||= changed(held.deps, deps);
    held.run = run;
    held.deps = deps;
  };

const heldMemo = (make: () => unknown, deps?: readonly unknown[]): unknown => {
  const held = slots[slot(() => ({ value: make(), deps }))] as { value: unknown; deps: Deps };
  if (changed(held.deps, deps)) {
    held.value = make();
    held.deps = deps;
  }
  return held.value;
};

const isEffect = (held: unknown): held is HeldEffect =>
  typeof held === "object" && held !== null && "due" in held && "late" in held;

export function playEffects(): void {
  const effects = slots.filter(isEffect);
  for (const late of [false, true]) {
    for (const effect of effects.filter((one) => one.due && one.late === late)) {
      effect.due = false;
      if (typeof effect.stop === "function") (effect.stop as () => void)();
      effect.stop = effect.run();
    }
  }
}

export const heldHooks = {
  useState: (first: unknown) => {
    const key = slot(() => (typeof first === "function" ? (first as () => unknown)() : first));
    const set =
      setters.get(key) ??
      ((next: unknown): void => {
        slots[key] =
          typeof next === "function" ? (next as (was: unknown) => unknown)(slots[key]) : next;
      });
    setters.set(key, set);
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
  useContext: (context: { readonly _currentValue: unknown }) => context._currentValue,
  useRef: (first: unknown) => slots[slot(() => ({ current: first }))],
  useEffect: heldEffect(true),
  useLayoutEffect: heldEffect(false),
  useMemo: heldMemo,
  useCallback: (run: unknown, deps?: readonly unknown[]) => heldMemo(() => run, deps),
};

export function forgetHooks(): void {
  for (const { stop } of slots.filter(isEffect)) {
    if (typeof stop === "function") (stop as () => void)();
  }
  slots.length = 0;
  setters.clear();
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
