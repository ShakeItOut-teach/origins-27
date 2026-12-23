import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { birthLines } from "../game/centrosome";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { TroopIcon } from "./icons";
import { UndoButton } from "./UndoButton";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => void;
}

export function BirthQueue({ state, lang, onOrder }: Props) {
  const lines = birthLines(state, lang);
  if (lines.length === 0) return null;
  return (
    <section
      className="births"
      aria-label={translate(lang, "centro.born.title")}
      data-testid="training"
    >
      <ol className="birth-list">
        {lines.map((line, index) => {
          const n = formatCount(line.count, lang);
          const troop = translate(lang, `troop.${line.troop}.name`);
          return (
            <li
              key={index}
              aria-current={line.running ? "true" : undefined}
              data-testid={`birth-${String(index)}`}
            >
              <span
                className="birth-line"
                role="img"
                aria-label={fillText(translate(lang, "centro.born.voice"), {
                  ...line.holes,
                  n,
                  troop,
                })}
              >
                <TroopIcon id={line.troop} size={24} />
                <strong>{fillText(translate(lang, "centro.born.lot"), { n })}</strong>
                <LineIcon name={line.running ? "time" : "queue"} size={20} />
                <span className="birth-left">
                  {fillText(translate(lang, "centro.born.left"), line.holes)}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      <UndoButton state={state} lang={lang} target="training" onOrder={onOrder} />
    </section>
  );
}
