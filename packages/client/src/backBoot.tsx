import { createRoot } from "react-dom/client";
import { backDepth, startBackKey } from "./game/backKey";
import { noteGesture } from "./game/gestures";
import { BackNote } from "./ui/BackNote";
import type { Speech } from "./ui/Spoken";

export function openBackKey(language: Speech): void {
  const { history, navigator } = window;
  const isFirstPage = history.length <= backDepth(history.state) + 1;
  const backKey = startBackKey(window, {
    step: () => {
      noteGesture("phoneBack");
    },
    canQuit: !isFirstPage || navigator.userAgent.includes("Android"),
  });
  const place = document.body.appendChild(document.createElement("div"));
  createRoot(place).render(<BackNote {...{ language, backKey }} />);
}
