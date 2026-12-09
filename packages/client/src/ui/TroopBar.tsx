import { maxTrainable, trainingCost, troopUnlocked } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useState } from "react";
import { BALANCE, TRAIN_COUNT_MAX, TROOP_ROLE_KEYS } from "@o27/data";
import type { Order, TextKey, TroopId } from "@o27/data";
import { shortfalls } from "../game/missing";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { CostLine } from "./CostLine";
import { MissingHint } from "./MissingHint";
import { TroopIcon } from "./icons";
import { TrainingNote } from "./TrainingNote";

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
 * ce qui manque, « Naître » et « Max ». Fermée, elle dit comment l'ouvrir et y mène.
 */
export function TroopBar({ state, lang, troop, onOrder, onGenes }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [typed, setTyped] = useState("");
  const data = BALANCE.troops[troop];
  const name = t(`troop.${troop}.name`);
  const role = TROOP_ROLE_KEYS[troop];
  const chosen = /^\d{1,7}$/.test(typed) ? Number(typed) : 0;
  const cost = trainingCost(troop, Math.max(1, chosen));
  const most = maxTrainable(state, troop);
  const off = state.training !== null;
  const unlocked = troopUnlocked(state, troop);
  const train = (count: number): void => {
    onOrder({ type: "trainTroop", troop, count });
  };
  return (
    <div className="troop-bar" data-testid="troop-bar">
      <p className="troop-bar-name">
        <TroopIcon id={troop} />
        <strong>{name}</strong>
        {unlocked && (
          <CostLine state={state} cost={cost} lang={lang} paidOnly testId="troop-cost" />
        )}
        {role !== null && <small>{t(role)}</small>}
      </p>
      <TrainingNote state={state} lang={lang} onOrder={onOrder} />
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
          <MissingHint state={state} cost={cost} lang={lang} brief />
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
                disabled={off}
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
                  off ||
                  chosen < 1 ||
                  chosen > TRAIN_COUNT_MAX ||
                  shortfalls(state, cost).length > 0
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
              disabled={off || most < 1}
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
