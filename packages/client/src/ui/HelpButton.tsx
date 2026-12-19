import { helpLeft, helpWaiting } from "../game/help";
import { noteGesture } from "../game/gestures";
import { useHelpSeen } from "../game/helpSeen";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { waitingLabel } from "../game/tabs";
import type { TutorialSession } from "../game/tutorialRun";
import { GlyphButton } from "./GlyphButton";
import { WaitBadge } from "./WaitBadge";
import "./HelpButton.css";

/**
 * La bouée en haut de l'écran (ADR 0089 ; c'était un « ? ») : elle ouvre l'aide, et compte les
 * tutos qui restent à faire. L'ouvrir efface ce compte ; il revient quand un tuto qu'il n'a pas
 * encore montré s'ouvre (ADR 0137). L'ouvrir sur sa pastille est compté (règle C-17).
 */
export function HelpButton(props: {
  readonly lang: Lang;
  readonly help: { readonly tier: number; readonly session: TutorialSession };
  readonly onOpen: () => void;
}) {
  const name = translate(props.lang, "help.open");
  const { tier, session } = props.help;
  const { seen, mark } = useHelpSeen(session.memory.season ?? null);
  const waiting = helpWaiting(tier, session, seen);
  return (
    <GlyphButton
      glyph="help"
      name={name}
      voice={waitingLabel(props.lang, name, waiting)}
      className="lang help-open"
      testId="help-open"
      onClick={() => {
        if (waiting.count > 0) noteGesture("helpOnBadge");
        mark(helpLeft(tier, session));
        props.onOpen();
      }}
    >
      <WaitBadge waiting={waiting} on="rubric" testId="help-badge" />
    </GlyphButton>
  );
}
