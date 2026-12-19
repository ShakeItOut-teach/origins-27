import type { PlayerState } from "@o27/core";
import { queueLines } from "../game/buildQueue";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { ResourceIcon } from "./icons";
import type { OrganelleGlyph } from "./OrganelleGlyph";
import "./BuildQueue.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onUnqueue: () => void;
  /**
   * Le pictogramme et le signe des ressources, passés par la Cellule : chargée à la demande, la file
   * n’importe rien de ce que le premier écran porte déjà (règle F-15).
   */
  readonly Glyph: typeof OrganelleGlyph;
  readonly Icon: typeof ResourceIcon;
}

/**
 * La file des constructions, sous la cellule : chaque chantier qui attend son tour, dans
 * l'ordre, sur une page d'atlas, des lignes séparées d'un filet fin. L'organite et le niveau
 * visé, ce qu'il a coûté, sa durée et l'heure de fin prévue. Le dernier porte le bouton qui le retire. Rien si elle est vide.
 */
export function BuildQueue({ state, lang, onUnqueue, Glyph, Icon }: Props) {
  const lines = queueLines(state, lang);
  if (lines.length === 0) return null;
  return (
    <section className="build-queue" data-testid="build-queue" aria-labelledby="build-queue-title">
      <h3 className="build-queue-title" id="build-queue-title">
        {translate(lang, "queue.label")}
      </h3>
      {/* role="list" : sans puces, Safari ne dit plus que c'est une liste. */}
      <ol className="build-queue-list" role="list">
        {lines.map((line) => (
          <li key={line.key} className="build-queue-line" data-testid="build-queue-line">
            <span className="build-queue-rank" aria-hidden="true">
              {line.rank}
            </span>
            <Glyph id={line.organelle} />
            <span className="build-queue-what">
              <span className="build-queue-name">
                {line.name} <span className="build-queue-level">{line.level}</span>
              </span>
              <span className="build-queue-facts">
                {line.costs.map((cost) => (
                  <span key={cost.id} className="build-queue-cost">
                    <Icon id={cost.id} />
                    {cost.amount}
                  </span>
                ))}
                <span className="build-queue-when">{line.when}</span>
              </span>
            </span>
            {line.removeLabel !== null && (
              <button
                type="button"
                className="build-queue-remove"
                aria-label={line.removeLabel}
                data-testid="unqueue"
                onClick={onUnqueue}
              >
                {translate(lang, "queue.remove")}
              </button>
            )}
          </li>
        ))}
      </ol>
      <p className="build-queue-note">{translate(lang, "queue.note")}</p>
    </section>
  );
}
