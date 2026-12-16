import type { GeneRowOffer, PlayerState } from "@o27/core";
import type { MutationId, TextKey } from "@o27/data";
import { useState } from "react";
import {
  discardedCount,
  pickMoreText,
  rowAffordable,
  swapPicks,
  takeLabel,
} from "../game/geneGrid";
import { noteGesture } from "../game/gestures";
import { fillText } from "../game/researchTree";
import { formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { CostLine } from "./CostLine";
import { MissingBuildings } from "./MissingBuildings";
import { MissingHint } from "./MissingHint";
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
  /** Collé en bas de l'écran, au-dessus des onglets : le bouton se voit sans défiler (ADR 0085). */
  readonly docked?: boolean;
}

/**
 * Sous les gènes d'une ligne : croiser les traits, le prix, puis « Prendre ces 2 gènes », qui
 * ouvre la confirmation en deux temps (règle F-13) : le choix est définitif, les autres gènes de
 * la ligne seront écartés. Un bouton éteint dit ce qui manque (G-13) : un gène à toucher, le
 * Plasmide (ADR 0104), le prix.
 */
export function GeneRowTake(props: Props) {
  const { state, lang, offer, picks, onPicks, onTake, docked = false } = props;
  const frame = docked ? "gene-take is-docked" : "gene-take";
  const t = (key: TextKey): string => translate(lang, key);
  const [sure, setSure] = useState(false);
  const left = offer.take - picks.length;
  const ready = left <= 0 && offer.blocked === null && rowAffordable(state, offer);
  const price = (
    <CostLine state={state} cost={offer.price} lang={lang} paidOnly testId="genes-price" />
  );

  if (sure && ready) {
    return (
      <div className={`${frame} is-sure`} data-testid="genes-sure">
        <p className="gene-take-title">{t("genes.confirm.title")}</p>
        <p>{fillText(t("genes.confirm.text"), { n: formatCount(discardedCount(offer), lang) })}</p>
        {price}
        <div className="gene-take-buttons">
          <button
            type="button"
            className="button button-danger"
            data-testid="mutation-confirm"
            onClick={() => {
              setSure(false);
              onTake(picks);
            }}
          >
            {t("genes.confirm.go")}
          </button>
          <button
            type="button"
            className="button button-quiet"
            data-testid="genes-back"
            onClick={() => {
              setSure(false);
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
    <div className={frame} data-testid="genes-take">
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
      {offer.blocked === "needsOrganelle" && (
        <MissingBuildings lang={lang} missing={offer.missing} />
      )}
      {more !== null && (
        <p className="gene-take-more" data-testid="genes-pick-more">
          {more}
        </p>
      )}
      <MissingHint state={state} cost={offer.price} lang={lang} brief />
      {price}
      <button
        type="button"
        className="button"
        disabled={!ready}
        data-testid="mutation-take"
        data-enter=""
        onClick={() => {
          noteGesture("geneRowConfirm");
          setSure(true);
        }}
      >
        {takeLabel(offer.take, lang)}
      </button>
    </div>
  );
}
