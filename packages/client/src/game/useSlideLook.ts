/**
 * Les choix de la lame, gardés sur l'appareil (ADR 0134, règle F-19) : la disposition, le lavis de
 * chaque organite, le fond de la lame. Un appareil qui refuse d'écrire garde le choix le temps de
 * l'ouverture.
 */
import { useState } from "react";
import { deviceShelf } from "./autoHarvestNotice";
import { SLIDE_LOOK_DEFAULT, readSlideLook, saveSlideLook } from "./slideLook";
import type { SlideLook } from "./slideLook";

export function useSlideLook(): readonly [SlideLook, (next: SlideLook) => void] {
  const [look, setLook] = useState(() => {
    const shelf = deviceShelf();
    return shelf === null ? SLIDE_LOOK_DEFAULT : readSlideLook(shelf);
  });
  const change = (next: SlideLook): void => {
    setLook(next);
    const shelf = deviceShelf();
    if (shelf !== null) saveSlideLook(shelf, next);
  };
  return [look, change];
}
