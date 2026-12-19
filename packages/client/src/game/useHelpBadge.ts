/**
 * La pastille de la bouée, vue (ADR 0137) : ce qu'elle compte, et ce que fait l'ouverture de
 * l'aide. Ouvrir l'aide sur la pastille est compté (`helpOnBadge`, règle C-17) ; les tutos
 * montrés deviennent vus et l'appareil le retient (`helpSeen.ts`). Sans appareil, ou un appareil
 * qui refuse d'écrire, la pastille s'efface quand même le temps de la visite.
 */
import { useState } from "react";
import type { Gesture, TutorialId } from "@o27/data";
import { deviceShelf } from "./autoHarvestNotice";
import { noteGesture } from "./gestures";
import { helpShown, helpWaiting } from "./help";
import { markHelpSeen, readHelpSeen } from "./helpSeen";
import type { HelpSeen } from "./helpSeen";
import type { Waiting } from "./tabs";
import type { TutorialSession } from "./tutorialRun";

/** Un stockage qui ne garde rien : la visite seule se souvient. */
const NOWHERE = { getItem: () => null, setItem: () => undefined };

function firstSeen(season: number | null): HelpSeen {
  const storage = deviceShelf();
  return storage === null ? { season, ids: new Set<TutorialId>() } : readHelpSeen(storage, season);
}

export function useHelpBadge(
  tier: number,
  session: TutorialSession,
  note: (gesture: Gesture) => void = noteGesture,
): { readonly waiting: Waiting; readonly open: () => void } {
  const season = session.memory.season ?? null;
  const [seen, setSeen] = useState(() => firstSeen(season));
  const waiting = helpWaiting(tier, session, seen);
  return {
    waiting,
    open: () => {
      if (waiting.count > 0) note("helpOnBadge");
      const shown = helpShown(tier, session);
      setSeen(markHelpSeen(deviceShelf() ?? NOWHERE, seen, { season, shown }));
    },
  };
}
