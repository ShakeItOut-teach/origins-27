import type { TextKey } from "@o27/data";
import { fillText, formatCount, formatShortCount, translate } from "../game/text";
import type { Lang } from "../game/text";

interface Props {
  readonly lang: Lang;
  readonly owned: number;
  readonly growing: number;
}

export function TroopCount({ lang, owned, growing }: Props) {
  const say = (key: TextKey, n: number): string =>
    fillText(translate(lang, key), { n: formatCount(n, lang) });
  const [here, coming] = [formatShortCount(owned, lang), formatShortCount(growing, lang)];
  return (
    <>
      <span
        className="army-count"
        role="img"
        aria-label={say("centro.voice.owned", owned)}
        data-none={owned === 0 ? "" : undefined}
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
            : fillText(translate(lang, "centro.lot.add"), { n: coming })}
        </span>
      )}
    </>
  );
}
