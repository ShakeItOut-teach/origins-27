import { useState } from "react";
import { noteGesture } from "../game/gestures";
import { mapLayers, shownCount, toggleLayer } from "../game/mapFilter";
import type { MapFilter } from "../game/mapFilter";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import "./Filters.css";

interface Props {
  readonly lang: Lang;
  readonly world: boolean;
  readonly inAlliance: boolean;
  readonly filter: MapFilter;
  readonly onFilter: (filter: MapFilter) => void;
}

/**
 * La légende de la coupe, repliable (prototype v3) : fermée, elle garde ses trois pastilles ;
 * ouverte, elle dit qui est qui (la couleur toujours doublée d'un mot, G-57), et, l'océan ouvert,
 * porte les calques (QV-16, repris de l'ancienne carte, ADR 0143) : ce qu'on montre ou cache,
 * au même endroit que ce qui le dit. Un calque éteint se lit fermé (« 3/4 »). Avant l'océan, il
 * n'y a que le monde et vous (F-03).
 */
export function CutLegend(props: Props) {
  const { lang, world } = props;
  const [open, setOpen] = useState(false);
  const t = translate.bind(null, lang);
  const sides = world ? (["pve", "pvp", "ally"] as const) : (["pve"] as const);
  const layers = world ? mapLayers(props.inAlliance) : [];
  const shown = shownCount(props.filter, layers);
  return (
    <div className={`cut-legend${open ? " is-open" : ""}`} data-testid="cut-legend">
      <button
        type="button"
        className="cut-legend-button"
        data-testid="cut-legend-open"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
        }}
      >
        <LineIcon name="legend" size={20} />
        {t("cut.legend")}
        {!open && (
          <span className="cut-legend-dots" aria-hidden="true">
            {sides.map((side) => (
              <i key={side} className={`cut-dot is-${side}`} />
            ))}
          </span>
        )}
        {!open && shown < layers.length && (
          <span className="cut-legend-mark" data-testid="map-filter-mark">
            {t("map.filterMark")
              .replace("{n}", String(shown))
              .replace("{m}", String(layers.length))}
          </span>
        )}
      </button>
      {open && (
        <ul>
          <li>
            <i className="cut-dot is-you" aria-hidden="true" />
            {t("cut.legend.you")}
          </li>
          <li>
            <i className="cut-dot is-pve" aria-hidden="true" />
            <span>
              {t("cut.legend.pve")}
              <small>{t("cut.legend.pveText")}</small>
            </span>
          </li>
          {world && (
            <>
              <li>
                <i className="cut-dot is-pvp" aria-hidden="true" />
                {t("cut.legend.pvp")}
              </li>
              <li>
                <i className="cut-dot is-ally" aria-hidden="true" />
                {t("cut.legend.ally")}
              </li>
            </>
          )}
        </ul>
      )}
      {open && layers.length > 0 && (
        <div
          className="cut-layers"
          role="group"
          aria-label={t("map.filter")}
          data-testid="map-filter"
        >
          <span className="cut-kicker">
            <LineIcon name="layers" size={20} />
            {t("map.filter")}
          </span>
          {layers.map((layer) => (
            <button
              key={layer}
              type="button"
              className="filter-chip"
              aria-pressed={props.filter[layer]}
              data-testid={`map-filter-${layer}`}
              onClick={() => {
                noteGesture("mapFilter");
                props.onFilter(toggleLayer(props.filter, layer));
              }}
            >
              {t(`map.layer.${layer}`)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
