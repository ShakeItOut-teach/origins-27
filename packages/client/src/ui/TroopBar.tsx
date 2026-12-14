import { maxTrainable, trainingCost, trainingRefusal, troopUnlocked } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useState } from "react";
import { BALANCE, TRAIN_COUNT_MAX, TROOP_ROLE_KEYS } from "@o27/data";
import type { Order, TextKey, TroopId } from "@o27/data";
import { birthUpkeepLine, sendBirths } from "../game/centrosome";
import { fillText } from "../game/researchTree";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { CostLine } from "./CostLine";
import { MissingHint } from "./MissingHint";
import { ResourceIcon, TroopIcon } from "./icons";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly troop: TroopId;
  readonly onOrder: (order: Order) => void;
  /** Ouvre l'onglet Évoluer, à la rubrique des gènes : là où l'on ouvre une cellule fille. */
  readonly onGenes: () => void;
}

/**
 * En bas du Centrosome, collée : la cellule fille choisie. Le nombre qu'on écrit et son prix,
 * ce qu'elles ajoutent à l'entretien (et la famine, si la production ne suit plus, ADR 0103),
 * ce qui manque, « Naître » et « Max ». Une naissance en cours ne les éteint pas : le lot
 * s'ajoute à la file (ADR 0096) ; une file pleine le dit à côté. Fermée, elle dit comment
 * l'ouvrir et y mène.
 */
export function TroopBar({ state, lang, troop, onOrder, onGenes }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [typed, setTyped] = useState("");
  const data = BALANCE.troops[troop];
  const name = t(`troop.${troop}.name`);
  const role = TROOP_ROLE_KEYS[troop];
  const chosen = /^\d{1,7}$/.test(typed) ? Number(typed) : 0;
  const cost = trainingCost(troop, Math.max(1, chosen));
  const upkeep = birthUpkeepLine(state, troop, Math.max(1, chosen), lang);
  const most = maxTrainable(state, troop);
  const unlocked = troopUnlocked(state, troop);
  const full = trainingRefusal(state, troop, 1) === "busy";
  const train = (count: number): void => {
    sendBirths(state, troop, count, onOrder);
  };
  return (
    <div className="troop-bar" data-testid="troop-bar">
      <p className="troop-bar-name">
        <TroopIcon id={troop} size={32} />
        <strong>{name}</strong>
        {unlocked && (
          <CostLine state={state} cost={cost} lang={lang} paidOnly testId="troop-cost" />
        )}
        {role !== null && <small>{t(role)}</small>}
      </p>
      {!unlocked && data.family !== null ? (
        <p className="troop-how" data-testid="troop-how">
          {t("state.geneHow").replace("{family}", t(`family.${data.family}.name`))}
          <button
            type="button"
            className="link-button"
            data-testid={`troop-genes-${troop}`}
            onClick={onGenes}
          >
            {t("research.seeGenes")} →
          </button>
        </p>
      ) : (
        <>
          <p className="troop-bar-upkeep" data-testid="troop-upkeep">
            {t("label.upkeep")}
            <strong>
              <ResourceIcon id="sugar" />
              {upkeep.text}
            </strong>
          </p>
          {upkeep.outruns && (
            <p className="troop-bar-outruns" data-testid="troop-outruns">
              {t("centro.upkeepOutruns")}
            </p>
          )}
          <MissingHint state={state} cost={cost} lang={lang} brief />
          {full && (
            <p className="troop-bar-full" data-testid="troop-bar-full">
              {fillText(t("centro.born.full"), { n: state.trainingQueue.length })}
            </p>
          )}
          <span className="troop-bar-buttons">
            <span className="train-count">
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={7}
                className="train-count-field"
                aria-label={t("action.trainCountOf").replace("{name}", name)}
                placeholder={t("action.trainCountShort")}
                value={typed}
                data-testid={`train-${troop}-count`}
                onChange={(event) => {
                  setTyped(event.target.value.replace(/\D/g, "").slice(0, 7));
                }}
              />
              <button
                type="button"
                className="step"
                aria-label={t("action.trainSome")
                  .replace("{n}", String(chosen))
                  .replace("{name}", name)}
                disabled={
                  chosen < 1 ||
                  chosen > TRAIN_COUNT_MAX ||
                  trainingRefusal(state, troop, chosen) !== null
                }
                data-testid={`train-${troop}-chosen`}
                onClick={() => {
                  train(chosen);
                  setTyped("");
                }}
              >
                {t("action.trainGo")}
              </button>
            </span>
            <button
              type="button"
              className="step"
              aria-label={t("action.trainSome")
                .replace("{n}", String(most))
                .replace("{name}", name)}
              disabled={most < 1 || trainingRefusal(state, troop, most) !== null}
              data-testid={`train-${troop}-max`}
              onClick={() => {
                train(most);
              }}
            >
              {t("action.trainMax").replace("{n}", String(most))}
            </button>
          </span>
        </>
      )}
    </div>
  );
}
