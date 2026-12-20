/**
 * Les choix de la lame, gardés sur l'appareil (ADR 0134, 0137, règle F-19) : la disposition, la
 * couleur de chaque organite, le fond de la lame, la vue de la Cellule, et l'astuce de l'appui long. Un appareil qui refuse d'écrire
 * garde le choix le temps de l'ouverture.
 */
import { useState } from "react";
import { deviceShelf } from "./autoHarvestNotice";
import {
  SLIDE_LOOK_DEFAULT,
  readCellView,
  readSlideLook,
  readSlideTip,
  saveCellView,
  saveSlideLook,
  saveSlideTip,
} from "./slideLook";
import type { CellView, SlideLook, SlideTip } from "./slideLook";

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

export function useCellView(): readonly [CellView, (next: CellView) => void] {
  const [view, setView] = useState<CellView>(() => {
    const shelf = deviceShelf();
    return shelf === null ? "world" : readCellView(shelf);
  });
  const change = (next: CellView): void => {
    setView(next);
    const shelf = deviceShelf();
    if (shelf !== null) saveCellView(shelf, next);
  };
  return [view, change];
}

/** Ce que le joueur a fait de l'appui long, et de quoi noter qu'il vient d'en faire un. */
export function useSlideTip(): readonly [SlideTip, (done: keyof SlideTip) => void] {
  const [tip, setTip] = useState<SlideTip>(() => {
    const shelf = deviceShelf();
    return shelf === null ? { lift: false, menu: false } : readSlideTip(shelf);
  });
  const mark = (done: keyof SlideTip): void => {
    if (tip[done]) return;
    const next = { ...tip, [done]: true };
    setTip(next);
    const shelf = deviceShelf();
    if (shelf !== null) saveSlideTip(shelf, next);
  };
  return [tip, mark];
}
