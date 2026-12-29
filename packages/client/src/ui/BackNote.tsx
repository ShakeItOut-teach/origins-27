import { useSyncExternalStore } from "react";
import type { BackKey } from "../game/backKey";
import { translate } from "../game/text";
import { Spoken } from "./Spoken";
import type { Speech } from "./Spoken";
import "./NameBubble.css";

const ABOVE_TABS = {
  left: "50%",
  top: "calc(100dvh - 2 * var(--space-6) - env(safe-area-inset-bottom))",
  zIndex: "var(--layer-top)",
};

export function BackNote(props: {
  readonly language: Speech;
  readonly backKey: Pick<BackKey, "isLast" | "subscribe">;
}) {
  const { language, backKey } = props;
  const isLast = useSyncExternalStore(backKey.subscribe, backKey.isLast, backKey.isLast);
  return (
    <div role="status">
      {isLast && (
        <p className="name-bubble" style={ABOVE_TABS} data-testid="back-note">
          <Spoken language={language} page={(lang) => translate(lang, "back.quit")} />
        </p>
      )}
    </div>
  );
}
