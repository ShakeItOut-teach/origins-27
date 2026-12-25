import { centrosomeText } from "../game/centrosomeText";
import type { PageTextKey } from "../game/centrosomeText";
import { fillText, formatCount, formatShortCount } from "../game/text";
import type { Lang } from "../game/text";

interface Props {
  readonly lang: Lang;
  readonly owned: number;
  readonly growing: number;
}

export function TroopCount({ lang, owned, growing }: Props) {
  const say = (key: PageTextKey, n: number): string =>
    fillText(centrosomeText(lang, key), { n: formatCount(n, lang) });
  const [here, coming] = [formatShortCount(owned, lang), formatShortCount(growing, lang)];
  return (
    <>
      <span
        className="army-count"
        role="img"
        aria-label={say("centro.voice.owned", owned)}
        data-none={owned === 0 ? "" : undefined}
        data-long={here.length > 4 ? "" : undefined}
      >
        {here}
      </span>
      {growing > 0 && (
        <span
          className="army-growing troop-growing"
          role="img"
          aria-label={say("centro.voice.growing", growing)}
        >
          {here.length + coming.length > 5
            ? "+"
            : fillText(centrosomeText(lang, "centro.lot.add"), { n: coming })}
        </span>
      )}
    </>
  );
}
