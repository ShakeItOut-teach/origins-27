import { useEffect, useState } from "react";
import { mapMoment, readMapMemory, saveMapMemory } from "./mapMemory";
import type { MapMoment } from "./mapMemory";
import { deviceShelf } from "./partyMemory";

export interface MapThread {
  readonly ocean: boolean;
  readonly moment: MapMoment;
  readonly endMoment: () => void;
}

export function useMapThread(zone: number, world: boolean, hidden: boolean): MapThread {
  const [memory, setMemory] = useState(() => readMapMemory(deviceShelf()));
  const [moment, setMoment] = useState<MapMoment>(null);
  useEffect(() => {
    if (hidden || (memory.zone === zone && memory.world === world)) return;
    setMoment(mapMoment(memory, zone, world));
    const next = { zone, world };
    setMemory(next);
    saveMapMemory(deviceShelf(), next);
  }, [hidden, zone, world, memory]);
  const opening = (moment ?? mapMoment(memory, zone, world))?.type === "ocean";
  return {
    ocean: world && !opening,
    moment,
    endMoment: () => {
      setMoment(null);
    },
  };
}
