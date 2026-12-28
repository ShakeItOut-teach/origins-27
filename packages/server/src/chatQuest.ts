import { DAY_MS } from "@o27/core";
import { CHAT_COMFORT } from "@o27/data";
import type { ChatMessage } from "./chat";
import { saidIn } from "./chatWords";
import { catchUpNotes, keptNotes } from "./play";
import type { PlayDeps } from "./play";
import { handleSaid } from "./service";

export function questOfChat(
  deps: PlayDeps,
  playerId: string,
): (messages: readonly ChatMessage[]) => Promise<boolean> {
  return async (messages) => {
    const now = deps.clock();
    const today = now - ((now - deps.seasonStart) % DAY_MS);
    const since = Math.max(today, now - CHAT_COMFORT.questSeconds * 1000);
    const said = messages
      .filter(({ mine, at }) => mine && at >= since)
      .map(({ text }) => saidIn(text));
    const words = {
      hello: said.some(({ hello }) => hello),
      emoji: said.some(({ emoji }) => emoji),
    };
    if (!words.hello && !words.emoji) return false;
    try {
      const judged = {
        ...deps,
        clock: () => now,
        onCatchUp: catchUpNotes(deps),
        ...keptNotes(deps, false),
      };
      return await handleSaid(judged, playerId, words);
    } catch (error) {
      deps.log(error);
      return false;
    }
  };
}
