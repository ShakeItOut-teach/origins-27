import { useEffect, useState } from "react";
import { mapMoment, readMapMemory, saveMapMemory } from "./mapMemory";
import type { MapMemory, MapMoment } from "./mapMemory";
import { deviceShelf } from "./partyMemory";

export interface MapThread {
  readonly far: boolean;
  readonly moment: MapMoment;
  readonly endMoment: () => void;
  readonly setFar: (far: boolean) => void;
}

export function useMapThread(zone: number, world: boolean, hidden: boolean): MapThread {
  const [memory, setMemory] = useState(() => readMapMemory(deviceShelf()));
  const [moment, setMoment] = useState<MapMoment>(null);
  const write = (next: MapMemory): void => {
    setMemory(next);
    saveMapMemory(deviceShelf(), next);
  };
  useEffect(() => {
    if (hidden || (memory.zone === zone && memory.world === world)) return;
    setMoment(mapMoment(memory, zone, world));
    const next = { ...memory, zone, world };
    setMemory(next);
    saveMapMemory(deviceShelf(), next);
  }, [hidden, zone, world, memory]);
  return {
    far: world && memory.far,
    moment,
    endMoment: () => {
      setMoment(null);
    },
    setFar: (far) => {
      if (far !== memory.far) write({ ...memory, zone, world, far });
    },
  };
}
