import { genesMissing, trainingCost, troopUnlocked } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, STRONG_AGAINST } from "@o27/data";
import type { Order, TextKey, TroopId } from "@o27/data";
import { shortfalls } from "../game/missing";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { CostLine } from "./CostLine";
import { PreyIcon, TroopIcon } from "./icons";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly troop: TroopId;
  readonly picked: boolean;
  readonly onPick: () => void;
  readonly onOrder: (order: Order) => void;
}

/**
 * Une ligne du Centrosome : qui est la cellule fille, ce qu'elle coûte, combien on en a, et
 * « +1 ». Toucher la ligne la choisit : ses autres boutons sont dans la barre du bas.
 */
export function TroopLine({ state, lang, troop, picked, onPick, onOrder }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const data = BALANCE.troops[troop];
  const strong = STRONG_AGAINST[troop];
  const locked = !troopUnlocked(state, troop);
  const name = t(`troop.${troop}.name`);
  const one = trainingCost(troop, 1);
  return (
    <li
      className={`troop-line${data.family !== null ? " is-rank2" : ""}${locked ? " is-locked" : ""}${picked ? " is-picked" : ""}`}
      data-testid={`troop-row-${troop}`}
    >
      <button
        type="button"
        className="troop-pick"
        aria-pressed={picked}
        data-testid={`troop-pick-${troop}`}
        onClick={onPick}
      >
        <TroopIcon id={troop} />
        <span className="troop-line-text">
          <span className="troop-line-name">
            {name}
            {strong !== null && (
              <small>
                <PreyIcon kind={strong} /> {t("troops.doubleHit")}
              </small>
            )}
          </span>
          {locked && data.family !== null ? (
            <small className="troop-line-lack">
              {t("state.geneMissing")
                .replace("{n}", String(genesMissing(state, troop)))
                .replace("{family}", t(`family.${data.family}.name`))}
            </small>
          ) : (
            <CostLine state={state} cost={one} lang={lang} paidOnly />
          )}
        </span>
        <span className="troop-count" data-testid={`troop-${troop}`}>
          {state.troops[troop]}
        </span>
      </button>
      {!locked && (
        <button
          type="button"
          className="step"
          aria-label={t("action.trainSome").replace("{n}", "1").replace("{name}", name)}
          disabled={state.training !== null || shortfalls(state, one).length > 0}
          data-testid={`train-${troop}`}
          onClick={() => {
            onOrder({ type: "trainTroop", troop, count: 1 });
          }}
        >
          {t("action.trainOne")}
        </button>
      )}
    </li>
  );
}
