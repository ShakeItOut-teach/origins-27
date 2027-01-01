import type { PlayerState } from "@o27/core";
import type { ResourceId } from "@o27/data";
import { lackReason, longestWait, shortfalls } from "../game/missing";
import { fillText, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";

interface Props {
  readonly state: PlayerState;
  readonly cost: Readonly<Record<ResourceId, number>>;
  readonly lang: Lang;
}

export function MissingHint({ state, cost, lang }: Props) {
  const lacks = shortfalls(state, cost);
  const wait = longestWait(lacks);
  const ways = lacks.flatMap((lack) => {
    const why = lackReason(state, lack, lang);
    return why === null ? [] : [{ id: lack.resource, why }];
  });
  if (wait === null && ways.length === 0) return null;
  return (
    <p className="missing-hint" data-testid="missing-hint">
      {ways.map(({ id, why }) => (
        <span key={id} className="missing-item" data-testid={`missing-${id}`}>
          <ResourceIcon id={id} />
          <small>{why}</small>
        </span>
      ))}
      {wait !== null && (
        <small data-testid="missing-wait">
          {fillText(translate(lang, "missing.wait"), { t: formatDuration(wait, lang) })}
        </small>
      )}
    </p>
  );
}
