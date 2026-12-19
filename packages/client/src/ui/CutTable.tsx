import type { PlayerState } from "@o27/core";
import { useState } from "react";
import { cutTargets, targetName, TABLE_LIMITS } from "../game/cutTargets";
import type { CutShow } from "../game/cutTargets";
import { targetLine } from "../game/cutText";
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
 * cibles qu'on peut viser, triées par trajet ou par garde, chacune avec sa couleur doublée d'un
 * mot et ce que donnerait toute votre armée. Toucher une ligne ouvre sa fiche. Le même appui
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
    <div className="cut-table" data-testid="cut-table">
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
        <h2>{t("cut.toTable")}</h2>
        <div className="cut-sort" role="group" aria-label={t("cut.sort")}>
          {(["trip", "guard"] as const).map((key) => (
            <button
              key={key}
              type="button"
              className={`button-quiet button${sort === key ? " is-on" : ""}`}
              aria-pressed={sort === key}
              onClick={() => {
                setSort(key);
              }}
            >
              <LineIcon name={key === "trip" ? "route" : "guard"} size={20} />
              {t(`cut.sort.${key}`)}
            </button>
          ))}
        </div>
      </div>
      <ul>
        {rows.map((target) => {
          const verdict = tableVerdict(state, target);
          const trip = trips.find((entry) => entry.target === target.id);
          return (
            <li key={target.id}>
              <button
                type="button"
                className={`cut-row is-${target.side}`}
                data-testid={`cut-row-${target.kind}`}
                onClick={() => {
                  props.onOpen({ type: "target", id: target.id });
                }}
              >
                <img src={target.art} alt="" draggable={false} />
                <span className="cut-row-name">
                  {targetName(target, lang)}
                  <small>
                    <i className={`cut-dot is-${target.side}`} aria-hidden="true" />
                    {t(`cut.side.${target.side}`)} · {targetLine(target, trip, lang)}
                  </small>
                </span>
                <span className={`cut-verdict is-${verdict}`}>{t(`cut.v.${verdict}`)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
