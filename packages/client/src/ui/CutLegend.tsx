import type { OceanCell } from "@o27/core";
import {
  ICON_NAMES,
  isAction,
  LAYER_ICONS,
  namesAt,
  SIDE_NAMES,
  tableNames,
} from "../game/cutIcons";
import type { CutIconName } from "../game/cutIcons";
import { noteGesture } from "../game/gestures";
import { mapLayers, shownCount, toggleLayer } from "../game/mapFilter";
import type { MapFilter, MapLayer } from "../game/mapFilter";
import { axisLabel } from "../game/coords";
import { translate, fillText } from "../game/text";
import { useLegend } from "../game/useLegend";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { Shelter } from "./Shelter";
import { LegendButton } from "./IconLegend";
import { LineIcon } from "./LineIcon";
import { SideShape } from "./SideShape";
import { LegendTools } from "./LegendTools";
import type { MapActions } from "./LegendTools";
import "./Filters.css";

interface Layers {
  readonly world: boolean;
  readonly inAlliance: boolean;
  readonly filter: MapFilter;
  readonly onFilter: (filter: MapFilter) => void;
}

type Props = { readonly lang: Lang; readonly tier: number } & (
  ({ readonly view: "cut" } & Layers & MapActions) | { readonly view: "table" }
);

export function CutLegend(props: Props) {
  const { lang } = props;
  const cut = props.view === "cut" ? props : null;
  const legend = useLegend("legendMap");
  const open = legend.open;
  const t = translate.bind(null, lang);
  const sides = namesAt(SIDE_NAMES, props.tier);
  const named = namesAt(ICON_NAMES, props.tier);
  const icons = cut === null ? tableNames(named) : named.filter(({ icon }) => !isAction(icon));
  const ocean = cut !== null && cut.world;
  const goTo = (go: (spot: OceanCell) => void) => (spot: OceanCell) => {
    legend.toggle();
    legend.button.current?.focus({ preventScroll: true });
    go(spot);
  };
  const layers = ocean ? mapLayers(cut.inAlliance) : [];
  return (
    <div className={`cut-legend${open ? " is-open" : ""}`} data-testid="cut-legend">
      <LegendButton
        legend={legend}
        label={t("cut.legend")}
        className="cut-legend-button"
        testId="cut-legend-open"
        closes
      >
        {!open && cut !== null && <LayersMark lang={lang} filter={cut.filter} layers={layers} />}
      </LegendButton>
      {open && (
        <div
          className="cut-legend-panel"
          id={legend.id}
          ref={legend.panel}
          role="region"
          aria-label={t("legend.title")}
          tabIndex={-1}
          data-testid="cut-legend-panel"
        >
          {cut !== null && (
            <LegendTools
              lang={lang}
              onTable={cut.onTable}
              onGoTo={cut.onGoTo === null ? null : goTo(cut.onGoTo)}
            />
          )}
          {cut !== null && <LegendLayers {...cut} lang={lang} layers={layers} />}
          <ul>
            {cut !== null && (
              <li>
                <SideShape side="you" />
                {t("cut.legend.you")}
              </li>
            )}
            {sides.map((entry) => (
              <li key={entry.side}>
                <SideShape side={entry.side} />
                {t(entry.name)}
              </li>
            ))}
            {isVisible("protections", props.tier) && (
              <li className="cut-legend-shelter">
                <i>
                  <Shelter isOn />
                </i>
                {t("cut.legend.protected")}
              </li>
            )}
            {icons.map((entry) => (
              <Named key={entry.icon} {...entry} lang={lang} />
            ))}
            {ocean && (
              <li className="cut-legend-ruler">
                <b aria-hidden="true">{axisLabel(lang, "x", 10)}</b>
                {t("map.ruler")}
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Sur le « ? » fermé, un calque éteint : combien sont montrés (« 3/4 »). */
function LayersMark(props: {
  readonly lang: Lang;
  readonly filter: MapFilter;
  readonly layers: readonly MapLayer[];
}) {
  const shown = shownCount(props.filter, props.layers);
  if (shown >= props.layers.length) return null;
  return (
    <span className="cut-legend-mark" data-testid="map-filter-mark">
      {fillText(translate(props.lang, "map.filterMark"), {
        n: String(shown),
        m: String(props.layers.length),
      })}
    </span>
  );
}

function LegendLayers(
  props: Layers & { readonly lang: Lang; readonly layers: readonly MapLayer[] },
) {
  const { filter, onFilter } = props;
  if (props.layers.length === 0) return null;
  return (
    <div
      className="cut-layers"
      role="group"
      aria-label={translate(props.lang, "map.filter")}
      data-testid="map-filter"
    >
      <LineIcon name="layers" />
      {props.layers.map((layer) => (
        <button
          key={layer}
          type="button"
          className="glyph-button filter-chip"
          aria-label={translate(props.lang, `map.layer.${layer}`)}
          aria-pressed={filter[layer]}
          data-testid={`map-filter-${layer}`}
          onClick={() => {
            noteGesture("mapFilter");
            onFilter(toggleLayer(filter, layer));
          }}
        >
          <LineIcon name={LAYER_ICONS[layer]} />
        </button>
      ))}
    </div>
  );
}

/** Une ligne du « ? » : l'icône, son nom. */
function Named(props: CutIconName & { readonly lang: Lang }) {
  return (
    <li>
      <LineIcon name={props.icon} size={20} />
      {translate(props.lang, props.name)}
    </li>
  );
}
