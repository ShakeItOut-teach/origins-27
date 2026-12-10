import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { waitingLabel } from "../game/tabs";
import type { Waiting } from "../game/tabs";
import { GlyphButton } from "./GlyphButton";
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
  const name = translate(props.lang, "help.open");
  return (
    <GlyphButton
      glyph="help"
      name={name}
      voice={waitingLabel(props.lang, name, props.waiting)}
      className="lang help-open"
      testId="help-open"
      onClick={props.onOpen}
    >
      <WaitBadge waiting={props.waiting} on="rubric" testId="help-badge" />
    </GlyphButton>
  );
}
