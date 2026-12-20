/**
 * Le fil de la coupe (ADR 0143) : ce qu'elle retient sur l'appareil, et le moment qu'elle met en
 * scène (une remontée, l'océan qui s'ouvre).
 */
import { useEffect, useState } from "react";
import { deviceShelf } from "./partyMemory";
import { cutMoment, readCutMemory, saveCutMemory } from "./cutMemory";
import type { CutMemory, CutMoment, CutView } from "./cutMemory";

export interface CutThread {
  readonly memory: CutMemory;
  readonly moment: CutMoment;
  readonly endMoment: () => void;
  readonly setView: (view: CutView) => void;
  readonly noteHeld: () => void;
  readonly notePicked: () => void;
}

/** La mémoire de la coupe, et le moment à jouer la première fois qu'elle se montre. */
export function useCutThread(zone: number, world: boolean, hidden: boolean): CutThread {
  const [memory, setMemory] = useState(() => readCutMemory(deviceShelf()));
  const [moment, setMoment] = useState<CutMoment>(null);
  const write = (next: CutMemory): void => {
    setMemory(next);
    saveCutMemory(deviceShelf(), next);
  };
  useEffect(() => {
    if (hidden || (memory.zone === zone && memory.world === world)) return;
    setMoment(cutMoment(memory, zone, world));
    const next = { ...memory, zone, world };
    setMemory(next);
    saveCutMemory(deviceShelf(), next);
  }, [hidden, zone, world, memory]);
  return {
    memory,
    moment,
    endMoment: () => {
      setMoment(null);
    },
    setView: (view) => {
      write({ ...memory, view });
    },
    noteHeld: () => {
      if (!memory.held) write({ ...memory, held: true });
    },
    notePicked: () => {
      if (!memory.picked) write({ ...memory, picked: true });
    },
  };
}
