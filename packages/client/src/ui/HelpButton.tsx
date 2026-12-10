import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { waitingLabel } from "../game/tabs";
import type { Waiting } from "../game/tabs";
import { ScreenGlyph } from "./ScreenGlyph";
import { WaitBadge } from "./WaitBadge";
import "./HelpButton.css";

/**
 * La bouée en haut de l'écran (ADR 0089 ; c'était un « ? ») : elle ouvre l'aide, et compte les
 * tutos qui restent à faire.
 */
export function HelpButton(props: {
  readonly lang: Lang;
  readonly waiting: Waiting;
  readonly onOpen: () => void;
}) {
  return (
    <button
      type="button"
      className="lang help-open"
      aria-label={waitingLabel(props.lang, translate(props.lang, "help.open"), props.waiting)}
      data-testid="help-open"
      onClick={props.onOpen}
    >
      <ScreenGlyph id="help" />
      <WaitBadge waiting={props.waiting} on="rubric" testId="help-badge" />
    </button>
  );
}
