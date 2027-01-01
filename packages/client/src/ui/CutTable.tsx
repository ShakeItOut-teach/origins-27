import type { PlayerState } from "@o27/core";
import { noteGesture } from "../game/gestures";
import { cutTargets, targetName } from "../game/cutTargets";
import type { CutShow } from "../game/cutTargets";
import { TABLE_ICONS, sideVoice, targetLine } from "../game/cutText";
import { cutTrips } from "../game/cutTrips";
import { byGuard, tableVerdict } from "../game/targetForecast";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { CutArt } from "./CutArt";
import { CutLegend } from "./CutLegend";
import { CutMarchesButton } from "./CutMarchesButton";
import type { CutOpen } from "./CutSheets";
import { LineIcon } from "./LineIcon";
import { SideShape } from "./SideShape";
import "./CutTable.css";

/** L'ordre du tableau : par trajet, ou par garde une fois la chasse ouverte. */
export type CutSort = "trip" | "guard";

export function CutTable(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly show: CutShow;
  readonly sort: CutSort;
  readonly onSort: (sort: CutSort) => void;
  readonly onOpen: (open: CutOpen) => void;
  readonly onBack: () => void;
}) {
  const { state, lang } = props;
  const t = translate.bind(null, lang);
  const trips = cutTrips(state);
  const guards = isVisible("hunt", state.tier);
  const found = cutTargets(state, props.show);
  const rows = guards && props.sort === "guard" ? byGuard(state, found) : found;
  return (
    <section className="cut-table" aria-label={t("cut.toTable")} data-testid="cut-table">
      <div className="cut-table-head">
        <button
          type="button"
          className="glyph-button cut-round"
          aria-label={t("map.toMap")}
          data-testid="cut-table-back"
          onClick={props.onBack}
        >
          <LineIcon name="map" />
        </button>
        <CutLegend lang={lang} tier={state.tier} view="table" />
        <span className="cut-table-marches">
          <CutMarchesButton
            state={state}
            lang={lang}
            onOpen={() => {
              props.onOpen({ type: "marches" });
            }}
          />
        </span>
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
                aria-label={fillText(t("cut.row"), {
                  n: targetName(target, lang),
                  s: sideVoice(target, lang),
                  l: line.voice,
                  v: t(`cut.v.${verdict}`),
                })}
                data-testid={`cut-row-${target.kind}`}
                data-side={target.side}
                onClick={() => {
                  noteGesture("cutTableTarget");
                  props.onOpen({ type: "target", id: target.id });
                }}
              >
                <CutArt art={target.art} size="case" isProtected={target.isProtected} />
                <span className="cut-row-name" aria-hidden="true">
                  {targetName(target, lang)}
                  <small>
                    <SideShape side={target.side} />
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
