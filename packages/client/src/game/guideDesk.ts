import { isRecord } from "./read";
import { deviceShelf, readJson, writeJson } from "./shelf";
import type { Shelf } from "./shelf";
import type { Tab } from "./tabs";

export const GUIDE_KEY = "o27.guide.v1";

export interface GuideDeskView {
  readonly on: boolean;
  readonly seen: ReadonlySet<string>;
  readonly tabs: readonly Tab[];
  readonly reports: boolean;
}

export interface GuideDesk {
  readonly subscribe: (listener: () => void) => () => void;
  readonly get: () => GuideDeskView;
  readonly begin: () => void;
  readonly stop: () => void;
  readonly see: (step: string) => void;
  readonly show: (tabs: readonly Tab[], reports: boolean) => void;
}

export const holdsNews = (view: GuideDeskView, busy: readonly boolean[]): boolean =>
  view.on ? !view.reports : busy.includes(true);

const OFF: GuideDeskView = { on: false, seen: new Set(), tabs: [], reports: false };

function recalled(saved: unknown): GuideDeskView {
  if (!isRecord(saved) || saved.on !== true) return OFF;
  const seen: unknown[] = Array.isArray(saved.seen) ? saved.seen : [];
  return { ...OFF, on: true, seen: new Set(seen.filter((one) => typeof one === "string")) };
}

export function createGuideDesk(shelf: Shelf | null): GuideDesk {
  const listeners = new Set<() => void>();
  let view = recalled(readJson(shelf, GUIDE_KEY));
  const hold = (next: GuideDeskView): void => {
    view = next;
    for (const listener of listeners) listener();
  };
  const keep = (next: GuideDeskView): void => {
    writeJson(shelf, GUIDE_KEY, { on: next.on, seen: [...next.seen] });
    hold(next);
  };
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    get: () => view,
    begin() {
      keep({ ...OFF, on: true });
    },
    stop() {
      if (view.on) keep(OFF);
    },
    see(step) {
      if (view.on && !view.seen.has(step)) keep({ ...view, seen: new Set([...view.seen, step]) });
    },
    show(tabs, reports) {
      if (view.tabs === tabs && view.reports === reports) return;
      hold({ ...view, tabs, reports });
    },
  };
}

let shared: GuideDesk | null = null;

export function guideDesk(): GuideDesk {
  shared ??= createGuideDesk(deviceShelf());
  return shared;
}
