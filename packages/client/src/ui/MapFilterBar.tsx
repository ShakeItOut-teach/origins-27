import type { TextKey } from "@o27/data";
import { useState } from "react";
import { noteGesture } from "../game/gestures";
import { mapLayers, shownCount, toggleLayer } from "../game/mapFilter";
import type { MapFilter } from "../game/mapFilter";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./Filters.css";

/**
 * « Calques » sur l'océan (QV-16) : une pastille qui ouvre les calques, chacun qu'on allume ou
 * qu'on éteint. La pastille dit combien sont montrés ; votre cellule l'est toujours.
 */
export function MapFilterBar(props: {
  readonly lang: Lang;
  readonly inAlliance: boolean;
  readonly filter: MapFilter;
  readonly onChange: (filter: MapFilter) => void;
}) {
  const t = (key: TextKey): string => translate(props.lang, key);
  const [open, setOpen] = useState(false);
  const layers = mapLayers(props.inAlliance);
  const shown = shownCount(props.filter, layers);
  return (
    <div className="map-filter">
      <button
        type="button"
        className={`lens-pill map-filter-open${shown < layers.length ? " is-on" : ""}`}
        aria-expanded={open}
        data-testid="map-filter-open"
        onClick={() => {
          setOpen((was) => !was);
        }}
      >
        {t("map.filterCount").replace(/{(n|m)}/g, (_, key: string) =>
          String(key === "n" ? shown : layers.length),
        )}
      </button>
      {open && (
        <div
          className="map-filter-panel filter-row"
          role="group"
          aria-label={t("map.filter")}
          data-testid="map-filter"
        >
          {layers.map((layer) => (
            <button
              key={layer}
              type="button"
              className="filter-chip"
              aria-pressed={props.filter[layer]}
              data-testid={`map-filter-${layer}`}
              onClick={() => {
                noteGesture("mapFilter");
                props.onChange(toggleLayer(props.filter, layer));
              }}
            >
              {t(`map.layer.${layer}`)}
            </button>
          ))}
          <p className="map-filter-note">{t("map.filterHome")}</p>
        </div>
      )}
    </div>
  );
}
