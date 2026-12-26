import { centrosomeText } from "../game/centrosomeText";
import type { PageTextKey } from "../game/centrosomeText";
import { fillText, formatCount, formatShortCount } from "../game/text";
import type { Lang } from "../game/text";
import { GrowingCount } from "./GrowingCount";

interface Props {
  readonly lang: Lang;
  readonly said: PageTextKey;
  readonly owned: number;
  readonly growing: number;
}

export function TroopCount({ lang, said, owned, growing }: Props) {
  const here = formatShortCount(owned, lang);
  return (
    <>
      <span
        className="army-count"
        role="img"
        aria-label={fillText(centrosomeText(lang, said), {
          n: formatCount(owned, lang),
        })}
        data-none={owned === 0 ? "" : undefined}
        data-long={here.length > 4 ? "" : undefined}
      >
        {here}
      </span>
      <GrowingCount {...{ lang, growing }} beside={here} className="army-growing" />
    </>
  );
}
