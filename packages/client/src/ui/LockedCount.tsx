import { fillText, formatCount, formatShortCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { OrganelleGlyph } from "./OrganelleGlyph";
import "./LockedCount.css";

const ROOM = 5;

export function LockedCount(props: {
  readonly lang: Lang;
  readonly locked: number;
  readonly beside?: number;
  readonly testId?: string;
}) {
  const { lang, locked, beside, testId } = props;
  if (locked <= 0) return null;
  const n = formatCount(locked, lang);
  const short = formatShortCount(locked, lang);
  const near = beside === undefined ? "" : formatShortCount(beside, lang);
  return (
    <span
      className="locked-count"
      role="img"
      aria-label={fillText(translate(lang, "splice.voice.locked"), { n })}
      data-testid={testId}
    >
      <OrganelleGlyph id="spliceosome" />
      {near.length + short.length <= ROOM && short}
    </span>
  );
}
