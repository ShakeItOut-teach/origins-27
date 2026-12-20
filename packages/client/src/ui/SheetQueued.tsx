import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { queuedHereFact } from "../game/cellFacts";
import type { Lang } from "../game/text";
import { LineFact } from "./LineFact";

/** Dans la fiche, les niveaux de cet organite qui attendent dans la file (G-60) ; rien sinon. */
export function SheetQueued(props: {
  readonly state: PlayerState;
  readonly id: OrganelleId;
  readonly lang: Lang;
}) {
  const levels = props.state.buildQueue
    .filter((entry) => entry.organelle === props.id)
    .map((entry) => entry.toLevel);
  if (levels.length === 0) return null;
  return (
    <p className="sheet-note" data-testid="sheet-queued">
      <LineFact fact={queuedHereFact(props.lang, levels)} />
    </p>
  );
}
