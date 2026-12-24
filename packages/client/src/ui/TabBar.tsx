import type { TextKey } from "@o27/data";
import type { Ref } from "react";
import { waitingLabel } from "../game/tabs";
import type { Tab, Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { TAB_ICONS } from "../game/pageIcons";
import { refocus } from "../game/refocus";
import { SYMBIOSOME } from "../game/tutorialMarks";
import { TabNew } from "./TabNew";
import { useIdleMeasure, useKeyShortcuts } from "./tabBarHooks";
import { WaitBadge } from "./WaitBadge";
import "./TabBar.css";

interface Props {
  readonly lang: Lang;
  readonly shown: boolean;
  readonly tabs: readonly Tab[];
  readonly current: Tab;
  /** Ce qui attend dans chaque onglet : une pastille avec son nombre. */
  readonly waiting: Partial<Record<Tab, Waiting>>;
  readonly onPick: (tab: Tab) => void;
  readonly stockRef?: Ref<HTMLButtonElement>;
  readonly fresh?: Tab | null;
}

const NO_TABS: readonly Tab[] = [];

export function TabBar(props: Props) {
  const { lang, shown, tabs, current, waiting, onPick, stockRef, fresh = null } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const pick = (tab: Tab): void => {
    onPick(tab);
    if (tabs.length === 1) refocus(SYMBIOSOME, { preventScroll: true });
  };
  useKeyShortcuts(shown ? tabs : NO_TABS, pick);
  useIdleMeasure(waiting, shown);
  if (!shown) return null;
  return (
    <nav className="tabbar" aria-label={t("tabs.label")} data-testid="tabbar">
      <div className="tabbar-list" role="tablist">
        {tabs.map((tab) => {
          const name = t(`tab.${tab}`);
          const wait = waiting[tab];
          return (
            <button
              key={tab}
              ref={tab === "cell" ? stockRef : undefined}
              type="button"
              role="tab"
              aria-selected={tab === current}
              aria-label={waitingLabel(lang, name, wait)}
              className={`tabbar-tab${tab === current ? " is-on" : ""}`}
              data-testid={`tab-${tab}`}
              data-page-tab=""
              onClick={() => {
                pick(tab);
              }}
            >
              <LineIcon name={TAB_ICONS[tab]} />
              <span className="tabbar-name" aria-hidden="true">
                {name}
              </span>
              <WaitBadge waiting={wait} on="tab" testId={`tab-badge-${tab}`} />
            </button>
          );
        })}
      </div>
      {fresh !== null && <TabNew key={fresh} lang={lang} tab={fresh} />}
    </nav>
  );
}
