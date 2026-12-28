import { PASSAGE_PACE } from "@o27/data";
import { useEffect, useState } from "react";
import { onPageShown } from "./pageVisibility";
import type { PassageDesk } from "./passageDesk";
import { pollServer } from "./serverPoll";

export function usePassagePoll(desk: PassageDesk, isPolled: boolean): boolean {
  const [{ failed }, setHeard] = useState({ failed: false });
  useEffect(() => {
    if (!isPolled) return undefined;
    const start = (): (() => void) =>
      pollServer({
        load: desk.poll,
        pending: () => true,
        onView: setHeard,
        offsetSeconds: 0,
        pace: PASSAGE_PACE,
        network: window,
      });
    let stop = document.hidden ? null : start();
    const unfollow = onPageShown(document, (isShown) => {
      stop?.();
      stop = isShown ? start() : null;
    });
    return () => {
      unfollow();
      stop?.();
    };
  }, [desk, isPolled]);
  return failed;
}
