import { ICON_NAMES, LAYER_ICONS, namesAt, SIDE_NAMES, tableNames } from "../game/cutIcons";
import type { CutIconName } from "../game/cutIcons";
import { noteGesture } from "../game/gestures";
import { mapLayers, shownCount, toggleLayer } from "../game/mapFilter";
import type { MapFilter, MapLayer } from "../game/mapFilter";
import { translate, fillText } from "../game/text";
import { useLegend } from "../game/useLegend";
import type { Lang } from "../game/text";
import { LegendButton } from "./IconLegend";
import { LineIcon } from "./LineIcon";
import "./Filters.css";

/** Les calques de l'océan : ce qu'on montre ou cache sur la coupe. */
interface Layers {
  readonly world: boolean;
  readonly inAlliance: boolean;
  readonly filter: MapFilter;
  readonly onFilter: (filter: MapFilter) => void;
}

/**
 * Le « ? » de la coupe (avec ses calques une fois l'océan ouvert), ou celui du tableau, qui ne
 * nomme que les icônes du tableau, sans calque, sans « vous » ni règle (G-60).
 */
type Props = { readonly lang: Lang; readonly tier: number } & (
  ({ readonly view: "cut" } & Layers) | { readonly view: "table" }
);

/**
 * Le « ? » de la coupe et du tableau (ADR 0143, règle du propriétaire du 20/12/2026) : la carte
 * se lit en icônes et en chiffres ; un petit point d'interrogation ouvre ce que chacune veut dire.
 * Ouvert, il dit qui est qui (la couleur doublée de l'icône de son camp, G-57), nomme les icônes,
 * et, sur la coupe, l'océan ouvert, porte les calques (QV-16, repris de l'ancienne carte) : ce
 * qu'on montre ou cache, au même endroit que ce qui le dit. Un calque éteint se lit fermé, en
 * chiffres (« 3/4 »). Il ne nomme que ce qui existe déjà à l'écran, palier par palier (F-03), et
 * dans le tableau, que les icônes du tableau (G-60). Comme celle des rapports (G-60), Échap la
 * referme et rend le focus au « ? » (`useLegend`).
 */
export function CutLegend(props: Props) {
  const { lang } = props;
  const cut = props.view === "cut" ? props : null;
  const legend = useLegend("legendMap");
  const open = legend.open;
  const t = translate.bind(null, lang);
  const sides = namesAt(SIDE_NAMES, props.tier);
  const named = namesAt(ICON_NAMES, props.tier);
  const icons = cut === null ? tableNames(named) : named;
  // L'océan ouvert, sur la coupe : ses calques et sa règle.
  const ocean = cut !== null && cut.world;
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
          {cut !== null && <LegendLayers {...cut} lang={lang} layers={layers} />}
          <ul>
            {cut !== null && (
              <li>
                <i className="side-shape is-you" aria-hidden="true" />
                {t("cut.legend.you")}
              </li>
            )}
            {sides.map((side) => (
              <Named key={side.icon} {...side} lang={lang} />
            ))}
            {icons.map((entry) => (
              <Named key={entry.icon} {...entry} lang={lang} />
            ))}
            {ocean && (
              <li className="cut-legend-ruler">
                <b aria-hidden="true">10</b>
                {t("cut.icon.ruler")}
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

/** Les calques de l'océan, dans le « ? » ouvert de la coupe. */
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

/** Une ligne du « ? » : la pastille du camp s'il y en a une, l'icône, son nom. */
function Named(props: CutIconName & { readonly lang: Lang }) {
  return (
    <li>
      {props.side !== undefined && (
        <i className={`side-shape is-${props.side}`} aria-hidden="true" />
      )}
      <LineIcon name={props.icon} size={20} />
      {translate(props.lang, props.name)}
    </li>
  );
}
