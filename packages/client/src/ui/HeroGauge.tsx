import type { GaugeFact } from "../game/heroGrowthFacts";
import { FactView } from "./FactView";
import "./HeroGrowth.css";

export function HeroBar(props: {
  readonly label: string;
  readonly now: number;
  readonly max: number;
}) {
  const { label, now, max } = props;
  return (
    <span
      className="hero-gauge"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(now, max)}
    >
      <span style={{ width: `${String(Math.min(100, (100 * now) / max))}%` }} />
    </span>
  );
}

export function HeroGauge(props: {
  readonly gauge: GaugeFact;
  readonly testId: string;
  readonly price?: boolean;
}) {
  const { fact, now, max } = props.gauge;
  return (
    <span
      className="hero-meter"
      data-testid={props.testId}
      data-missing={props.price && now < max ? true : undefined}
    >
      <HeroBar label={fact.label} now={now} max={max} />
      <span aria-hidden="true">
        <FactView fact={fact} />
      </span>
    </span>
  );
}
