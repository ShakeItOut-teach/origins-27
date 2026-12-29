import type { CSSProperties, ReactNode } from "react";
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
  readonly before?: ReactNode;
  readonly aside?: ReactNode;
  readonly children: ReactNode;
}

export function EdgeTabs<T extends string>(props: Props<T>) {
  const { lang, tabs, current, onPick } = props;
  const { bind, bubble } = useNameBubble();
  const Title = props.pages === true ? "h2" : "h3";
  return (
    <div className="edge-page">
      <div
        className="edge-tabs"
        role="tablist"
        aria-label={props.label}
        style={{ "--edge-count": tabs.length } as CSSProperties}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={tab.id === current}
            aria-label={waitingLabel(lang, tab.name, tab.waiting)}
            title={tab.name}
            className={`glyph-button edge-tab${tab.id === current ? " is-on" : ""}`}
            data-testid={tab.testId}
            data-page-tab={props.pages === true ? "" : undefined}
            onClick={() => {
              onPick(tab.id);
              if (props.pages !== true) window.scrollTo(0, 0);
            }}
            {...bind(tab.name)}
          >
            <LineIcon name={tab.icon} />
            <WaitBadge waiting={tab.waiting} on="page" />
          </button>
        ))}
      </div>
      <div className="edge-body">
        {props.before}
        <div className="edge-head">
          <Title className="edge-title" data-testid="edge-title">
            {tabs.find((tab) => tab.id === current)?.name}
          </Title>
          {props.aside}
        </div>
        {props.children}
      </div>
      {bubble}
    </div>
  );
}
