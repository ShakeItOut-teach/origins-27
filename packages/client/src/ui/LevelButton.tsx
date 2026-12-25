import type { PlayerState } from "@o27/core";
import { useRef } from "react";
import type { MouseEvent } from "react";
import { amountLabel, durationFact } from "../game/cellFacts";
import { doneAtText } from "../game/doneAt";
import { isTooSoon } from "../game/doubleSend";
import { followApexRace } from "../game/landRank";
import type { LevelOffer, LevelOrder, LevelRunning, LevelStep } from "../game/levelButton";
import { useLevelPaths } from "../game/levelWays";
import { wholeLack } from "../game/missing";
import { useOpenOrganelle } from "../game/organelleOpener";
import { shownResources } from "../game/priceIcons";
import { fillText, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { PriceFigure, TimeFigure } from "./PriceFigure";
import "./LevelButton.css";

type Fresh = (event: MouseEvent) => boolean;

function Lacking({ offer, lang }: { readonly offer: LevelOffer; readonly lang: Lang }) {
  const { waitMs } = offer;
  return (
    <span className="level-row level-lacking" data-testid="missing-brief">
      {offer.lacks.map(({ resource, missing }) => {
        const amount = wholeLack(missing);
        return (
          <PriceFigure
            key={resource}
            {...{ lang, amount, id: resource, missing: true, brief: true }}
            className="level-figure"
            testId={`missing-${resource}`}
            label={amountLabel(lang, resource, amount, "missing.amount")}
          />
        );
      })}
      {waitMs !== null && (
        <TimeFigure
          {...{ lang, when: waitMs, className: "level-figure is-soft", testId: "missing-wait" }}
          label={fillText(translate(lang, "missing.wait"), { t: formatDuration(waitMs, lang) })}
        />
      )}
    </span>
  );
}

function Price(props: {
  readonly state: PlayerState;
  readonly offer: LevelOffer;
  readonly lang: Lang;
}) {
  const { state, offer, lang } = props;
  const { cost, durationMs } = offer;
  return (
    <span className="level-side">
      <span className="level-row">
        {shownResources(cost, true).map((id) => (
          <PriceFigure
            key={id}
            {...{ id, lang, amount: cost[id], brief: true, className: "level-figure" }}
            missing={state.resources[id] < cost[id]}
            testId={`sheet-cost-${id}`}
          />
        ))}
      </span>
      {offer.lacks.length > 0 ? (
        <Lacking {...{ offer, lang }} />
      ) : (
        <TimeFigure
          {...{ lang, when: durationMs, className: "level-figure is-soft" }}
          label={durationFact(lang, durationMs).label}
          testId="sheet-cost-time"
        />
      )}
    </span>
  );
}

function ActButton(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly offer: LevelOffer;
  readonly enter: boolean;
  readonly onAct: (order: LevelOrder) => void;
  readonly isFresh: Fresh;
}) {
  const { state, lang, offer, onAct, isFresh } = props;
  return (
    <button
      type="button"
      className="button button-quiet level-button"
      disabled={offer.blocked}
      data-testid="sheet-action"
      data-enter={props.enter ? "" : undefined}
      onClick={(event) => {
        if (isFresh(event)) onAct(offer.order);
      }}
    >
      <LineIcon name={offer.icon} />
      <span className="level-words">
        <strong>{translate(lang, offer.verb)}</strong>
        {offer.lacks.length > 0 && (
          <small aria-hidden="true">{translate(lang, "missing.title")}</small>
        )}
      </span>
      <Price {...{ state, offer, lang }} />
    </button>
  );
}

function PathButton(props: {
  readonly lang: Lang;
  readonly text: string;
  readonly testId: string;
  readonly isFresh: Fresh;
  readonly onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="button button-quiet level-button is-shut"
      data-testid={props.testId}
      onClick={(event) => {
        if (props.isFresh(event)) props.onClick();
      }}
    >
      <LineIcon name="levelUp" />
      <span className="level-words">
        <strong>{translate(props.lang, "action.upgrade")}</strong>
      </span>
      <span className="level-side level-path">
        <LineIcon name="lock" size={20} />
        {props.text}
        <LineIcon name="next" size={20} />
      </span>
    </button>
  );
}

export function LevelButton(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly step: LevelStep;
  readonly enter?: boolean;
  readonly onAct: (order: LevelOrder) => void;
}) {
  const { state, lang, step, onAct } = props;
  const open = useOpenOrganelle();
  const { go } = useLevelPaths();
  const last = useRef<number | null>(null);
  const isFresh: Fresh = ({ detail, timeStamp }) => {
    if (detail === 0) return true;
    if (detail > 1 || isTooSoon(last.current, timeStamp)) return false;
    last.current = timeStamp;
    return true;
  };
  if (step.kind === "offer")
    return (
      <ActButton {...{ state, lang, onAct, isFresh }} offer={step} enter={props.enter === true} />
    );
  if (step.kind === "top")
    return (
      <p className="level-button is-top" data-testid="sheet-maxed">
        <LineIcon name="done" />
        <strong>{translate(lang, "level.top")}</strong>
      </p>
    );
  if (step.kind === "land")
    return (
      <PathButton
        {...{ lang, isFresh, testId: "land-rank-go", text: translate(lang, "level.landFirst") }}
        onClick={() => {
          followApexRace(go);
        }}
      />
    );
  const nucleus = translate(lang, "organelle.nucleus.name");
  return (
    <PathButton
      {...{ lang, isFresh, testId: "sheet-open-nucleus" }}
      text={fillText(translate(lang, "level.nucleusFirst"), { o: nucleus, n: step.level })}
      onClick={() => {
        open("nucleus");
      }}
    />
  );
}

export function LevelProgress(props: {
  readonly running: LevelRunning;
  readonly now: number;
  readonly lang: Lang;
}) {
  const { running, now, lang } = props;
  const left = running.endsAt - now;
  const end = doneAtText(running.endsAt, now, lang);
  return (
    <div className="level-button is-running" data-testid="sheet-building">
      <span
        className="level-gauge"
        style={{ width: `${String(running.done * 100)}%` }}
        aria-hidden="true"
      />
      <LineIcon name="levelUp" />
      <strong className="level-words">
        {fillText(translate(lang, "level.toward"), { n: running.toLevel })}
      </strong>
      <span className="level-side">
        <TimeFigure
          {...{ lang, when: left, className: "level-figure", testId: "sheet-building-left" }}
          label={fillText(translate(lang, "fact.building"), { d: formatDuration(left, lang) })}
        />
        <TimeFigure
          {...{ lang, when: end, className: "level-figure" }}
          label={fillText(translate(lang, "fact.doneAt"), { at: end })}
        />
      </span>
    </div>
  );
}
