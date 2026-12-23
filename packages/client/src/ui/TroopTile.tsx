import { MICRO } from "@o27/core";
import type { TextKey, TroopId } from "@o27/data";
import { keepKeyboard } from "../game/keyboardRoom";
import type { Alive } from "../game/livingTroops";
import { fillText, formatCount, formatShort, translate } from "../game/text";
import type { Lang } from "../game/text";
import { TroopIcon } from "./icons";

interface Props {
  readonly lang: Lang;
  readonly troop: TroopId;
  readonly owned: number;
  readonly growing: number;
  readonly picked: boolean;
  readonly alive: Alive;
  readonly onPick: () => void;
}

export function TroopTile({ lang, troop, owned, growing, picked, alive, onPick }: Props) {
  const count = formatShort(owned * MICRO, lang);
  const more = formatCount(growing, lang);
  const say = (key: TextKey, n: string): string => fillText(translate(lang, key), { n });
  return (
    <li>
      <button
        type="button"
        className={`troop-tile${owned > 0 ? "" : " is-none"}`}
        aria-pressed={picked}
        data-testid={`troop-pick-${troop}`}
        onMouseDown={keepKeyboard}
        onClick={onPick}
      >
        <span className="troop-tile-head">
          <TroopIcon id={troop} size={32} alive={alive} />
          {owned > 0 && (
            <strong
              className="troop-tile-count"
              role="img"
              aria-label={say("centro.voice.owned", formatCount(owned, lang))}
              data-long={count.length > 3 ? "" : undefined}
              data-testid={`troop-${troop}`}
            >
              {count}
            </strong>
          )}
        </span>
        <span className="troop-tile-name">{translate(lang, `troop.${troop}.name`)}</span>
        {growing > 0 && (
          <span
            className="troop-tile-growing"
            role="img"
            aria-label={say("centro.voice.growing", more)}
          >
            {say("centro.lot.add", formatShort(growing * MICRO, lang))}
          </span>
        )}
      </button>
    </li>
  );
}
