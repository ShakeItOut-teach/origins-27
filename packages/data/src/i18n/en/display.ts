/** Textes anglais : quand l'affichage ne suit pas. Mêmes clés que `fr/display.ts`, vérifiées par le compilateur. */
import type { frDisplay } from "../fr/display";

export const enDisplay = {
  "part.wait": "Preparing the plate…",
  "part.failed.title": "This plate did not arrive",
  "part.failed.text": "The game could not download it.",
  "part.failed.moving.title": "Your game is on its way",
  "part.failed.moving.text":
    "It is safe, but the game could not download everything. Check the connection.",
  "action.retry": "Try again",
  "action.reload": "Reload",
  "crash.title": "The display stopped",
  "crash.text": "Your game is safe. Reload the page to get back to it.",
  "outdated.title": "A new version of the game is here",
  "outdated.text": "Your game is safe. Reload the page to carry on with the new version.",
  "crowded.title": "Your game is waiting its turn",
  "crowded.text":
    "Many games have just started on this connection. Keep this page open and yours will open by itself; or switch to another connection, such as mobile data, then reload.",
  "silent.title": "The game is not answering",
  "silent.text":
    "Keep this page open and the game will open by itself as soon as it answers; or check your connection, then reload.",
  "plate.still.cell": "Fig. 1. — A cell, as a still plate: yours cannot move here.",
  "plate.still.map": "Still plate: the map cannot move here.",
} as const satisfies Record<keyof typeof frDisplay, string>;
