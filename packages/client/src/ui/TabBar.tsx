import type { TextKey } from "@o27/data";
import type { Ref } from "react";
import { waitingLabel } from "../game/tabs";
import type { Tab, Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Glyph } from "./Glyph";
import { TAB_GLYPHS } from "../game/glyphs";
import { useNameBubble } from "./NameBubble";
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
}

/**
 * La barre des onglets (ADR 0062) : en bas de l'écran au téléphone, où elle ne défile jamais ;
 * en colonne à gauche sur un écran large. Chaque onglet a son icône gravée, sans texte au
 * téléphone (ADR 0089) : un appui long montre son nom, les lecteurs d'écran le disent toujours.
 * Sur un écran large, le nom est écrit à côté. Quand quelque chose l'attend, une pastille porte
 * un nombre (jamais la couleur seule). Sur ordinateur, les touches 1 à 5 ouvrent les onglets (QV-03).
 */
export function TabBar({ lang, tabs, current, waiting, onPick, questsRef }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  useKeyShortcuts(tabs, onPick);
  useIdleMeasure(waiting);
  const { bind, bubble } = useNameBubble();
  return (
    <nav className="tabbar" aria-label={t("tabs.label")} data-testid="tabbar">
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
              className={`tabbar-tab${tab === current ? " is-on" : ""}`}
              data-testid={`tab-${tab}`}
              data-page-tab=""
              onClick={() => {
                onPick(tab);
              }}
              {...bind(name)}
            >
              <span className="tabbar-glyph">
                <Glyph name={`tab-${tab}`} layers={TAB_GLYPHS[tab]} />
              </span>
              <span className="tabbar-name" aria-hidden="true">
                {name}
              </span>
              <WaitBadge waiting={wait} on="tab" testId={`tab-badge-${tab}`} />
            </button>
          );
        })}
      </div>
      {bubble}
    </nav>
  );
}
