import type { PlayerState } from "@o27/core";
import { noteGesture } from "../game/gestures";
import { useState } from "react";
import { cutTargets, targetName, TABLE_LIMITS } from "../game/cutTargets";
import type { CutShow } from "../game/cutTargets";
import { SIDE_ICONS, TABLE_ICONS, targetLine } from "../game/cutText";
import { cutTrips } from "../game/cutTrips";
import { tableGuard, tableVerdict } from "../game/targetForecast";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useHold } from "../game/useHold";
import type { CutOpen } from "./CutSheets";
import { LineIcon } from "./LineIcon";
import "./CutTable.css";

type Sort = "trip" | "guard";

/**
 * La carte en tableau (prototype v3), ouverte d'un appui long sur votre cellule : toutes les
 * cibles qu'on peut viser, triées par trajet ou par garde, chacune avec sa couleur doublée de
 * l'icône de son camp et ce que donnerait toute votre armée, en icônes (ADR 0143) ; les mots sont
 * dits à voix haute. Toucher une ligne ouvre sa fiche. Le même appui
 * long sur le titre rend la coupe.
 */
export function CutTable(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly show: CutShow;
  readonly onOpen: (open: CutOpen) => void;
  readonly onMenu: (trigger: HTMLElement) => void;
}) {
  const { state, lang } = props;
  const t = translate.bind(null, lang);
  const [sort, setSort] = useState<Sort>("trip");
  const hold = useHold(props.onMenu);
  const trips = cutTrips(state);
  const rows = cutTargets(state, props.show, TABLE_LIMITS);
  if (sort === "guard") rows.sort((a, b) => tableGuard(state, a) - tableGuard(state, b));
  return (
    <section className="cut-table" aria-label={t("cut.toTable")} data-testid="cut-table">
      <div className="cut-table-head">
        <button
          type="button"
          className="glyph-button cut-round"
          aria-label={t("cut.toCut")}
          aria-haspopup="menu"
          data-testid="cut-table-back"
          {...hold}
          onClick={(event) => {
            props.onMenu(event.currentTarget);
          }}
        >
          <LineIcon name="map" />
        </button>
        <div className="cut-sort" role="group" aria-label={t("cut.sort")}>
          {(["trip", "guard"] as const).map((key) => (
            <button
              key={key}
              type="button"
              className={`glyph-button${sort === key ? " is-on" : ""}`}
              aria-label={t(`cut.sort.${key}`)}
              aria-pressed={sort === key}
              onClick={() => {
                noteGesture("cutTableSort");
                setSort(key);
              }}
            >
              <LineIcon name={key === "trip" ? "route" : "defense"} />
            </button>
          ))}
        </div>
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
                onClick={() => {
                  noteGesture("cutTableTarget");
                  props.onOpen({ type: "target", id: target.id });
                }}
              >
                <img src={target.art} alt="" draggable={false} />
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
