import type { TextKey } from "@o27/data";
import { useRef } from "react";
import { waitingLabel } from "../game/tabs";
import type { Rubric, Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Glyph } from "./Glyph";
import { rubricGlyph } from "../game/glyphs";
import { useRoom } from "../game/useRoom";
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
}

/**
 * Les rubriques d'un onglet, fixes sous la barre des compteurs : une rangée encadrée, la rubrique
 * ouverte à l'encre (charte, § 6, « Onglets »). Au même pixel et à la même largeur sur toutes les
 * pages, carte comprise (ADR 0130). Chacune a son icône gravée, sans texte (ADR 0089) : un appui
 * long montre son nom, les lecteurs d'écran le disent toujours. Une seule rubrique : pas de rangée.
 */
export function RubricBar(props: Props) {
  if (props.rubrics.length < 2) return null;
  return <RubricRow {...props} />;
}

/** La rangée elle-même : sa hauteur mesurée écarte la page d'autant (`--rubrics-room`). */
function RubricRow({ lang, rubrics, current, waiting, names, ocean, onPick }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const { bind, bubble } = useNameBubble();
  const row = useRef<HTMLDivElement>(null);
  useRoom(row, "--rubrics-room");
  return (
    <div
      ref={row}
      className="rubrics"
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
