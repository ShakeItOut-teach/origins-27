import type { TextKey } from "@o27/data";
import { useState } from "react";
import { noteGesture } from "../game/gestures";
import { mapLayers, shownCount, toggleLayer } from "../game/mapFilter";
import type { MapFilter } from "../game/mapFilter";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LensGlyphButton } from "./LensGlyphButton";
import "./Filters.css";

/**
 * « Calques » sur l'océan (QV-16) : un bouton gravé, sans texte (ADR 0090), qui ouvre les
 * calques, chacun qu'on allume ou qu'on éteint. Sa marque dit combien sont montrés (« 4/4 ») ;
 * votre cellule l'est toujours.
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
  const fill = (key: TextKey): string =>
    t(key).replace(/{(n|m)}/g, (_, hole: string) => String(hole === "n" ? shown : layers.length));
  return (
    <div className="map-filter">
      <LensGlyphButton
        glyph="layers"
        name={t("map.filter")}
        voice={fill("map.filterCount")}
        className={`map-filter-open${shown < layers.length ? " is-on" : ""}`}
        mark={fill("map.filterMark")}
        expanded={open}
        testId="map-filter-open"
        onClick={() => {
          setOpen((was) => !was);
        }}
      />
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
