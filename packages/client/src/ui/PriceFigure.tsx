import type { ResourceId } from "@o27/data";
import { amountLabel } from "../game/cellFacts";
import { formatAmount, formatDuration, formatShort } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";
import { LineIcon } from "./LineIcon";

export function PriceFigure(props: {
  readonly lang: Lang;
  readonly id: ResourceId;
  readonly amount: number;
  readonly missing: boolean;
  readonly className: string;
  readonly testId: string | undefined;
  readonly brief?: boolean;
}) {
  const { lang, id, amount, missing } = props;
  return (
    <span
      className={`${props.className}${missing ? " is-missing" : ""}`}
      role="img"
      aria-label={amountLabel(lang, id, amount, missing ? "missing.amount" : "fact.amount")}
      data-testid={props.testId}
      data-missing={missing ? "" : undefined}
    >
      <ResourceIcon id={id} />
      {(props.brief === true ? formatShort : formatAmount)(amount, lang)}
    </span>
  );
}

export function TimeFigure(props: {
  readonly lang: Lang;
  readonly when: number | string;
  readonly label: string;
  readonly className: string;
  readonly testId?: string | undefined;
}) {
  const { lang, when } = props;
  const lasts = typeof when === "number";
  return (
    <span
      className={props.className}
      data-testid={props.testId}
      role="img"
      aria-label={props.label}
    >
      <LineIcon name={lasts ? "time" : "clock"} size={20} />
      {lasts ? formatDuration(when, lang) : when}
    </span>
  );
}
