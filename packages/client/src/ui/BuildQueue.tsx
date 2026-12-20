import type { PlayerState } from "@o27/core";
import { queueLines } from "../game/buildQueue";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { LineIcon } from "./LineIcon";
import "./BuildQueue.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onUnqueue: () => void;
}

/**
 * La file des constructions, sous la cellule, en icônes et en chiffres (G-60) : l'icône de la file
 * pour titre, puis chaque chantier qui attend son tour, dans l'ordre, des lignes séparées d'un filet
 * fin. L'organite et le niveau visé, ce qu'il a coûté, sa durée et l'heure de fin prévue ; chaque
 * fait dit sa phrase aux lecteurs d'écran. Le dernier porte le bouton icône qui le retire ; ce que
 * cela fait, la légende du « ? » le dit. Rien si elle est vide.
 */
export function BuildQueue({ state, lang, onUnqueue }: Props) {
  const lines = queueLines(state, lang);
  if (lines.length === 0) return null;
  return (
    <section
      className="build-queue"
      data-testid="build-queue"
      aria-label={translate(lang, "queue.label")}
    >
      <LineIcon name="queue" className="build-queue-title" />
      {/* role="list" : sans puces, Safari ne dit plus que c'est une liste. */}
      <ol className="build-queue-list" role="list">
        {lines.map((line) => (
          <li key={line.key} className="build-queue-line" data-testid="build-queue-line">
            <span className="build-queue-rank" aria-hidden="true">
              {line.rank}
            </span>
            <span className="build-queue-facts">
              <FactView fact={line.what} />
              {line.costs.map((cost) => (
                <FactView key={cost.label} fact={cost} />
              ))}
              <FactView fact={line.when[0]} className="is-soft" />
              <FactView fact={line.when[1]} className="is-soft" />
            </span>
            {line.removeLabel !== null && (
              <button
                type="button"
                className="glyph-button build-queue-remove"
                aria-label={line.removeLabel}
                data-testid="unqueue"
                onClick={onUnqueue}
              >
                <LineIcon name="remove" />
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
