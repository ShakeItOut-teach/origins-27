import { formatCount } from "../game/text";
import type { Lang } from "../game/text";
import "./CountDot.css";

interface Props {
  /** Rien à compter : pas de point. */
  readonly count: number | undefined;
  readonly lang: Lang;
  readonly testId: string;
}

/**
 * Un point rouge garance qui compte ce qui reste à regarder, dans une entrée de menu (tâche
 * R-142c2). Il ne se lit pas à voix haute : le nom du bouton le dit déjà.
 */
export function CountDot({ count, lang, testId }: Props) {
  if (count === undefined) return null;
  return (
    <span className="count-dot" aria-hidden="true" data-testid={testId}>
      {formatCount(count, lang)}
    </span>
  );
}
