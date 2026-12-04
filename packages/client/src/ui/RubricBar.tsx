import type { TextKey } from "@o27/data";
import type { Rubric, Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";

interface Props {
  readonly lang: Lang;
  readonly rubrics: readonly Rubric[];
  readonly current: Rubric;
  readonly waiting: Partial<Record<Rubric, Waiting>>;
  /** Le nom d'une rubrique quand il dépend de la partie (la goutte, puis l'océan). */
  readonly names?: Partial<Record<Rubric, string>>;
  readonly onPick: (rubric: Rubric) => void;
}

/**
 * Les rubriques d'un onglet, en tête de sa page : une rangée encadrée, la rubrique ouverte à
 * l'encre (charte, § 6, « Onglets »). Au téléphone, au-delà de quatre, elles passent sur deux
 * rangées plutôt que de déborder. Une seule rubrique : pas de rangée.
 */
export function RubricBar({ lang, rubrics, current, waiting, names, onPick }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  if (rubrics.length < 2) return null;
  return (
    <div
      className={`rubrics${rubrics.length > 4 ? " is-many" : ""}`}
      role="tablist"
      aria-label={t("tabs.rubrics")}
      data-testid="rubrics"
    >
      {rubrics.map((rubric) => {
        const name = names?.[rubric] ?? t(`rub.${rubric}`);
        const wait = waiting[rubric];
        const count = wait !== undefined && wait.count > 0 ? wait.count : 0;
        return (
          <button
            key={rubric}
            type="button"
            role="tab"
            aria-selected={rubric === current}
            aria-label={
              count > 0 ? `${name}, ${t("tabs.waiting").replace("{n}", String(count))}` : undefined
            }
            className={`rubric${rubric === current ? " is-on" : ""}`}
            data-testid={`rubric-${rubric}`}
            onClick={() => {
              onPick(rubric);
            }}
          >
            {name}
            {count > 0 && wait !== undefined && (
              <span className={`tabbar-badge is-${wait.tone}`} aria-hidden="true">
                {Math.min(count, 99)}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
