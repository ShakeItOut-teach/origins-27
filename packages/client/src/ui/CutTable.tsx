import type { PlayerState } from "@o27/core";
import { noteGesture } from "../game/gestures";
import { cutTargets, targetName, TABLE_LIMITS } from "../game/cutTargets";
import type { CutShow, CutTarget } from "../game/cutTargets";
import { SIDE_ICONS, TABLE_ICONS, targetLine } from "../game/cutText";
import { cutTrips } from "../game/cutTrips";
import type { MapFilter } from "../game/mapFilter";
import { menuTrigger } from "../game/nucleusMenu";
import { tableGuard, tableVerdict } from "../game/targetForecast";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { useHold } from "../game/useHold";
import { CutLegend } from "./CutLegend";
import type { CutOpen } from "./CutSheets";
import { LineIcon } from "./LineIcon";
import "./CutTable.css";

/** L'ordre du tableau : par trajet, ou par garde une fois la chasse ouverte. */
export type CutSort = "trip" | "guard";

/** Trié par garde : la garde de chaque ligne n'est calculée qu'une fois (F-16). */
function byGuard(state: PlayerState, rows: readonly CutTarget[]): CutTarget[] {
  return rows
    .map((target) => ({ target, guard: tableGuard(state, target) }))
    .sort((a, b) => a.guard - b.guard)
    .map((entry) => entry.target);
}

/**
 * La carte en tableau (prototype v3) : toutes les cibles qu'on peut viser, triées par trajet ou,
 * une fois la chasse ouverte, par garde (avant, aucune garde n'existe à l'écran, F-03), chacune
 * avec sa couleur doublée de l'icône de son camp et ce que donnerait toute votre armée, en icônes
 * (ADR 0143) ; les mots sont dits à voix haute, et le « ? » nomme les icônes. Toucher une ligne
 * ouvre sa fiche. Le bouton de la carte rend la coupe d'un toucher ; tenu (ou le clic droit), il
 * ouvre le menu de la carte.
 */
export function CutTable(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly show: CutShow;
  readonly sort: CutSort;
  readonly filter: MapFilter;
  /** Le menu de la carte est-il ouvert ? Le bouton le dit à voix haute (F-11). */
  readonly menuShown: boolean;
  readonly onSort: (sort: CutSort) => void;
  readonly onFilter: (filter: MapFilter) => void;
  readonly onOpen: (open: CutOpen) => void;
  readonly onMenu: (trigger: HTMLElement) => void;
  readonly onCut: () => void;
}) {
  const { state, lang } = props;
  const t = translate.bind(null, lang);
  const hold = useHold(props.onMenu);
  const trips = cutTrips(state);
  const guards = isVisible("hunt", state.tier);
  const found = cutTargets(state, props.show, TABLE_LIMITS);
  const rows = guards && props.sort === "guard" ? byGuard(state, found) : found;
  return (
    <section className="cut-table" aria-label={t("cut.toTable")} data-testid="cut-table">
      <div className="cut-table-head">
        <button
          type="button"
          className="glyph-button cut-round"
          aria-label={t("cut.toCut")}
          {...menuTrigger(props.onMenu, props.menuShown)}
          data-testid="cut-table-back"
          {...hold}
          onClick={props.onCut}
        >
          <LineIcon name="map" />
        </button>
        <CutLegend
          lang={lang}
          tier={state.tier}
          world={false}
          inAlliance={state.alliance !== null}
          filter={props.filter}
          onFilter={props.onFilter}
        />
        {guards && (
          <div className="cut-sort" role="group" aria-label={t("cut.sort")}>
            {(["trip", "guard"] as const).map((key) => (
              <button
                key={key}
                type="button"
                className={`glyph-button glyph-round${props.sort === key ? " is-on" : ""}`}
                aria-label={t(`cut.sort.${key}`)}
                aria-pressed={props.sort === key}
                onClick={() => {
                  noteGesture("cutTableSort");
                  props.onSort(key);
                }}
              >
                <LineIcon name={key === "trip" ? "route" : "defense"} />
              </button>
            ))}
          </div>
        )}
      </div>
      <ul>
        {rows.map((target) => {
          const verdict = tableVerdict(state, target);
          const trip = trips.find((entry) => entry.target === target.id);
          const line = targetLine(target, trip, lang);
          return (
            <li key={target.id}>
              <button
                type="button"
                className={`cut-row is-${target.side}`}
                aria-label={t("cut.row")
                  .replace("{n}", targetName(target, lang))
                  .replace("{s}", t(`cut.side.${target.side}`))
                  .replace("{l}", line.voice)
                  .replace("{v}", t(`cut.v.${verdict}`))}
                data-testid={`cut-row-${target.kind}`}
                data-side={target.side}
                onClick={() => {
                  noteGesture("cutTableTarget");
                  props.onOpen({ type: "target", id: target.id });
                }}
              >
                <img src={target.art} alt="" draggable={false} loading="lazy" decoding="async" />
                <span className="cut-row-name" aria-hidden="true">
                  {targetName(target, lang)}
                  <small>
                    <LineIcon name={SIDE_ICONS[target.side]} size={20} />
                    {line.icon !== null && <LineIcon name={line.icon} size={20} />}
                    {line.text}
                  </small>
                </span>
                <span className={`cut-verdict is-${verdict}`} aria-hidden="true">
                  <LineIcon name={TABLE_ICONS[verdict]} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
