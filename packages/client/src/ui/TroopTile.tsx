import type { PlayerState } from "@o27/core";
import type { TroopId } from "@o27/data";
import { troopSheet } from "../game/centrosome";
import { showsDefense } from "../game/centrosomeView";
import type { Alive } from "../game/livingTroops";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { TroopIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import { TroopFigure } from "./TroopFigure";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly troop: TroopId;
  readonly owned: number;
  readonly growing: number;
  readonly picked: boolean;
  readonly alive: Alive;
  readonly onPick: () => void;
}

export function TroopTile({ state, lang, troop, owned, growing, picked, alive, onPick }: Props) {
  const sheet = troopSheet(state, troop);
  const attack = formatCount(sheet.attack, lang);
  const defense = formatCount(sheet.defense, lang);
  const count = formatCount(owned, lang);
  const say = (key: Parameters<typeof translate>[1], n: string): string =>
    fillText(translate(lang, key), { n });
  return (
    <li>
      <button
        type="button"
        className="troop-tile"
        aria-pressed={picked}
        data-testid={`troop-pick-${troop}`}
        onClick={onPick}
      >
        <span role="img" aria-label={translate(lang, `troop.${troop}.name`)}>
          <TroopIcon id={troop} size={32} alive={alive} />
        </span>
        <span className="troop-tile-figures">
          <span className="troop-tile-counts">
            {owned > 0 && (
              <strong
                className="troop-tile-count"
                role="img"
                aria-label={say("centro.voice.owned", count)}
                data-testid={`troop-${troop}`}
              >
                {count}
              </strong>
            )}
            {growing > 0 && (
              <span
                className="troop-figure troop-tile-growing"
                role="img"
                aria-label={say("centro.voice.growing", formatCount(growing, lang))}
              >
                <LineIcon name="time" size={20} />
                {fillText(translate(lang, "centro.lot.add"), { n: formatCount(growing, lang) })}
              </span>
            )}
          </span>
          <span className="troop-tile-worth">
            <TroopFigure glyph="attack" value={attack} voice={say("centro.voice.attack", attack)} />
            {showsDefense(state) && (
              <TroopFigure
                glyph="defense"
                value={defense}
                voice={say("centro.voice.defense", defense)}
              />
            )}
          </span>
        </span>
      </button>
    </li>
  );
}
