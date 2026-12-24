import type { PlayerState } from "@o27/core";
import { breathed, isCardless } from "./tutorial";
import type { Move, TutorialSession } from "./tutorialRun";
import { owedNow, paid } from "./tutorialSeason";

export function quietMove(
  session: TutorialSession,
  look: { readonly free: boolean; readonly state: PlayerState },
): Move {
  const still: Move = { session, gestures: [], save: false };
  const now = look.state.now;
  const claim = owedNow(session.memory, look.state).ready.find(isCardless);
  if (claim === undefined || session.running !== null || session.know !== null) return still;
  if (!look.free) {
    return session.quietAt === now ? still : { ...still, session: { ...session, quietAt: now } };
  }
  if (!breathed(session.quietAt, now)) return still;
  const memory = paid(session.memory, [claim]);
  return {
    session: { ...session, memory, since: now, quietAt: now },
    gestures: [],
    save: true,
    claim,
  };
}
