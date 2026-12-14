import { birthQueueHasRoom } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { birthLines } from "../game/centrosome";
import { fillText } from "../game/researchTree";
import { formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { TroopIcon } from "./icons";
import { UndoButton } from "./UndoButton";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => void;
}

/**
 * Ce qui naît (ADR 0096) : le lot en cours, puis ceux qui attendent, chacun avec le temps qui
 * reste et l'heure où sa dernière cellule naîtra. « Annuler » dans la minute (QV-12) reprend les
 * dernières cellules ajoutées. Rien si rien ne naît.
 */
export function BirthQueue({ state, lang, onOrder }: Props) {
  const lines = birthLines(state, lang);
  if (lines.length === 0) return null;
  return (
    <section className="births" data-testid="training">
      <h3 className="troops-title">{translate(lang, "centro.born.title")}</h3>
      <ol className="birth-list">
        {lines.map((line, index) => (
          <li
            key={index}
            className={`birth-line${line.running ? " is-running" : ""}`}
            data-testid={`birth-${String(index)}`}
          >
            <TroopIcon id={line.troop} size={24} />
            <span className="birth-text">
              <span className="birth-name">
                {fillText(translate(lang, "centro.born.lot"), {
                  troop: translate(lang, `troop.${line.troop}.name`),
                  n: formatCount(line.count, lang),
                })}
                {line.running && <small>{translate(lang, "centro.born.now")}</small>}
              </span>
              <span className="birth-left">
                {fillText(translate(lang, "centro.born.left"), line.holes)}
              </span>
            </span>
          </li>
        ))}
      </ol>
      {!birthQueueHasRoom(state) && (
        <p className="births-full" data-testid="births-full">
          {fillText(translate(lang, "centro.born.full"), { n: lines.length - 1 })}
        </p>
      )}
      <UndoButton state={state} lang={lang} target="training" onOrder={onOrder} />
    </section>
  );
}
