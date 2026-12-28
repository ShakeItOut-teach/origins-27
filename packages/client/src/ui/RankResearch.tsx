import type { PlayerState } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import { useId, useRef, useState } from "react";
import { canResearch, rankStep, runningWhen, troopsOfRank } from "../game/rankResearch";
import type { RankStep } from "../game/rankResearch";
import { isTooSoon } from "../game/doubleSend";
import { useFocusBack } from "../game/focusBack";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { BoostTools } from "./BoostTools";
import { CostLine } from "./CostLine";
import { TroopIcon } from "./icons";
import { MissingHint } from "./MissingHint";
import { RankNeeds } from "./RankNeeds";
import { StorageHint } from "./StorageHint";
import "./RankResearch.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => boolean | undefined;
  readonly onOpenStore: () => void;
}

type Offer = Extract<RankStep, { readonly kind: "offer" }>;

interface OfferProps extends Omit<Props, "onOrder"> {
  readonly step: Offer;
  readonly onStart: (at: number) => void;
}

/**
 * Le niveau des cellules filles sur son étiquette, à la couleur de ce niveau, comme au coin de
 * chaque cellule fille (ADR 0107) : des teintes claires, le chiffre
 * toujours sombre (`--on-light`). Le chiffre double la couleur (G-57).
 */
function LevelTag({ level }: { readonly level: number }) {
  return <span className={`rank-research-tag is-rank-${String(level)}`}>{level}</span>;
}

/** Un texte à trou `{n}` dont le trou devient l'étiquette du niveau. */
function withTag(text: string, level: number) {
  const [before = "", after = ""] = text.split("{n}");
  return (
    <>
      {before}
      <LevelTag level={level} />
      {after}
    </>
  );
}

/** Le rang suivant : les cellules qu'il ouvre, ce qui manque, son prix, sa durée et le bouton. */
function RankOffer({ state, lang, step, onStart, onOpenStore }: OfferProps) {
  const t = (key: TextKey): string => translate(lang, key);
  const { offer } = step;
  const [before = "", after = ""] = t("ranks.opens").split("{list}");
  const free = offer.blocked === null;
  return (
    <div className="rank-research-next" data-testid="rank-next">
      <h4 className="rank-research-name">{withTag(t("ranks.next"), offer.rank)}</h4>
      <div className="rank-research-opens">
        {before}
        <ul className="rank-research-troops" role="list">
          {troopsOfRank(offer.rank).map((troop) => (
            <li key={troop} className="rank-research-troop">
              <TroopIcon id={troop} />
              {t(`troop.${troop}.name`)}
            </li>
          ))}
        </ul>
        {after}
      </div>
      <RankNeeds state={state} lang={lang} missing={offer.missing} />
      {free && (
        <StorageHint state={state} cost={offer.cost} lang={lang} onOpenStore={onOpenStore} />
      )}
      {free && <MissingHint state={state} cost={offer.cost} lang={lang} />}
      <div className="rank-research-act">
        <CostLine state={state} cost={offer.cost} lang={lang} durationMs={offer.durationMs} />
        <button
          type="button"
          className="button button-small button-quiet"
          disabled={!canResearch(step)}
          data-testid="rank-research-go"
          onClick={({ timeStamp }) => {
            onStart(timeStamp);
          }}
        >
          {fillText(t("ranks.action"), { n: offer.rank })}
        </button>
      </div>
    </div>
  );
}

export function RankResearch(props: Props) {
  const { state, lang, onOrder } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const titleId = useId();
  const step = rankStep(state);
  const [root, worked] = useFocusBack();
  const finished = useRef<number | null>(null);
  const [starts, setStarts] = useState(0);
  const start = (at: number): void => {
    const again = isTooSoon(finished.current, at);
    finished.current = again ? at : null;
    if (again || onOrder({ type: "researchRank" }) === false) return;
    setStarts((n) => n + 1);
    worked(true);
  };
  return (
    <section
      className="rank-research"
      data-testid="rank-research"
      aria-labelledby={titleId}
      ref={root}
      tabIndex={-1}
    >
      <h3 className="rank-research-title" id={titleId}>
        {t("ranks.title")}
      </h3>
      <p className="rank-research-line" data-testid="rank-acquired">
        {withTag(t("ranks.acquired"), state.troopRank)}
      </p>
      {step.kind === "all" && (
        <p className="rank-research-line" data-testid="rank-all">
          {t("ranks.all")}
        </p>
      )}
      {step.kind === "running" && (
        <p className="rank-research-line" data-testid="rank-running">
          {fillText(t("ranks.running"), { n: step.rank })}
          <span className="rank-research-timer">{runningWhen(step.endsAt, state.now, lang)}</span>
        </p>
      )}
      <BoostTools
        key={starts}
        {...{ state, lang }}
        target="rankResearch"
        onOrder={(order, at) => {
          const accepted = onOrder(order);
          finished.current = at ?? null;
          worked(true);
          return accepted;
        }}
      />
      {step.kind === "offer" && (
        <RankOffer {...{ state, lang, step }} onStart={start} onOpenStore={props.onOpenStore} />
      )}
    </section>
  );
}
