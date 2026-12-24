import type { PlayerState } from "@o27/core";
import { breathed, isCardless } from "./tutorial";
import { still } from "./tutorialRun";
import type { Move, TutorialSession } from "./tutorialRun";
import { owedNow, paid } from "./tutorialSeason";

export function quietMove(
  session: TutorialSession,
  look: { readonly free: boolean; readonly state: PlayerState },
): Move {
  const owed = new Set([...(session.memory.owed ?? [])].filter(isCardless));
  if (owed.size === 0) return still(session);
  const now = look.state.now;
  const claim = owedNow({ ...session.memory, owed }, look.state).ready[0];
  if (claim === undefined) return still(session);
  const busy = !look.free || session.running !== null || session.know !== null;
  if (busy || session.quietAt === undefined) {
    return still(session.quietAt === now ? session : { ...session, quietAt: now });
  }
  if (!breathed(session.quietAt, now)) return still(session);
  const memory = paid(session.memory, [claim]);
  return {
    session: { ...session, memory, since: now, quietAt: now },
    gestures: [],
    save: true,
    claim,
  };
}
