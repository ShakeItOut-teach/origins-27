import type { TextKey } from "@o27/data";
import { waitingLabel } from "../game/tabs";
import type { Rubric, Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { WaitBadge } from "./WaitBadge";
import "./RubricBar.css";

interface Props {
  readonly lang: Lang;
  readonly rubrics: readonly Rubric[];
  readonly current: Rubric;
  readonly waiting: Partial<Record<Rubric, Waiting>>;
  /** Le nom d'une rubrique quand il dépend de la partie (la goutte, puis l'océan). */
  readonly names?: Partial<Record<Rubric, string>>;
  readonly onPick: (rubric: Rubric) => void;
  /**
   * Posée en bas de l'écran, au-dessus de la barre des onglets : sur la carte, où l'océan prend
   * tout l'écran et cacherait une rangée en tête de page.
   */
  readonly docked?: boolean;
}

/**
 * Les rubriques d'un onglet, en tête de sa page : une rangée encadrée, la rubrique ouverte à
 * l'encre (charte, § 6, « Onglets »). Au téléphone, au-delà de quatre, elles passent sur deux
 * rangées plutôt que de déborder. Une seule rubrique : pas de rangée.
 */
export function RubricBar({ lang, rubrics, current, waiting, names, onPick, docked }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  if (rubrics.length < 2) return null;
  return (
    <div
      className={`rubrics${rubrics.length > 4 ? " is-many" : ""}${docked === true ? " is-docked" : ""}`}
      role="tablist"
      aria-label={t("tabs.rubrics")}
      data-testid="rubrics"
    >
      {rubrics.map((rubric) => {
        const name = names?.[rubric] ?? t(`rub.${rubric}`);
        const wait = waiting[rubric];
        return (
          <button
            key={rubric}
            type="button"
            role="tab"
            aria-selected={rubric === current}
            aria-label={waitingLabel(lang, name, wait)}
            className={`rubric${rubric === current ? " is-on" : ""}`}
            data-testid={`rubric-${rubric}`}
            data-page-tab=""
            onClick={() => {
              onPick(rubric);
            }}
          >
            {name}
            <WaitBadge waiting={wait} on="rubric" />
          </button>
        );
      })}
    </div>
  );
}
