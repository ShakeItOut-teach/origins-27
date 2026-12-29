import type { frAlways } from "../fr/always";

export const enAlways = {
  "action.reload": "Reload",
  "silent.title": "The game is not answering",
  "silent.text":
    "Keep this page open and the game will open by itself as soon as it answers; or check your connection, then reload.",
  "back.quit": "Go back once more to leave the game.",
  "chat.quote": '"{name}: {text}"',
} as const satisfies Record<keyof typeof frAlways, string>;
