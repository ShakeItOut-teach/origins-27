import type { TextKey } from "@o27/data";
import type { Ref } from "react";
import { fillText } from "../game/researchTree";
import { waitingLabel } from "../game/tabs";
import type { Tab, Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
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
  /** Le bouton des héros, où est le stock : les objets qui y arrivent volent jusqu'à lui. */
  readonly questsRef?: Ref<HTMLButtonElement>;
  /** L'onglet qui vient d'apparaître, pas encore visité (ADR 0147) : annoncé et mis en lumière. */
  readonly fresh?: Tab | null;
}

/**
 * La barre des onglets (ADR 0062, ADR 0138) : en bas de l'écran au téléphone, où elle ne défile
 * jamais ; en rail à gauche sur un écran large. Chaque onglet a son icône au trait et son nom écrit
 * dessous. Ce qui attend : une pastille avec son nombre, ou le point or d'une récompense ; les
 * lecteurs d'écran disent le nombre. Sur ordinateur, les touches 1 à 5 ouvrent les onglets (QV-03).
 */
export function TabBar({ lang, tabs, current, waiting, onPick, questsRef, fresh = null }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  useKeyShortcuts(tabs, onPick);
  useIdleMeasure(waiting);
  return (
    <nav className="tabbar" aria-label={t("tabs.label")} data-testid="tabbar">
      {fresh !== null && (
        <p className="tabbar-new" role="status" data-testid="tab-new">
          <LineIcon name={fresh} size={20} />
          {fillText(t("tabs.new"), { tab: t(`tab.${fresh}`) })}
        </p>
      )}
      <div className="tabbar-list" role="tablist">
        {tabs.map((tab) => {
          const name = t(`tab.${tab}`);
          const wait = waiting[tab];
          return (
            <button
              key={tab}
              ref={tab === "heroes" ? questsRef : undefined}
              type="button"
              role="tab"
              aria-selected={tab === current}
              aria-label={waitingLabel(lang, name, wait)}
              className={`tabbar-tab${tab === current ? " is-on" : ""}${tab === fresh ? " is-new" : ""}`}
              data-testid={`tab-${tab}`}
              data-page-tab=""
              onClick={() => {
                onPick(tab);
              }}
            >
              <LineIcon name={tab} />
              <span className="tabbar-name" aria-hidden="true">
                {name}
              </span>
              <WaitBadge waiting={wait} on="tab" testId={`tab-badge-${tab}`} />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
