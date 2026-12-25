import type { ArmyLevel } from "../game/army";
import { centrosomeText } from "../game/centrosomeText";
import type { PageTextKey } from "../game/centrosomeText";
import { keepKeyboard } from "../game/keyboardRoom";
import { fillText } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { TroopCount } from "./TroopCount";

interface Props {
  readonly lang: Lang;
  readonly level: ArmyLevel;
  readonly column: number;
  readonly picked: boolean;
  readonly onPick: () => void;
}

export function LevelPick({ lang, level, column, picked, onPick }: Props) {
  const { rank, owned, growing, open } = level;
  const say = (key: PageTextKey): string => fillText(centrosomeText(lang, key), { n: rank });
  return (
    <button
      type="button"
      className="army-level"
      style={{ gridColumn: column }}
      aria-pressed={picked}
      data-closed={open ? undefined : ""}
      data-testid={`troop-pick-${level.troop}`}
      onMouseDown={keepKeyboard}
      onClick={onPick}
    >
      <span
        className={`troop-rank is-rank-${String(rank)}`}
        role="img"
        aria-label={say(open ? "fact.level" : "centro.closed.voice")}
      >
        {say("closing.levelTag")}
      </span>
      <span className="army-level-count">
        {open ? <TroopCount {...{ lang, owned, growing }} /> : <LineIcon name="lock" size={20} />}
      </span>
    </button>
  );
}
