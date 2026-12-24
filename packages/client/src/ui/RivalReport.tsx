import type { ReactNode } from "react";
import type { SeenFact } from "../game/spyText";
import { FactView } from "./FactView";

export function RivalReport(props: {
  readonly facts: readonly SeenFact[];
  readonly level: number;
  readonly children: ReactNode;
}) {
  if (props.facts.length === 0) return null;
  return (
    <div className="send-report" data-testid="rival-report" data-level={props.level}>
      {props.facts.map((fact) => (
        <FactView key={fact.kind} fact={fact} testId={`rival-seen-${fact.kind}`} />
      ))}
      {props.children}
    </div>
  );
}
