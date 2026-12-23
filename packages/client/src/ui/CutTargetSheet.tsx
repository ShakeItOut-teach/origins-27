import { predatorOffer, preyOffer, sortieTo } from "@o27/core";
import type { PlayerState, Predator } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import { placeLine } from "../game/coords";
import { predatorKeys, targetName } from "../game/cutTargets";
import type { CutTarget } from "../game/cutTargets";
import { fillText, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { DepositSheet } from "./DepositSheet";
import { PlaceSheet } from "./PlaceSheet";
import { PreySheet } from "./PreySheet";
import { RivalSheet } from "./RivalSheet";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly target: CutTarget;
  readonly onClose: () => void;
  readonly onOrder: (order: Order) => boolean;
}

/**
 * La fiche d'une cible de la coupe, selon sa sorte. Une sortie acceptée vers un lieu ou une proie
 * ferme la fiche : on voit alors le groupe partir sur la coupe.
 */
export function CutTargetSheet({ state, lang, target, onClose, onOrder }: Props) {
  const leave = (order: Order): boolean => {
    const sent = onOrder(order);
    if (sent) onClose();
    return sent;
  };
  switch (target.kind) {
    case "place":
      return (
        <PlaceSheet
          state={state}
          lang={lang}
          place={target.place}
          onClose={onClose}
          onOrder={leave}
        />
      );
    case "prey":
      return (
        <PreySheet
          state={state}
          lang={lang}
          target={target.prey}
          offer={preyOffer(target.prey, state)}
          title={targetName(target, lang)}
          order={(party) => ({ type: "sendHunt", prey: target.prey.id, party })}
          onClose={onClose}
          onOrder={leave}
        />
      );
    case "predator":
      return (
        <PredatorSheet
          {...{ state, lang, onClose }}
          predator={target.predator}
          restingMs={target.restingMs}
          onOrder={leave}
        />
      );
    case "rival":
      return (
        <RivalSheet
          state={state}
          rival={target.rival}
          lang={lang}
          onClose={onClose}
          onOrder={onOrder}
        />
      );
    case "deposit":
      return (
        <DepositSheet
          state={state}
          deposit={target.deposit}
          lang={lang}
          onClose={onClose}
          onOrder={leave}
        />
      );
  }
}

function PredatorSheet(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly predator: Predator;
  /** Le temps de repos qui reste : la cible de la coupe le sait déjà, la fiche ne le recalcule pas. */
  readonly restingMs: number;
  readonly onClose: () => void;
  readonly onOrder: (order: Order) => boolean;
}) {
  const { state, lang, predator, restingMs } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const keys = predatorKeys(predator.level);
  return (
    <PreySheet
      state={state}
      lang={lang}
      target={predator}
      offer={predatorOffer(state, predator, state.now)}
      title={fillText(t("cut.predatorTitle"), { n: t(keys.name), l: String(predator.level + 1) })}
      name={t(keys.name)}
      level={predator.level + 1}
      note={fillText(t("cut.predatorNote"), {
        t: t(keys.text),
        w: placeLine(lang, predator, predator.zone),
      })}
      closed={
        restingMs > 0 && sortieTo(state, predator.id) === null
          ? fillText(t("state.predatorGoneFor"), { t: formatDuration(restingMs, lang) })
          : null
      }
      order={(party) => ({ type: "huntPredator", predator: predator.id, party })}
      onClose={props.onClose}
      onOrder={props.onOrder}
    />
  );
}
