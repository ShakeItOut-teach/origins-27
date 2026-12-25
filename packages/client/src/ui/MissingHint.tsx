import { MICRO } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { ResourceId, TextKey } from "@o27/data";
import { lackReason, longestWait, shortfalls } from "../game/missing";
import { formatAmount, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";

interface Props {
  readonly state: PlayerState;
  readonly cost: Readonly<Record<ResourceId, number>>;
  readonly lang: Lang;
  readonly brief?: boolean;
}

/**
 * Sous un prix que le joueur ne peut pas encore payer : ce qui manque, et comment l'avoir.
 * Un bouton grisé ne dit jamais seul pourquoi on ne peut pas.
 */
export function MissingHint({ state, cost, lang, brief = false }: Props) {
  const lacks = shortfalls(state, cost);
  if (lacks.length === 0) return null;
  const t = (key: TextKey): string => translate(lang, key);
  const wait = longestWait(lacks);
  return (
    <p className="missing-hint" data-testid={brief ? "missing-brief" : "missing-hint"}>
      <span>{t("missing.title")}</span>
      {lacks.map((lack) => {
        const why = brief ? null : lackReason(state, lack, lang);
        return (
          <span
            key={lack.resource}
            className="missing-item"
            data-testid={`missing-${lack.resource}`}
          >
            <span className="cost is-missing">
              <ResourceIcon id={lack.resource} />
              {formatAmount(Math.ceil(lack.missing / MICRO) * MICRO, lang)}
            </span>
            {why !== null && <small>{why}</small>}
          </span>
        );
      })}
      {!brief && wait !== null && (
        <small data-testid="missing-wait">
          {t("missing.wait").replace("{t}", formatDuration(wait, lang))}
        </small>
      )}
    </p>
  );
}
