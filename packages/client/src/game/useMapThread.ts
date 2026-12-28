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
  const { zone, seed } = place;
  const [memory, setMemory] = useState(() => readMapMemory(deviceShelf()));
  const [moment, setMoment] = useState<MapMoment>(null);
  useEffect(() => {
    const next = nextMapMemory(memory, { zone, seed }, world);
    if (hidden || sameMapMemory(memory, next)) return;
    setMoment(mapMoment(memory, { zone, seed }, world));
    setMemory(next);
    saveMapMemory(deviceShelf(), next);
  }, [hidden, zone, seed, world, memory]);
  const opening = (moment ?? mapMoment(memory, place, world))?.type === "ocean";
  return {
    ocean: world && !opening,
    moment,
    endMoment: () => {
      setMoment(null);
    },
  };
}
