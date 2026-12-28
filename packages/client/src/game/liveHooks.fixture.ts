type Cleanup = (() => void) | undefined;
interface Effect {
  readonly deps: readonly unknown[] | undefined;
  readonly run: () => unknown;
}

interface Instance {
  readonly slots: unknown[];
  readonly cleanups: Map<number, Cleanup>;
  pending: { readonly key: number; readonly effect: Effect }[];
  at: number;
  dirty: boolean;
}

const stale = (one: Instance): boolean => one.dirty;

let current: Instance | null = null;

function here(): Instance {
  if (current === null) throw new Error("crochet appelé hors d'un rendu");
  return current;
}

function slot(first: () => unknown): { readonly owner: Instance; readonly key: number } {
  const owner = here();
  const key = owner.at++;
  if (!(key in owner.slots)) owner.slots[key] = first();
  return { owner, key };
}

function changed(before: readonly unknown[] | undefined, now: readonly unknown[] | undefined) {
  if (before === undefined || now === undefined) return true;
  return now.some((value, index) => !Object.is(value, before[index]));
}

function effect(run: () => unknown, deps?: readonly unknown[]): void {
  const owner = here();
  const key = owner.at++;
  const before = owner.slots[key] as Effect | undefined;
  const next = { deps, run };
  if (before === undefined || changed(before.deps, deps)) owner.pending.push({ key, effect: next });
  owner.slots[key] = next;
}

const live = {
  useState: (first: unknown) => {
    const { owner, key } = slot(() =>
      typeof first === "function" ? (first as () => unknown)() : first,
    );
    const set = (next: unknown): void => {
      const was = owner.slots[key];
      const value = typeof next === "function" ? (next as (was: unknown) => unknown)(was) : next;
      if (Object.is(value, was)) return;
      owner.slots[key] = value;
      owner.dirty = true;
    };
    return [owner.slots[key], set] as const;
  },
  useReducer: (reduce: (was: unknown, action: unknown) => unknown, first: unknown) => {
    const [state, set] = live.useState(first);
    const act = (action: unknown): void => {
      set((was: unknown) => reduce(was, action));
    };
    return [state, act];
  },
  useEffectEvent: (run: (...args: unknown[]) => unknown) => {
    const { owner, key } = slot(() => null);
    owner.slots[key] = run;
    return (...args: unknown[]) => (owner.slots[key] as typeof run)(...args);
  },
  useRef: (first: unknown) => {
    const { owner, key } = slot(() => ({ current: first }));
    return owner.slots[key];
  },
  useContext: (context: { readonly _currentValue: unknown }) => context._currentValue,
  useId: () => {
    const { key } = slot(() => null);
    return `id-${String(key)}`;
  },
  useMemo: (make: () => unknown) => make(),
  useCallback: (run: unknown, deps: readonly unknown[]) => {
    const { owner, key } = slot(() => ({ run, deps }));
    const kept = owner.slots[key] as { readonly run: unknown; readonly deps: readonly unknown[] };
    if (!changed(kept.deps, deps)) return kept.run;
    owner.slots[key] = { run, deps };
    return run;
  },
  useEffect: effect,
  useLayoutEffect: effect,
  useSyncExternalStore: (subscribe: (tell: () => void) => () => void, read: () => unknown) => {
    const owner = here();
    effect(
      () =>
        subscribe(() => {
          owner.dirty = true;
        }),
      [subscribe],
    );
    return read();
  },
};

type Hook = (...args: never[]) => unknown;

export function liveHooks(real: Readonly<Record<string, unknown>>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(live).map(([name, hook]) => [
      name,
      (...args: never[]) => ((current === null ? real[name] : hook) as Hook)(...args),
    ]),
  );
}

export interface Live<P> {
  readonly tree: () => unknown;
  readonly set: (props: P) => void;
  readonly unmount: () => void;
}

export const answersIn = () => new Promise((done) => setTimeout(done, 0));

export function mountLive<P>(
  component: (props: P) => unknown,
  props: P,
  attach: (tree: unknown) => void = () => undefined,
): Live<P> {
  const instance: Instance = {
    slots: [],
    cleanups: new Map(),
    pending: [],
    at: 0,
    dirty: true,
  };
  let latest = props;
  let shown: unknown = null;
  const settle = (): void => {
    for (let turn = 0; stale(instance); turn++) {
      if (turn > 50) throw new Error("rendu sans fin");
      instance.dirty = false;
      instance.at = 0;
      current = instance;
      shown = component(latest);
      current = null;
      if (stale(instance)) continue;
      attach(shown);
      const due = instance.pending;
      instance.pending = [];
      for (const { key, effect: run } of due) {
        instance.cleanups.get(key)?.();
        instance.cleanups.set(key, run.run() as Cleanup);
      }
    }
  };
  settle();
  return {
    tree: () => {
      settle();
      return shown;
    },
    set: (next) => {
      latest = next;
      instance.dirty = true;
      settle();
    },
    unmount: () => {
      for (const cleanup of instance.cleanups.values()) cleanup?.();
      instance.cleanups.clear();
    },
  };
}
