import { trainingCost, trainingRefusal } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { STRONG_AGAINST, TROOP_ROLE_KEYS } from "@o27/data";
import type { Order, TextKey, TroopId } from "@o27/data";
import { birthUpkeepLine, strongLabel } from "../game/centrosome";
import { LOTS, lotCount, sendLot } from "../game/centrosomeView";
import type { Lot } from "../game/centrosomeView";
import { fillText } from "../game/researchTree";
import { formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { MissingHint } from "./MissingHint";
import { PreyIcon, ResourceIcon, TroopIcon } from "./icons";
import { TroopCost } from "./TroopFigure";
import "./TroopBar.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly troop: TroopId;
  /** Le lot choisi : il reste le même d'une cellule fille à l'autre. */
  readonly lot: Lot;
  readonly onLot: (lot: Lot) => void;
  readonly onOrder: (order: Order) => void;
}

/**
 * En bas du Centrosome, collée : la cellule fille choisie (ADR 0131). Son nom, contre quelle
 * proie elle frappe plus fort et son rôle ; combien en faire naître (+1, +10, +100, Max) ; le
 * prix du lot et ce qu'il ajoute à l'entretien (la famine si la production ne suit plus,
 * ADR 0103) ; « Naître × n ». Éteint, le bouton dit dessous ce qui manque pour ce lot. Une
 * naissance en cours ne l'éteint pas : le lot s'ajoute à la file (ADR 0096).
 */
export function TroopBar({ state, lang, troop, lot, onLot, onOrder }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const count = lotCount(state, troop, lot);
  const cost = trainingCost(troop, count);
  const upkeep = birthUpkeepLine(state, troop, count, lang);
  const refusal = trainingRefusal(state, troop, count);
  const strong = STRONG_AGAINST[troop];
  const role = TROOP_ROLE_KEYS[troop];
  const shown = formatCount(count, lang);
  return (
    <div className="troop-bar" data-testid="troop-bar">
      <p className="troop-bar-name">
        <TroopIcon id={troop} size={32} />
        <strong>{t(`troop.${troop}.name`)}</strong>
        {strong !== null && (
          <small data-testid={`troop-strong-${troop}`}>
            <PreyIcon kind={strong} />
            {strongLabel(strong, lang)}
          </small>
        )}
        {role !== null && <small>{t(role)}</small>}
      </p>
      <span className="troop-lots" role="group" aria-label={t("centro.lots")}>
        {LOTS.map((each) => (
          <button
            key={each}
            type="button"
            className="troop-lot"
            aria-pressed={each === lot}
            aria-label={
              each === "max"
                ? fillText(t("centro.lot.maxVoice"), {
                    n: formatCount(lotCount(state, troop, each), lang),
                  })
                : fillText(t("centro.lot.voice"), { n: each })
            }
            data-testid={`lot-${String(each)}`}
            onClick={() => {
              onLot(each);
            }}
          >
            {each === "max" ? t("centro.lot.max") : fillText(t("centro.lot.add"), { n: each })}
          </button>
        ))}
      </span>
      <p className="troop-bar-price">
        <TroopCost state={state} cost={cost} lang={lang} testId="troop-cost" />
        <span
          className="troop-bar-upkeep"
          role="img"
          aria-label={fillText(t("centro.voice.upkeep"), { n: upkeep.text })}
          data-testid="troop-upkeep"
        >
          <LineIcon name="upkeep" size={20} />
          <strong>
            <ResourceIcon id="sugar" />
            {upkeep.text}
          </strong>
        </span>
      </p>
      <button
        type="button"
        className="button troop-bar-go"
        disabled={refusal !== null}
        data-testid={`train-${troop}`}
        onClick={() => {
          sendLot(state, troop, lot, onOrder);
        }}
      >
        {fillText(t("centro.lot.go"), { n: shown })}
      </button>
      <MissingHint state={state} cost={cost} lang={lang} brief />
      {refusal === "busy" && (
        <p className="troop-bar-full" data-testid="troop-bar-full">
          {fillText(t("centro.born.full"), { n: state.trainingQueue.length })}
        </p>
      )}
      {upkeep.outruns && (
        <p className="troop-bar-outruns" data-testid="troop-outruns">
          {t("centro.upkeepOutruns")}
        </p>
      )}
    </div>
  );
}
