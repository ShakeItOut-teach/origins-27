import type { PlayerState } from "@o27/core";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { OrganelleIcon } from "./icons";
import "./BuildQueue.css";

interface Props {
  readonly queue: PlayerState["buildQueue"];
  readonly lang: Lang;
  readonly onUnqueue: () => void;
}

/** La file des constructions qui attendent leur tour, sous la cellule. Rien si elle est vide. */
export function BuildQueue({ queue, lang, onUnqueue }: Props) {
  if (queue.length === 0) return null;
  return (
    <div className="build-queue" data-testid="build-queue">
      <span className="build-queue-label">{translate(lang, "queue.label")}</span>
      {queue.map((entry, index) => (
        <span key={index} className="build-queue-item">
          <OrganelleIcon id={entry.organelle} />
          {entry.toLevel}
        </span>
      ))}
      <button type="button" className="link-button" data-testid="unqueue" onClick={onUnqueue}>
        {translate(lang, "queue.remove")}
      </button>
    </div>
  );
}
