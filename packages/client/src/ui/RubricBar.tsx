import type { TextKey } from "@o27/data";
import { useRef } from "react";
import { addWaiting, barEntries, isAlliancePart, waitingLabel } from "../game/tabs";
import type { Rubric, Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Glyph } from "./Glyph";
import { ALLIANCE_GLYPH, rubricGlyph } from "../game/glyphs";
import type { Layer } from "../game/engrave";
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
 * Les six rubriques de l'alliance n'y font qu'un bouton ; ouvert, leur rangée passe dessous,
 * dans le même cadre (ADR 0134).
 */
export function RubricBar(props: Props) {
  if (props.rubrics.length < 2) return null;
  return <RubricRow {...props} />;
}

/** Une case de la rangée : son icône, sa pastille, son nom dit à voix haute. */
interface Case {
  readonly id: string;
  readonly name: string;
  readonly glyph: { readonly name: string; readonly layers: readonly Layer[] };
  readonly on: boolean;
  readonly wait: Waiting | undefined;
  readonly pick: () => void;
}

/** La rangée elle-même : sa hauteur mesurée écarte la page d'autant (`--rubrics-room`). */
function RubricRow({ lang, rubrics, current, waiting, names, ocean, onPick }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const { bind, bubble } = useNameBubble();
  const row = useRef<HTMLDivElement>(null);
  useRoom(row, "--rubrics-room");
  const one = (rubric: Rubric): Case => ({
    id: rubric,
    name: names?.[rubric] ?? t(`rub.${rubric}`),
    glyph: rubricGlyph(rubric, ocean === true),
    on: rubric === current,
    wait: waiting[rubric],
    pick: () => {
      onPick(rubric);
    },
  });
  const entries = barEntries(rubrics);
  const parts = entries.flatMap((entry) => (entry.kind === "alliance" ? entry.parts : []));
  const inAlliance = isAlliancePart(current);
  const cases = entries.map((entry): Case => {
    if (entry.kind === "rubric") return one(entry.rubric);
    return {
      id: "alliance",
      name: t("rub.alliance"),
      glyph: { name: "rubric-alliance", layers: ALLIANCE_GLYPH },
      on: inAlliance,
      wait: entry.parts.reduce<Waiting | undefined>(
        (sum, part) => addWaiting(sum, waiting[part]),
        undefined,
      ),
      pick: () => {
        if (!inAlliance && entry.parts[0] !== undefined) onPick(entry.parts[0]);
      },
    };
  });
  const button = (item: Case) => (
    <button
      key={item.id}
      type="button"
      role="tab"
      aria-selected={item.on}
      aria-label={waitingLabel(lang, item.name, item.wait)}
      className={`rubric${item.on ? " is-on" : ""}`}
      data-testid={`rubric-${item.id}`}
      data-page-tab=""
      onClick={item.pick}
      {...bind(item.name)}
    >
      <span className="rubric-glyph">
        <Glyph name={item.glyph.name} layers={item.glyph.layers} />
      </span>
      <WaitBadge waiting={item.wait} on="rubric" />
    </button>
  );
  return (
    <div
      ref={row}
      className="rubrics"
      role="tablist"
      aria-label={t("tabs.rubrics")}
      data-testid="rubrics"
    >
      {cases.map(button)}
      {inAlliance && (
        <div className="rubrics-parts" role="group" aria-label={t("rub.alliance")}>
          {parts.map((part) => button(one(part)))}
        </div>
      )}
      {bubble}
    </div>
  );
}
