export interface BackWay {
  readonly leave: () => (() => void) | undefined;
  readonly steps: () => number;
  readonly isPage: boolean;
  readonly isFront?: boolean;
}

export interface BackTouch {
  readonly key?: string;
  readonly altKey?: boolean;
  readonly metaKey?: boolean;
  readonly button?: number;
  readonly timeStamp?: number;
}

export interface BackScreen {
  readonly history: Pick<
    History,
    "state" | "pushState" | "replaceState" | "go" | "scrollRestoration"
  >;
  readonly location: Pick<Location, "href">;
  readonly addEventListener: (
    type: string,
    listener: (event: BackTouch) => void,
    capture: boolean,
  ) => void;
}

export interface BackKey {
  readonly hold: (way: BackWay) => () => void;
  readonly isLast: () => boolean;
  readonly subscribe: (listener: () => void) => () => void;
  readonly keepAddress: () => void;
}

const BACK_MARK = "o27-back";
const FIRST_PAGE = ":first";
const SWIPE_END_MS = 1_000;
const SPARE_STEPS = 2;
const TOUCHES = ["pointerup", "click", "keydown"] as const;
const MOUSE_BACK = 3;
const NOT_A_TOUCH = ["Escape", "Alt", "Meta", "Control", "Shift", "BrowserBack", "GoBack"];

const isRealTouch = ({ key = "", altKey, metaKey, button = 0 }: BackTouch): boolean =>
  !NOT_A_TOUCH.includes(key) && altKey !== true && metaKey !== true && button < MOUSE_BACK;

export function backDepth(state: unknown): number {
  if (state === BACK_MARK) return 1;
  const found = typeof state === "string" ? /^o27-back:(\d{1,3})(?::first)?$/.exec(state) : null;
  return Number(found?.[1] ?? 0);
}

const firstPageOf = (state: unknown): string =>
  typeof state === "string" && state.endsWith(FIRST_PAGE) ? FIRST_PAGE : "";

export function canQuit(
  history: Pick<History, "state" | "length" | "replaceState">,
  userAgent: string,
): boolean {
  const state: unknown = history.state;
  const depth = backDepth(state);
  if (firstPageOf(state) === "" && history.length > depth + 1) return true;
  history.replaceState(`${BACK_MARK}:${String(depth)}${FIRST_PAGE}`, "");
  return userAgent.includes("Android");
}

const nearest = (ways: readonly BackWay[]): BackWay | undefined => {
  const windows = ways.filter(({ isPage }) => !isPage);
  return (
    windows.filter(({ isFront }) => isFront === true).at(-1) ??
    windows.at(-1) ??
    ways.filter((way) => way.steps() > 0).at(-1)
  );
};

function lastPress(
  screen: BackScreen,
  ways: readonly BackWay[],
): { readonly forget: () => void; readonly hasClosed: (now: number) => boolean } {
  let pressed: BackWay | undefined;
  let liftedAt = Infinity;
  const press = (): void => {
    pressed = nearest(ways);
    liftedAt = Infinity;
  };
  const lift = ({ timeStamp = 0 }: BackTouch): void => {
    liftedAt = timeStamp;
  };
  screen.addEventListener("pointerdown", press, true);
  screen.addEventListener("touchend", lift, true);
  return {
    forget() {
      pressed = undefined;
    },
    hasClosed: (now) =>
      pressed !== undefined && !ways.includes(pressed) && now - liftedAt < SWIPE_END_MS,
  };
}

function lastNote(): Pick<BackKey, "isLast" | "subscribe"> & {
  readonly tell: (next: boolean) => void;
} {
  const listeners = new Set<() => void>();
  let isLast = false;
  return {
    isLast: () => isLast,
    tell(next) {
      if (next === isLast) return;
      isLast = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function createBackKey(
  screen: BackScreen,
  on: { readonly step: () => void; readonly canQuit: boolean },
): BackKey {
  const { history, location } = screen;
  history.scrollRestoration = "manual";
  const ways: BackWay[] = [];
  const { isLast, subscribe, tell } = lastNote();
  let depth = backDepth(history.state);
  let address = location.href;
  let isTouched = false;
  let isGoingHome = false;
  const press = lastPress(screen, ways);

  const fill = (spare: number): void => {
    if (!isTouched) return;
    const wanted = ways.reduce((sum, way) => sum + way.steps(), 1 + spare);
    while (depth < wanted) {
      depth += 1;
      history.pushState(`${BACK_MARK}:${String(depth)}${firstPageOf(history.state)}`, "");
    }
  };
  const stepBack = (now: number): boolean => {
    if (press.hasClosed(now)) return false;
    const leave = nearest(ways)?.leave();
    if (leave !== undefined) {
      on.step();
      leave();
      return false;
    }
    if (depth === 0) return false;
    history.go(-depth);
    return true;
  };
  const travelled = ({ timeStamp = 0 }: BackTouch): void => {
    const before = depth;
    const isHome = isGoingHome;
    depth = backDepth(history.state);
    if (depth === before) return;
    isTouched = false;
    if (location.href !== address) history.replaceState(history.state, "", address);
    isGoingHome = !isHome && depth < before && stepBack(timeStamp);
    press.forget();
    tell(on.canQuit && (isGoingHome || depth === 0));
  };

  screen.addEventListener("popstate", travelled, true);
  for (const type of TOUCHES)
    screen.addEventListener(
      type,
      (event) => {
        if (!isRealTouch(event)) return;
        press.forget();
        isTouched = true;
        tell(false);
        fill(SPARE_STEPS);
      },
      true,
    );
  return {
    hold(way) {
      ways.push(way);
      fill(0);
      return () => {
        const at = ways.indexOf(way);
        if (at !== -1) ways.splice(at, 1);
      };
    },
    isLast,
    subscribe,
    keepAddress() {
      address = location.href;
    },
  };
}

let ofWindow: BackKey | null = null;

export function startBackKey(...room: Parameters<typeof createBackKey>): BackKey {
  ofWindow = createBackKey(...room);
  return ofWindow;
}

export function holdBack(way: BackWay): () => void {
  return ofWindow?.hold(way) ?? (() => undefined);
}

export function tidyAddress(url: string): void {
  window.history.replaceState(window.history.state, "", url);
  ofWindow?.keepAddress();
}
