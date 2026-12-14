import type { PlayerState } from "@o27/core";
import { queueLines } from "../game/buildQueue";
import { formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";
import { OrganelleGlyph } from "./OrganelleGlyph";
import "./BuildQueue.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onUnqueue: () => void;
}

/**
 * La file des constructions, sous la cellule : chaque chantier qui attend son tour, dans
 * l'ordre, sur une page d'atlas, des lignes séparées d'un filet fin. L'organite et le niveau
 * visé, ce qu'il a coûté, sa durée et l'heure de fin prévue. Le dernier porte le bouton qui le retire. Rien si elle est vide.
 */
export function BuildQueue({ state, lang, onUnqueue }: Props) {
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
            <OrganelleGlyph id={line.organelle} />
            <span className="build-queue-what">
              <span className="build-queue-name">
                {line.name} <span className="build-queue-level">{line.level}</span>
              </span>
              <span className="build-queue-facts">
                {line.costs.map((cost) => (
                  <span key={cost.id} className="build-queue-cost">
                    <ResourceIcon id={cost.id} />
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

/** Le minuteur du chantier en cours, sous son emplacement : « 45 s », « 1 min 30 », « 20 h 12 ». */
export function SlotTimer({ ms, lang }: { readonly ms: number; readonly lang: Lang }) {
  return <span className="slot-timer">{formatDuration(ms, lang)}</span>;
}
