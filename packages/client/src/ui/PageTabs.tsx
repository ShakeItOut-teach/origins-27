import { waitingLabel } from "../game/tabs";
import type { Waiting } from "../game/tabs";
import type { Lang } from "../game/text";
import { WaitBadge } from "./WaitBadge";
import "./PageTabs.css";

export interface PageTab<T extends string> {
  readonly id: T;
  readonly name: string;
  readonly testId: string;
  readonly waiting?: Waiting | undefined;
}

interface Props<T extends string> {
  readonly lang: Lang;
  readonly label: string;
  readonly tabs: readonly PageTab<T>[];
  readonly current: T;
  readonly onPick: (id: T) => void;
  readonly sheetPanel?: string;
}

export function PageTabs<T extends string>(props: Props<T>) {
  const { lang, label, tabs, current, onPick, sheetPanel } = props;
  const inSheet = sheetPanel !== undefined;
  return (
    <div
      className={`page-tabs${inSheet ? " is-in-sheet" : ""}`}
      role="tablist"
      aria-label={label}
      data-testid={inSheet ? "sheet-tabs" : "page-tabs"}
    >
      {tabs.map(({ id, name, testId, waiting }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={id === current}
          aria-controls={sheetPanel}
          aria-label={waitingLabel(lang, name, waiting)}
          className={`page-tab${id === current ? " is-on" : ""}`}
          data-testid={testId}
          data-page-tab={inSheet ? undefined : ""}
          onClick={() => {
            onPick(id);
          }}
        >
          <span aria-hidden="true">{name}</span>
          <WaitBadge waiting={waiting} on="page" />
        </button>
      ))}
    </div>
  );
}
