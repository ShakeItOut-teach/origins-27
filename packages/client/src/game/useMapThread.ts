import { useEffect, useState } from "react";
import { mapMoment, nextMapMemory, readMapMemory, sameMapMemory, saveMapMemory } from "./mapMemory";
import type { MapMoment, MapPlace } from "./mapMemory";
import { deviceShelf } from "./shelf";

export interface MapThread {
  readonly ocean: boolean;
  readonly moment: MapMoment;
  readonly endMoment: () => void;
}

export function useMapThread(place: MapPlace, world: boolean, hidden: boolean): MapThread {
  const { zone, seasonStart } = place;
  const [memory, setMemory] = useState(() => readMapMemory(deviceShelf()));
  const [moment, setMoment] = useState<MapMoment>(null);
  useEffect(() => {
    const next = nextMapMemory(memory, { zone, seasonStart }, world);
    if (hidden || sameMapMemory(memory, next)) return;
    setMoment(mapMoment(memory, zone, world));
    setMemory(next);
    saveMapMemory(deviceShelf(), next);
  }, [hidden, zone, seasonStart, world, memory]);
  const opening = (moment ?? mapMoment(memory, zone, world))?.type === "ocean";
  return {
    ocean: world && !opening,
    moment,
    endMoment: () => {
      setMoment(null);
    },
  };
}
