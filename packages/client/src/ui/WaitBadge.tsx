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
 * La pastille qui dit qu'une chose attend dans un onglet ou une rubrique (ADR 0062) : un
 * nombre, jamais la couleur seule. Garance pour une menace ou une tâche, gomme-gutte pour une
 * récompense. Elle ne se lit pas à voix haute : le nom de l'onglet le dit déjà.
 */
export function WaitBadge({ waiting, on, testId }: Props) {
  if (waiting === undefined || waiting.count <= 0) return null;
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
