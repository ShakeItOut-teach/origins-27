import { useRef, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import type { BackKey } from "../game/backKey";
import { translate } from "../game/text";
import { useRoom } from "../game/useRoom";
import { Spoken } from "./Spoken";
import type { Speech } from "./Spoken";
import "./BackNote.css";

const IN_HEADER = { top: "calc(var(--counters-room) - var(--back-room) - var(--space-3))" };

function HeaderLine({ children }: { readonly children: ReactNode }) {
  const line = useRef<HTMLParagraphElement>(null);
  useRoom(line, "--back-room");
  return (
    <p ref={line} className="back-note" style={IN_HEADER} data-testid="back-note">
      {children}
    </p>
  );
}

export function BackNote(props: {
  readonly language: Speech;
  readonly backKey: Pick<BackKey, "isLast" | "subscribe">;
  readonly front: () => Element | null;
}) {
  const { language, backKey, front } = props;
  const isLast = useSyncExternalStore(backKey.subscribe, backKey.isLast, backKey.isLast);
  const room = isLast ? front() : null;
  const words = <Spoken language={language} page={(lang) => translate(lang, "back.quit")} />;
  return (
    <>
      <div role="status">{isLast && room === null && <HeaderLine>{words}</HeaderLine>}</div>
      {room !== null &&
        createPortal(
          <p className="back-note" role="alert" data-testid="back-note">
            {words}
          </p>,
          room,
        )}
    </>
  );
}
