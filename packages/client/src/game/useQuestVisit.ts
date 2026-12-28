import { useEffect, useState } from "react";
import type { RefObject } from "react";
import type { HeroView } from "./heroView";
import { questTrip } from "./questTrip";
import type { QuestTrip } from "./questTrip";
import { roomOnScreen } from "./tutorialReveal";
import { showWaiting } from "./waitingView";

export interface QuestVisit {
  readonly telling: boolean;
  readonly took: () => void;
  readonly tell: () => void;
  readonly told: () => void;
}

export function useQuestVisit(
  root: RefObject<HTMLElement | null>,
  view: HeroView,
  trip: QuestTrip = questTrip(),
): QuestVisit {
  const [telling, setTelling] = useState(false);
  useEffect(() => {
    if (view !== "chests" || root.current === null) return;
    const rank = trip.arrived();
    if (rank === null) return;
    const chest = root.current.querySelector<HTMLElement>(`[data-testid="claim-${String(rank)}"]`);
    if (chest === null) return;
    showWaiting([chest], roomOnScreen);
    chest.focus({ preventScroll: true });
  }, [root, view, trip]);
  return {
    telling,
    took: trip.took,
    tell: () => {
      setTelling(trip.tells());
    },
    told: () => {
      setTelling(false);
    },
  };
}
