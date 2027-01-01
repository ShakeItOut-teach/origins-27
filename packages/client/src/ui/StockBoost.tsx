import { allBoostsOpen, boostChoices, rankResearchOffer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { BoostTarget, Order, TextKey } from "@o27/data";
import { useId } from "react";
import { boostWork, useBoostRefused } from "../game/boostRefused";
import { useBoostTap } from "../game/boostTap";
import { boostWords } from "../game/boostWords";
import { formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import "./SheetFacts.css";

type StockTarget = Exclude<BoostTarget, "training">;

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly target: StockTarget;
  readonly onOrder: (order: Order) => boolean | undefined;
}

const WORDS = {
  construction: ["action.boostConstruction", "action.finishConstruction", "stock.constructionIdle"],
  research: ["action.boostResearch", "action.finishResearch", "stock.researchIdle"],
  rankResearch: ["action.boostRank", "action.finishRank", "stock.rankIdle"],
} as const satisfies Record<StockTarget, readonly TextKey[]>;

export function StockBoost({ state, lang, target, onOrder }: Props) {
  const [refused, answered] = useBoostRefused(target, boostWork(state, target));
  const tap = useBoostTap((order) => {
    answered(order, onOrder(order) !== false);
  });
  const why = useId();
  const told = refused !== null && (
    <p className="sheet-boost-refused" role="status" data-testid={`stock-refused-${target}`}>
      {translate(lang, refused)}
    </p>
  );
  const over = target === "rankResearch" && rankResearchOffer(state).blocked === "maxLevel";
  if (over || state.boostMs <= 0 || !allBoostsOpen(state.tier)) return told;
  const [speedUp, finish, idle] = WORDS[target];
  const [first, whole] = boostChoices(state, target);
  const waiting = state[target] === null;
  const left = (ms: number): string => ` · ${formatDuration(ms, lang)}`;
  return (
    <div className="stock-boost" role="group" aria-label={translate(lang, speedUp)}>
      <button
        type="button"
        className="button button-small button-quiet"
        data-testid={`stock-boost-${target}`}
        disabled={first === undefined}
        aria-describedby={waiting ? why : undefined}
        onClick={({ timeStamp }) => {
          if (first !== undefined) tap(first, timeStamp);
        }}
      >
        {translate(lang, first?.goal === "finish" ? finish : speedUp)}
        {first?.goal === "all" && left(first.savedMs)}
      </button>
      {whole !== undefined && (
        <button
          type="button"
          className="button button-small button-quiet"
          data-testid={`stock-boost-whole-${target}`}
          onClick={({ timeStamp }) => {
            tap(whole, timeStamp);
          }}
        >
          {boostWords(whole, lang)}
          {whole.goal === "finish" && left(whole.savedMs)}
        </button>
      )}
      {waiting && (
        <p className="sheet-note" id={why}>
          {translate(lang, idle)}
        </p>
      )}
      {told}
    </div>
  );
}
