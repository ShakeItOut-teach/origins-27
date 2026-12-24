import type { GaugeFact } from "../game/heroGrowthFacts";
import { FactView } from "./FactView";
import "./HeroGrowth.css";

export function HeroGauge(props: { readonly gauge: GaugeFact; readonly testId: string }) {
  const { fact, now, max } = props.gauge;
  const share = Math.min(100, (100 * now) / max);
  return (
    <span className={`hero-meter${now >= max ? " is-full" : ""}`} data-testid={props.testId}>
      <span
        className="hero-gauge"
        role="progressbar"
        aria-label={fact.label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.min(now, max)}
      >
        <span style={{ width: `${String(share)}%` }} />
      </span>
      <span aria-hidden="true">
        <FactView fact={fact} />
      </span>
    </span>
  );
}
