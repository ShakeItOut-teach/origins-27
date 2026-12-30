import { createRoot } from "react-dom/client";
import { canQuit, startBackKey } from "./game/backKey";
import { noteGesture } from "./game/gestures";
import { frontWindow } from "./game/screenBusy";
import { BackNote } from "./ui/BackNote";
import type { Speech } from "./ui/Spoken";

export function openBackKey(language: Speech): void {
  const { history, navigator } = window;
  const backKey = startBackKey(window, {
    step: () => {
      noteGesture("phoneBack");
    },
    canQuit: canQuit(history, navigator.userAgent),
  });
  const front = (): Element | null => frontWindow(document);
  const place = document.body.appendChild(document.createElement("div"));
  createRoot(place).render(<BackNote {...{ language, backKey, front }} />);
}
