/**
 * Allié ou ennemi : l'icône gravée posée devant un nom (ADR 0121). L'ennemi porte la mire des
 * rivaux, l'allié la bannière de l'Alliance ; un neutre ne porte rien. Rien non plus tant que le
 * joueur n'a pas d'alliance (`relation` vaut alors `null`).
 */
import type { Relation } from "@o27/core";
import { ALLIANCE_GLYPH, rubricGlyph } from "../game/glyphs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Glyph } from "./Glyph";
import "./RelationMark.css";

const MARKS = {
  ally: { name: "rubric-alliance", layers: ALLIANCE_GLYPH },
  enemy: rubricGlyph("rivals"),
} as const;

export function RelationMark({
  relation,
  lang,
}: {
  readonly relation: Relation | null;
  readonly lang: Lang;
}) {
  if (relation === null || relation === "neutral") return null;
  const label = translate(lang, `relation.${relation}`);
  const glyph = MARKS[relation];
  return (
    <span
      className={`relation is-${relation}`}
      role="img"
      aria-label={label}
      title={label}
      data-relation={relation}
    >
      <Glyph name={glyph.name} layers={glyph.layers} />
    </span>
  );
}

const BOTH = ["ally", "enemy"] as const;

export function RelationLegend({
  lang,
  relations = BOTH,
}: {
  readonly lang: Lang;
  readonly relations?: readonly (keyof typeof MARKS)[];
}) {
  if (relations.length === 0) return null;
  return (
    <p className="relation-legend" data-testid="relation-legend">
      {relations.map((relation) => (
        <span key={relation}>
          <RelationMark relation={relation} lang={lang} />
          {translate(lang, `relation.${relation}.plural`)}
        </span>
      ))}
    </p>
  );
}
