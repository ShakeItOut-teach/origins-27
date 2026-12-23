import { badgeNumber } from "../game/tabs";
import type { Waiting } from "../game/tabs";
import "./WaitBadge.css";

interface Props {
  /** Ce qui attend ; rien, ou zéro : pas de pastille. */
  readonly waiting: Waiting | undefined;
  readonly on: "tab" | "page" | "slot" | "legend" | "rubric";
  readonly testId?: string;
}

export function WaitBadge({ waiting, on, testId }: Props) {
  if (waiting === undefined || waiting.count <= 0) return null;
  if (on !== "rubric" && waiting.tone === "reward") {
    return <span className={`wait-dot on-${on}`} aria-hidden="true" data-testid={testId} />;
  }
  return (
    <span
      className={`wait-badge is-${waiting.tone} on-${on}`}
      aria-hidden="true"
      data-testid={testId}
    >
      {badgeNumber(waiting.count)}
    </span>
  );
}
