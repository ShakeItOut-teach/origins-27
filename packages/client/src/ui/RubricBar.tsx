import type { TextKey } from "@o27/data";
import { waitingLabel } from "../game/tabs";
import type { Rubric, Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Glyph } from "./Glyph";
import { rubricGlyph } from "../game/glyphs";
import { useNameBubble } from "./NameBubble";
import { WaitBadge } from "./WaitBadge";
import "./RubricBar.css";

interface Props {
  readonly lang: Lang;
  readonly rubrics: readonly Rubric[];
  readonly current: Rubric;
  readonly waiting: Partial<Record<Rubric, Waiting>>;
  /** Le nom d'une rubrique quand il dépend de la partie (la goutte, puis l'océan). */
  readonly names?: Partial<Record<Rubric, string>>;
  /** La goutte est devenue l'océan : son icône aussi. */
  readonly ocean?: boolean;
  readonly onPick: (rubric: Rubric) => void;
  /**
   * Posée en bas de l'écran, au-dessus de la barre des onglets : sur la carte, où l'océan prend
   * tout l'écran et cacherait une rangée en tête de page.
   */
  readonly docked?: boolean;
}

/**
 * Les rubriques d'un onglet, en tête de sa page : une rangée encadrée, la rubrique ouverte à
 * l'encre (charte, § 6, « Onglets »). Chacune a son icône gravée, sans texte (ADR 0089) : un
 * appui long montre son nom, les lecteurs d'écran le disent toujours. Une seule rubrique : pas
 * de rangée.
 */
export function RubricBar({
  lang,
  rubrics,
  current,
  waiting,
  names,
  ocean,
  onPick,
  docked,
}: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const { bind, bubble } = useNameBubble();
  if (rubrics.length < 2) return null;
  return (
    <div
      className={`rubrics${docked === true ? " is-docked" : ""}`}
      role="tablist"
      aria-label={t("tabs.rubrics")}
      data-testid="rubrics"
    >
      {rubrics.map((rubric) => {
        const name = names?.[rubric] ?? t(`rub.${rubric}`);
        const wait = waiting[rubric];
        const glyph = rubricGlyph(rubric, ocean === true);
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
            {...bind(name)}
          >
            <span className="rubric-glyph">
              <Glyph name={glyph.name} layers={glyph.layers} />
            </span>
            <WaitBadge waiting={wait} on="rubric" />
          </button>
        );
      })}
      {bubble}
    </div>
  );
}
