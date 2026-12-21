import { badgeNumber } from "../game/tabs";
import type { Waiting } from "../game/tabs";
import "./WaitBadge.css";

interface Props {
  /** Ce qui attend ; rien, ou zéro : pas de pastille. */
  readonly waiting: Waiting | undefined;
  /** Sur un onglet de la barre, ou sur une rubrique. */
  readonly on: "tab" | "rubric";
  readonly testId?: string;
}

/**
 * La pastille qui dit qu'une chose attend dans un onglet ou une rubrique (ADR 0062, ADR 0138) :
 * un rond corail avec son nombre pour une menace ou une tâche, un rond or pour une récompense ; sur
 * un onglet, la récompense est le point or, sans nombre ; sur une rubrique, son nombre suit un
 * point (WaitBadge.css). Jamais la couleur seule : la forme change partout (G-57), et le nom de
 * l'onglet dit le nombre à voix haute, « à prendre » pour une récompense (waitingLabel).
 */
export function WaitBadge({ waiting, on, testId }: Props) {
  if (waiting === undefined || waiting.count <= 0) return null;
  if (on === "tab" && waiting.tone === "reward") {
    return <span className="wait-dot" aria-hidden="true" data-testid={testId} />;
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
