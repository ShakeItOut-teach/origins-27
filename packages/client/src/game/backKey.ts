export interface BackWay {
  readonly leave: () => (() => void) | undefined;
  readonly steps: () => number;
  readonly isPage: boolean;
}

export interface BackTouch {
  readonly key?: string;
  readonly altKey?: boolean;
  readonly metaKey?: boolean;
  readonly button?: number;
}

export interface BackScreen {
  readonly history: Pick<History, "state" | "pushState" | "replaceState" | "go">;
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
const SPARE_STEPS = 2;
const TOUCHES = ["pointerup", "click", "keydown"] as const;
const MOUSE_BACK = 3;
const NOT_A_TOUCH = ["Escape", "Alt", "Meta", "Control", "Shift", "BrowserBack", "GoBack"];

const isRealTouch = ({ key = "", altKey, metaKey, button = 0 }: BackTouch): boolean =>
  !NOT_A_TOUCH.includes(key) && altKey !== true && metaKey !== true && button < MOUSE_BACK;

export function backDepth(state: unknown): number {
  if (state === BACK_MARK) return 1;
  const found = typeof state === "string" ? /^o27-back:(\d{1,3})$/.exec(state) : null;
  return Number(found?.[1] ?? 0);
}

const nearest = (ways: readonly BackWay[]): BackWay | undefined =>
  ways.filter(({ isPage }) => !isPage).at(-1) ?? ways.filter((way) => way.steps() > 0).at(-1);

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
  const ways: BackWay[] = [];
  const { isLast, subscribe, tell } = lastNote();
  let depth = backDepth(history.state);
  let address = location.href;
  let isTouched = false;
  let isGoingHome = false;
  let pressed: BackWay | undefined;

  const top = (): BackWay | undefined => nearest(ways);
  const fill = (spare: number): void => {
    if (!isTouched) return;
    const wanted = ways.reduce((sum, way) => sum + way.steps(), 1 + spare);
    while (depth < wanted) {
      depth += 1;
      history.pushState(`${BACK_MARK}:${String(depth)}`, "");
    }
  };
  const stepBack = (): boolean => {
    if (pressed !== undefined && !ways.includes(pressed)) return false;
    const leave = top()?.leave();
    if (leave !== undefined) {
      on.step();
      leave();
      return false;
    }
    if (depth === 0) return false;
    history.go(-depth);
    return true;
  };
  const travelled = (): void => {
    const before = depth;
    const isHome = isGoingHome;
    depth = backDepth(history.state);
    if (depth === before) return;
    isTouched = false;
    if (location.href !== address) history.replaceState(history.state, "", address);
    isGoingHome = !isHome && depth < before && stepBack();
    pressed = undefined;
    tell(on.canQuit && (isGoingHome || depth === 0));
  };

  screen.addEventListener("popstate", travelled, true);
  const pressing = (): void => {
    pressed = top();
  };
  screen.addEventListener("pointerdown", pressing, true);
  for (const type of TOUCHES)
    screen.addEventListener(
      type,
      (event) => {
        if (!isRealTouch(event)) return;
        pressed = undefined;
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
