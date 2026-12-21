import { ICON_NAMES, LAYER_ICONS, namesAt, SIDE_NAMES } from "../game/cutIcons";
import type { CutIconName } from "../game/cutIcons";
import { noteGesture } from "../game/gestures";
import { mapLayers, shownCount, toggleLayer } from "../game/mapFilter";
import type { MapFilter } from "../game/mapFilter";
import { translate } from "../game/text";
import { useLegend } from "../game/useLegend";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import "./Filters.css";

interface Props {
  readonly lang: Lang;
  readonly tier: number;
  readonly world: boolean;
  readonly inAlliance: boolean;
  readonly filter: MapFilter;
  readonly onFilter: (filter: MapFilter) => void;
}

/**
 * Le « ? » de la coupe et du tableau (ADR 0143, règle du propriétaire du 20/12/2026) : la carte
 * se lit en icônes et en chiffres ; un petit point d'interrogation ouvre ce que chacune veut dire.
 * Ouvert, il dit qui est qui (la couleur doublée de l'icône de son camp, G-57), nomme les icônes,
 * et, l'océan ouvert, porte les calques (QV-16, repris de l'ancienne carte) : ce qu'on montre ou cache, au même endroit
 * que ce qui le dit. Un calque éteint se lit fermé, en chiffres (« 3/4 »). Il ne nomme que ce qui
 * existe déjà à l'écran, palier par palier (F-03). Comme celle des rapports (G-60), Échap la
 * referme et rend le focus au « ? » (`useLegend`).
 */
export function CutLegend(props: Props) {
  const { lang, world } = props;
  const legend = useLegend();
  const open = legend.open;
  const t = translate.bind(null, lang);
  const sides = namesAt(SIDE_NAMES, props.tier);
  const icons = namesAt(ICON_NAMES, props.tier);
  const layers = world ? mapLayers(props.inAlliance) : [];
  const shown = shownCount(props.filter, layers);
  return (
    <div className={`cut-legend${open ? " is-open" : ""}`} data-testid="cut-legend">
      <button
        type="button"
        className="glyph-button cut-legend-button"
        aria-label={t("cut.legend")}
        data-testid="cut-legend-open"
        aria-expanded={open}
        aria-controls={legend.id}
        ref={legend.button}
        onClick={legend.toggle}
      >
        <LineIcon name={open ? "close" : "help"} />
        {!open && shown < layers.length && (
          <span className="cut-legend-mark" data-testid="map-filter-mark">
            {t("map.filterMark")
              .replace("{n}", String(shown))
              .replace("{m}", String(layers.length))}
          </span>
        )}
      </button>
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
          {layers.length > 0 && (
            <div
              className="cut-layers"
              role="group"
              aria-label={t("map.filter")}
              data-testid="map-filter"
            >
              <LineIcon name="layers" />
              {layers.map((layer) => (
                <button
                  key={layer}
                  type="button"
                  className="glyph-button filter-chip"
                  aria-label={t(`map.layer.${layer}`)}
                  aria-pressed={props.filter[layer]}
                  data-testid={`map-filter-${layer}`}
                  onClick={() => {
                    noteGesture("mapFilter");
                    props.onFilter(toggleLayer(props.filter, layer));
                  }}
                >
                  <LineIcon name={LAYER_ICONS[layer]} />
                </button>
              ))}
            </div>
          )}
          <ul>
            <li>
              <i className="cut-dot is-you" aria-hidden="true" />
              {t("cut.legend.you")}
            </li>
            {sides.map((side) => (
              <Named key={side.icon} {...side} lang={lang} />
            ))}
            {icons.map((entry) => (
              <Named key={entry.icon} {...entry} lang={lang} />
            ))}
            {world && (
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

/** Une ligne du « ? » : la pastille du camp s'il y en a une, l'icône, son nom. */
function Named(props: CutIconName & { readonly lang: Lang }) {
  return (
    <li>
      {props.side !== undefined && <i className={`cut-dot is-${props.side}`} aria-hidden="true" />}
      <LineIcon name={props.icon} size={20} />
      {translate(props.lang, props.name)}
    </li>
  );
}
