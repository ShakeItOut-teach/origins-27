import { useState } from "react";
import type { PassageDoor, PassageOpened, PassageStep } from "./passageDoor";

export interface PassageOpening {
  readonly opening: PassageStep | null;
  readonly trouble: Exclude<PassageOpened, "open"> | "ready";
  readonly open: (step: PassageStep) => void;
}

export function usePassageOpening(door: PassageDoor): PassageOpening {
  const [opening, setOpening] = useState<PassageStep | null>(null);
  const [trouble, setTrouble] = useState<PassageOpening["trouble"]>("ready");
  const open = (step: PassageStep): void => {
    setOpening(step);
    setTrouble("ready");
    void door.open(step).then((outcome) => {
      if (outcome === "open") return;
      setOpening(null);
      setTrouble(outcome);
    });
  };
  return { opening, trouble, open };
}
