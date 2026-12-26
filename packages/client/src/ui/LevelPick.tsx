import type { ArmyLevel } from "../game/army";
import { centrosomeText } from "../game/centrosomeText";
import type { PageTextKey } from "../game/centrosomeText";
import { keepKeyboard } from "../game/keyboardRoom";
import { fillText } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { LockedCount } from "./LockedCount";
import { RankTag } from "./RankTag";
import { TroopCount } from "./TroopCount";

interface Props {
  readonly lang: Lang;
  readonly level: ArmyLevel;
  readonly said: PageTextKey;
  readonly column: number;
  readonly picked: boolean;
  readonly onPick: () => void;
}

export function LevelPick({ lang, level, said, column, picked, onPick }: Props) {
  const { rank, owned, growing, locked, open } = level;
  const say = (key: PageTextKey): string => fillText(centrosomeText(lang, key), { n: rank });
  return (
    <button
      type="button"
      className="army-level"
      style={{ gridColumn: column }}
      aria-pressed={picked}
      aria-disabled={open ? undefined : "true"}
      data-closed={open ? undefined : ""}
      data-testid={`troop-pick-${level.troop}`}
      onMouseDown={keepKeyboard}
      onClick={onPick}
    >
      <RankTag
        rank={rank}
        voice={say(open ? "fact.level" : "centro.closed.voice")}
        text={say("closing.levelTag")}
      />
      <span className="army-level-count">
        {open ? (
          <TroopCount {...{ lang, said, owned, growing }} />
        ) : (
          <LineIcon name="lock" size={20} />
        )}
        <LockedCount {...{ lang, locked }} beside={owned + growing} />
      </span>
    </button>
  );
}
