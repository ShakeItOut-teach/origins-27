import type { GeneRowOffer, PlayerState } from "@o27/core";
import type { MutationId, TextKey } from "@o27/data";
import { useId, useState } from "react";
import {
  discardedCount,
  pickMoreText,
  rowAffordable,
  swapPicks,
  takeLabel,
} from "../game/geneGrid";
import { useTakeFocus } from "../game/geneTakeFocus";
import { noteGesture } from "../game/gestures";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { CostLine } from "./CostLine";
import { MissingBuildings } from "./MissingBuildings";
import { MissingHint } from "./MissingHint";
import { WaitBadge } from "./WaitBadge";
import "../theme/buttons.css";
import "./GeneRowTake.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly offer: GeneRowOffer;
  /** Les gènes touchés, dans l'ordre des traits. */
  readonly picks: readonly MutationId[];
  readonly onPicks: (picks: readonly MutationId[]) => void;
  /** Prendre les gènes touchés, pour toujours. */
  readonly onTake: (picks: readonly MutationId[]) => void;
}

/**
 * Sous les gènes d'une ligne : croiser les traits, le prix, puis « Prendre ces 2 gènes », qui
 * ouvre la confirmation en deux temps (règle F-13) : le choix est définitif, les autres gènes de
 * la ligne seront écartés. Un bouton éteint dit ce qui manque (G-13) : un gène à toucher, le
 * Plasmide (ADR 0104), le prix.
 */
export function GeneRowTake(props: Props) {
  const { state, lang, offer, picks, onPicks, onTake } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const [sureFor, setSureFor] = useState<string | null>(null);
  const titleId = useId();
  const left = offer.take - picks.length;
  const payable = offer.blocked === null && rowAffordable(state, offer);
  const ready = left <= 0 && payable;
  const waiting = { count: payable ? 1 : 0, tone: "reward" } as const;
  const sure = ready && sureFor === picks.join();
  if (sureFor !== null && !sure) setSureFor(null);
  const buttons = useTakeFocus(sure ? "sure" : "take");
  const price = (
    <CostLine state={state} cost={offer.price} lang={lang} paidOnly testId="genes-price" />
  );

  if (sure) {
    return (
      <div
        className="gene-take is-sure"
        role="group"
        aria-labelledby={titleId}
        aria-describedby={`${titleId}-text`}
        data-testid="genes-sure"
      >
        <p className="gene-take-title" id={titleId}>
          {t("genes.confirm.title")}
        </p>
        <p id={`${titleId}-text`}>
          {fillText(t("genes.confirm.text"), { n: formatCount(discardedCount(offer), lang) })}
        </p>
        {price}
        <div className="gene-take-buttons">
          <button
            type="button"
            className="button button-danger"
            data-testid="mutation-confirm"
            onClick={() => {
              setSureFor(null);
              onTake(picks);
            }}
          >
            {t("genes.confirm.go")}
          </button>
          <button
            type="button"
            ref={buttons.sure}
            className="button button-quiet"
            data-testid="genes-back"
            onClick={() => {
              setSureFor(null);
            }}
          >
            {t("genes.confirm.back")}
          </button>
        </div>
      </div>
    );
  }

  const more = pickMoreText(left, lang);
  return (
    <div className="gene-take" data-testid="genes-take">
      {offer.blocked === "needsOrganelle" && (
        <MissingBuildings lang={lang} missing={offer.missing} />
      )}
      <MissingHint state={state} cost={offer.price} lang={lang} brief />
      <div className="gene-take-line">
        {picks.length > 1 && (
          <button
            type="button"
            className="button button-small button-quiet"
            data-testid="genes-swap"
            onClick={() => {
              noteGesture("geneTraitsSwap");
              onPicks(swapPicks(picks));
            }}
          >
            {t("genes.swap")}
          </button>
        )}
        {more !== null && (
          <p className="gene-take-more" data-testid="genes-pick-more">
            <WaitBadge waiting={waiting} on="line" testId="genes-pick-dot" /> {more}
          </p>
        )}
        {price}
      </div>
      <button
        ref={buttons.take}
        type="button"
        className="button"
        disabled={!ready}
        data-testid="mutation-take"
        onClick={() => {
          noteGesture("geneRowConfirm");
          setSureFor(picks.join());
        }}
      >
        {takeLabel(offer.take, lang)}
        {ready && <WaitBadge waiting={waiting} on="button" testId="mutation-take-dot" />}
      </button>
    </div>
  );
}
