import type { ReactNode } from "react";
import { waitingLabel } from "../game/tabs";
import type { Waiting } from "../game/tabs";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import type { LineIconName } from "./LineIcon";
import { useNameBubble } from "./NameBubble";
import { WaitBadge } from "./WaitBadge";
import "./EdgeTabs.css";

export interface EdgeTab<T extends string> {
  readonly id: T;
  readonly icon: LineIconName;
  readonly name: string;
  readonly testId: string;
  readonly waiting?: Waiting | undefined;
}

interface Props<T extends string> {
  readonly lang: Lang;
  readonly label: string;
  readonly tabs: readonly EdgeTab<T>[];
  readonly current: T;
  readonly onPick: (id: T) => void;
  readonly pages?: boolean;
  readonly aside?: ReactNode;
  readonly children: ReactNode;
}

export function EdgeTabs<T extends string>(props: Props<T>) {
  const { lang, tabs, current, onPick } = props;
  const { bind, bubble } = useNameBubble();
  return (
    <div className="edge-page">
      <div
        className="edge-tabs"
        role="tablist"
        aria-orientation="vertical"
        aria-label={props.label}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={tab.id === current}
            aria-label={waitingLabel(lang, tab.name, tab.waiting)}
            title={tab.name}
            className={`edge-tab${tab.id === current ? " is-on" : ""}`}
            data-testid={tab.testId}
            data-page-tab={props.pages === true ? "" : undefined}
            onClick={() => {
              onPick(tab.id);
            }}
            {...bind(tab.name)}
          >
            <LineIcon name={tab.icon} />
            <WaitBadge waiting={tab.waiting} on="page" />
          </button>
        ))}
      </div>
      <div className="edge-body">
        <div className="edge-head">
          <h3 className="edge-title" data-testid="edge-title">
            {tabs.find((tab) => tab.id === current)?.name}
          </h3>
          {props.aside}
        </div>
        {props.children}
      </div>
      {bubble}
    </div>
  );
}
