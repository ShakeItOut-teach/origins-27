import { saidIn } from "./chatWords";
import { catchUpNotes } from "./play";
import type { PlayDeps } from "./play";
import { handleSaid } from "./service";

export function questOfChat(deps: PlayDeps, playerId: string): (text: string) => Promise<boolean> {
  return async (text) => {
    const said = saidIn(text);
    if (!said.hello && !said.emoji) return false;
    try {
      return await handleSaid({ ...deps, onCatchUp: catchUpNotes(deps) }, playerId, said);
    } catch (error) {
      deps.log(error);
      return false;
    }
  };
}
