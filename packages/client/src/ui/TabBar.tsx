import type { TextKey } from "@o27/data";
import type { Ref } from "react";
import type { Tab, Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { TabIcon } from "./TabIcon";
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
 * quelque chose l'attend, une pastille qui porte un nombre (jamais la couleur seule).
 */
export function TabBar({ lang, tabs, current, waiting, onPick, questsRef }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <nav className="tabbar" aria-label={t("tabs.label")} data-testid="tabbar">
      <div className="tabbar-list" role="tablist">
        {tabs.map((tab) => {
          const name = t(`tab.${tab}`);
          const wait = waiting[tab];
          const count = wait !== undefined && wait.count > 0 ? wait.count : 0;
          return (
            <button
              key={tab}
              ref={tab === "quests" ? questsRef : undefined}
              type="button"
              role="tab"
              aria-selected={tab === current}
              aria-label={
                count > 0
                  ? `${name}, ${t("tabs.waiting").replace("{n}", String(count))}`
                  : undefined
              }
              className={`tabbar-tab${tab === current ? " is-on" : ""}`}
              data-testid={`tab-${tab}`}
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
              {count > 0 && wait !== undefined && (
                <span
                  className={`tabbar-badge is-${wait.tone}`}
                  aria-hidden="true"
                  data-testid={`tab-badge-${tab}`}
                >
                  {Math.min(count, 99)}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
