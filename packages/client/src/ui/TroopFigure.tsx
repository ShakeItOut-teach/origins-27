import type { PlayerState } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { ResourceId } from "@o27/data";
import { STAT_GLYPHS } from "../game/glyphsTroopStats";
import type { StatGlyphName } from "../game/glyphsTroopStats";
import { wholeLack } from "../game/missing";
import { fillText, formatAmount, formatShort, translate } from "../game/text";
import type { Lang } from "../game/text";
import { Glyph } from "./Glyph";
import { ResourceIcon } from "./icons";

/** Un signe gravé du Centrosome, à 20 px, la taille d'un signe posé devant un chiffre (G-05). */
export function StatGlyph({ name }: { readonly name: StatGlyphName }) {
  const glyph = STAT_GLYPHS[name];
  return (
    <span className="stat-glyph" aria-hidden="true">
      <Glyph name={glyph.name} layers={glyph.layers} />
    </span>
  );
}

/**
 * Un chiffre et son signe, sans mot (ADR 0131). L'ensemble est une image nommée (F-11) : le
 * lecteur d'écran dit « Attaque : 4 », d'une seule clé à trou (F-07).
 */
export function TroopFigure(props: {
  readonly glyph: StatGlyphName;
  readonly value: string;
  readonly voice: string;
  readonly testId?: string;
}) {
  return (
    <span className="troop-figure" role="img" aria-label={props.voice} data-testid={props.testId}>
      <StatGlyph name={props.glyph} />
      {props.value}
    </span>
  );
}

/**
 * Un prix, ressource par ressource, chacune son signe et son chiffre ; celle qui manque est en
 * garance (G-20). Chacune est dite à voix haute avec le nom de sa ressource.
 */
export function TroopCost(props: {
  readonly state: PlayerState;
  readonly cost: Readonly<Record<ResourceId, number>>;
  readonly lang: Lang;
  readonly testId: string;
}) {
  const { state, cost, lang } = props;
  const paid = RESOURCE_IDS.filter((id) => cost[id] > 0);
  return (
    <span className="troop-cost">
      {paid.map((id) => {
        const missing = state.resources[id] < cost[id];
        return (
          <span
            key={id}
            className={`troop-figure${missing ? " is-missing" : ""}`}
            role="img"
            aria-label={fillText(translate(lang, missing ? "missing.amount" : "fact.amount"), {
              what: translate(lang, `resource.${id}`),
              n: formatAmount(wholeLack(cost[id]), lang),
            })}
            data-testid={`${props.testId}-${id}`}
            data-missing={missing ? "" : undefined}
          >
            <ResourceIcon id={id} />
            {formatShort(wholeLack(cost[id]), lang)}
          </span>
        );
      })}
    </span>
  );
}
