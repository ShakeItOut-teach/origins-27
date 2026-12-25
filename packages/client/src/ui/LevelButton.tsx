import type { PlayerState } from "@o27/core";
import { MICRO } from "@o27/core";
import type { ResourceId } from "@o27/data";
import type { MouseEvent, ReactNode } from "react";
import { amountLabel, doneAtFact, durationFact } from "../game/cellFacts";
import { followApexRace } from "../game/landRank";
import type { LevelOffer, LevelOrder, LevelRunning, LevelStep } from "../game/levelButton";
import { useLevelPaths } from "../game/levelWays";
import { useOpenOrganelle } from "../game/organelleOpener";
import { shownResources } from "../game/priceIcons";
import { fillText, formatDuration, formatShort, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import "./LevelButton.css";

interface FigureProps {
  readonly label: string;
  readonly testId?: string;
  readonly className?: string;
  readonly children: ReactNode;
}

function Figure({ label, testId, className = "", children }: FigureProps) {
  return (
    <span
      className={`level-figure ${className}`}
      role="img"
      aria-label={label}
      data-testid={testId}
    >
      {children}
    </span>
  );
}

interface AmountProps {
  readonly id: ResourceId;
  readonly amount: number;
  readonly lang: Lang;
  readonly testId: string;
  readonly missing: boolean;
}

function Amount({ id, amount, lang, testId, missing }: AmountProps) {
  return (
    <Figure
      label={amountLabel(lang, id, amount)}
      testId={`${testId}-${id}`}
      className={missing ? "is-missing" : ""}
    >
      <ResourceIcon id={id} />
      {formatShort(amount, lang)}
    </Figure>
  );
}

interface TimeProps {
  readonly ms: number;
  readonly label: string;
  readonly lang: Lang;
  readonly testId: string;
}

function Time({ ms, label, lang, testId }: TimeProps) {
  return (
    <Figure label={label} testId={testId} className="is-soft">
      <LineIcon name="time" size={20} />
      {formatDuration(ms, lang)}
    </Figure>
  );
}

function Lacking({ offer, lang }: { readonly offer: LevelOffer; readonly lang: Lang }) {
  const { waitMs } = offer;
  return (
    <span className="level-row" data-testid="missing-brief">
      {offer.lacks.map(({ resource, missing }) => (
        <Amount
          key={resource}
          {...{ lang, id: resource, testId: "missing", missing: true }}
          amount={Math.ceil(missing / MICRO) * MICRO}
        />
      ))}
      {waitMs !== null && (
        <Time
          {...{ ms: waitMs, lang, testId: "missing-wait" }}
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
          <Amount
            key={id}
            {...{ id, lang, amount: cost[id], testId: "sheet-cost" }}
            missing={state.resources[id] < cost[id]}
          />
        ))}
      </span>
      {offer.lacks.length > 0 ? (
        <Lacking {...{ offer, lang }} />
      ) : (
        <Time
          {...{ ms: durationMs, lang, testId: "sheet-cost-time" }}
          label={durationFact(lang, durationMs).label}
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
}) {
  const { state, lang, offer, onAct } = props;
  return (
    <button
      type="button"
      className="button button-quiet level-button"
      disabled={offer.blocked}
      data-testid="sheet-action"
      data-enter={props.enter ? "" : undefined}
      onClick={(event: MouseEvent) => {
        if (event.detail < 2) onAct(offer.order);
      }}
    >
      <LineIcon name={offer.icon} />
      <span className="level-words">
        <strong>{translate(lang, offer.verb)}</strong>
        {offer.lacks.length > 0 && <small>{translate(lang, "missing.title")}</small>}
      </span>
      <Price {...{ state, offer, lang }} />
    </button>
  );
}

function PathButton(props: {
  readonly lang: Lang;
  readonly text: string;
  readonly testId: string;
  readonly onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="button button-quiet level-button is-shut"
      data-testid={props.testId}
      onClick={props.onClick}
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
  if (step.kind === "offer")
    return <ActButton {...{ state, lang, onAct }} offer={step} enter={props.enter === true} />;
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
        {...{ lang, testId: "land-rank-go", text: translate(lang, "level.landFirst") }}
        onClick={() => {
          followApexRace(go);
        }}
      />
    );
  const nucleus = translate(lang, "organelle.nucleus.name");
  return (
    <PathButton
      {...{ lang, testId: "sheet-open-nucleus" }}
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
  const end = doneAtFact(lang, running.endsAt, now);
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
        <Time
          {...{ ms: left, lang, testId: "sheet-building-left" }}
          label={fillText(translate(lang, "fact.building"), { d: formatDuration(left, lang) })}
        />
        <Figure label={end.label} className="is-soft">
          <LineIcon name="clock" size={20} />
          {end.parts[0]?.text}
        </Figure>
      </span>
    </div>
  );
}
