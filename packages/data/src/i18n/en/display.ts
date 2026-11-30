/** Textes anglais : quand l'affichage ne suit pas. Mêmes clés que `fr/display.ts`, vérifiées par le compilateur. */
import type { frDisplay } from "../fr/display";

export const enDisplay = {
  "part.wait": "Preparing the plate…",
  "part.failed.title": "This plate did not arrive",
  "part.failed.text": "Check the connection, then try again.",
  "action.retry": "Try again",
  "action.reload": "Reload",
} as const satisfies Record<keyof typeof frDisplay, string>;
