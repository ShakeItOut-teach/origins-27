import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { waitingLabel } from "../game/tabs";
import { useHelpBadge } from "../game/useHelpBadge";
import type { TutorialSession } from "../game/tutorialRun";
import { GlyphButton } from "./GlyphButton";
import { ScreenGlyph } from "./ScreenGlyph";
import { WaitBadge } from "./WaitBadge";
import "./HelpButton.css";

/**
 * La bouée en haut de l'écran (ADR 0089 ; c'était un « ? ») : elle ouvre l'aide, et compte les
 * tutos qui restent à faire. L'ouvrir efface ce compte ; il revient quand un tuto qu'il n'a pas
 * encore montré s'ouvre (ADR 0137, `game/useHelpBadge.ts`).
 */
export function HelpButton(props: {
  readonly lang: Lang;
  readonly help: { readonly tier: number; readonly session: TutorialSession };
  readonly onOpen: () => void;
}) {
  const name = translate(props.lang, "help.open");
  const { waiting, open } = useHelpBadge(props.help.tier, props.help.session);
  return (
    <GlyphButton
      name={name}
      voice={waitingLabel(props.lang, name, waiting)}
      className="lang help-open"
      testId="help-open"
      onClick={() => {
        open();
        props.onOpen();
      }}
    >
      <ScreenGlyph id="help" />
      <WaitBadge waiting={waiting} on="help" testId="help-badge" />
    </GlyphButton>
  );
}
