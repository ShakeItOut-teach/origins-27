/**
 * L'attente du navigateur pour un crochet (règle F-16) : une seule attente stable, dont la
 * dernière annulation est gardée et appelée quand le composant s'en va. Partagée par l'appui long
 * d'un bouton (useHold) et par le glisser de la lame (useSlideDrag). `pressHold.ts` reste sans
 * React.
 */
import { useEffect, useRef } from "react";
import { browserWait } from "./pressHold";
import type { Wait } from "./pressHold";

/** Attend comme `browserWait` ; ce qui attend encore au démontage est annulé. */
export function useBrowserWait(): Wait {
  const stop = useRef<() => void>(() => undefined);
  const wait = useRef<Wait | null>(null);
  wait.current ??= (ms, then) => {
    stop.current = browserWait(ms, then);
    return stop.current;
  };
  useEffect(
    () => () => {
      stop.current();
    },
    [],
  );
  return wait.current;
}
