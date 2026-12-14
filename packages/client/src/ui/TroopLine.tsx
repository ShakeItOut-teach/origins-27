import { genesMissing, trainingCost, trainingRefusal, troopUnlocked } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, STRONG_AGAINST } from "@o27/data";
import type { Order, TextKey, TroopId } from "@o27/data";
import { geneMissingText, sendBirths, strongLabel } from "../game/centrosome";
import type { Alive } from "../game/livingTroops";
import { formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { CostLine } from "./CostLine";
import { PreyIcon, TroopIcon } from "./icons";
import { TroopStats } from "./TroopStats";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly troop: TroopId;
  readonly picked: boolean;
  /** Sa vie à l'écran (ADR 0107) : immobile, un battement, ou la nage de celle qu'on a choisie. */
  readonly alive: Alive;
  readonly onPick: () => void;
  readonly onOrder: (order: Order) => void;
}

/**
 * Une ligne du Centrosome : qui est la cellule fille, contre quoi elle frappe double (en mots),
 * ce qu'elle coûte, combien on en a, et « +1 », qui s'ajoute à la file même si une autre naît
 * déjà (ADR 0096). Toucher la ligne la choisit : sa fiche s'ouvre dessous, ses autres boutons
 * sont dans la barre du bas.
 */
export function TroopLine({ state, lang, troop, picked, alive, onPick, onOrder }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const data = BALANCE.troops[troop];
  const strong = STRONG_AGAINST[troop];
  const locked = !troopUnlocked(state, troop);
  const name = t(`troop.${troop}.name`);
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
        <TroopIcon id={troop} size={24} alive={alive} />
        <span className="troop-line-text">
          <span className="troop-line-name">{name}</span>
          {strong !== null && (
            <small className="troop-line-strong" data-testid={`troop-strong-${troop}`}>
              <PreyIcon kind={strong} /> {strongLabel(strong, lang)}
            </small>
          )}
          {locked && data.family !== null ? (
            <small className="troop-line-lack">
              {geneMissingText(genesMissing(state, troop), data.family, lang)}
            </small>
          ) : (
            <CostLine state={state} cost={trainingCost(troop, 1)} lang={lang} paidOnly />
          )}
        </span>
        <span className="troop-count" data-testid={`troop-${troop}`}>
          {formatCount(state.troops[troop], lang)}
        </span>
      </button>
      {!locked && (
        <button
          type="button"
          className="step"
          aria-label={t("action.trainSome").replace("{n}", "1").replace("{name}", name)}
          disabled={trainingRefusal(state, troop, 1) !== null}
          data-testid={`train-${troop}`}
          onClick={() => {
            sendBirths(state, troop, 1, onOrder);
          }}
        >
          {t("action.trainOne")}
        </button>
      )}
      {picked && <TroopStats state={state} lang={lang} troop={troop} />}
    </li>
  );
}
