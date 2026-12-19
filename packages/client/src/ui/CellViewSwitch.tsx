import type { TextKey } from "@o27/data";
import { CELL_VIEWS } from "../game/slideLook";
import type { CellView } from "../game/slideLook";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./CellViewSwitch.css";

interface Props {
  readonly lang: Lang;
  readonly view: CellView;
  readonly onView: (view: CellView) => void;
}

/**
 * La bascule « Lame ⇄ Tableau » en haut de la Cellule (ADR 0134) : la même cellule, vue sur sa
 * lame ou en lignes. Le choix ouvert est à l'encre (G-07) et `aria-pressed` le dit ; il est gardé
 * sur l'appareil.
 */
export function CellViewSwitch({ lang, view, onView }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <div className="cell-view" role="group" aria-label={t("slide.view")}>
      {CELL_VIEWS.map((one) => (
        <button
          key={one}
          type="button"
          className="button button-quiet button-small cell-view-pick"
          aria-pressed={view === one}
          data-testid={`cell-view-${one}`}
          onClick={() => {
            onView(one);
          }}
        >
          {t(`slide.view.${one}`)}
        </button>
      ))}
    </div>
  );
}
