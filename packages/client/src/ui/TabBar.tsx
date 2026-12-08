import type { TextKey } from "@o27/data";
import type { Ref } from "react";
import { waitingLabel } from "../game/tabs";
import type { Tab, Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { TabIcon } from "./TabIcon";
import { useIdleMeasure, useKeyShortcuts } from "./tabBarHooks";
import { WaitBadge } from "./WaitBadge";
import "./TabBar.css";

interface Props {
  readonly lang: Lang;
  readonly tabs: readonly Tab[];
  readonly current: Tab;
  /** Ce qui attend dans chaque onglet : une pastille avec son nombre. */
  readonly waiting: Partial<Record<Tab, Waiting>>;
  readonly onPick: (tab: Tab) => void;
  /** Le bouton des quêtes : les objets qui arrivent au stock volent jusqu'à lui. */
  readonly questsRef?: Ref<HTMLButtonElement>;
}

/**
 * La barre des onglets (ADR 0062) : en bas de l'écran au téléphone, où elle ne défile jamais ;
 * en colonne à gauche sur un écran large. Chaque onglet a son pictogramme, son nom et, quand
 * quelque chose l'attend, une pastille qui porte un nombre (jamais la couleur seule). Sur
 * ordinateur, les touches 1 à 7 ouvrent les onglets (QV-03).
 */
export function TabBar({ lang, tabs, current, waiting, onPick, questsRef }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  useKeyShortcuts(tabs, onPick);
  useIdleMeasure(waiting);
  return (
    <nav className="tabbar" aria-label={t("tabs.label")} data-testid="tabbar">
      <div className="tabbar-list" role="tablist">
        {tabs.map((tab) => {
          const name = t(`tab.${tab}`);
          const wait = waiting[tab];
          return (
            <button
              key={tab}
              ref={tab === "quests" ? questsRef : undefined}
              type="button"
              role="tab"
              aria-selected={tab === current}
              aria-label={waitingLabel(lang, name, wait)}
              className={`tabbar-tab${tab === current ? " is-on" : ""}`}
              data-testid={`tab-${tab}`}
              data-page-tab=""
              onClick={() => {
                onPick(tab);
              }}
            >
              <TabIcon id={tab} />
              {tab === "ranking" ? (
                <>
                  <span className="tabbar-name tabbar-long">{name}</span>
                  <span className="tabbar-name tabbar-short" aria-hidden="true">
                    {t("tab.ranking.short")}
                  </span>
                </>
              ) : (
                <span className="tabbar-name">{name}</span>
              )}
              <WaitBadge waiting={wait} on="tab" testId={`tab-badge-${tab}`} />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
