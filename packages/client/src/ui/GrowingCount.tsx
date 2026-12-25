import { centrosomeText } from "../game/centrosomeText";
import { fillText, formatCount, formatShortCount } from "../game/text";
import type { Lang } from "../game/text";

interface Props {
  readonly lang: Lang;
  readonly growing: number;
  readonly beside?: string;
  readonly className?: string;
  readonly testId?: string;
}

const ROOM = 5;

export function GrowingCount({ lang, growing, beside, className = "", testId }: Props) {
  if (growing <= 0) return null;
  const coming = formatShortCount(growing, lang);
  const fits = beside === undefined || beside.length + coming.length <= ROOM;
  return (
    <span
      className={`${className} troop-growing`.trim()}
      role="img"
      aria-label={fillText(centrosomeText(lang, "centro.voice.growing"), {
        n: formatCount(growing, lang),
      })}
      data-testid={testId}
    >
      {fillText(centrosomeText(lang, "centro.lot.add"), { n: fits ? coming : "" })}
    </span>
  );
}
