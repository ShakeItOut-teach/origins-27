import { useEffect, useEffectEvent } from "react";
import type { RefObject } from "react";
import { overlaps } from "./mapBoxes";
import type { Box } from "./mapBoxes";
import { HOME_PX } from "./mapLabels";
import { screenBlocks } from "./nearCamera";
import type { ScreenTools } from "./nearCamera";
import { HOME_FAR } from "./oceanScene";
import type { WorldCameraControl } from "./useWorldCamera";
import { cellSize, isTouchable } from "./worldView";
import type { Spot, WorldCamera, WorldFrame } from "./worldView";

const ZONE_SHEET = '[data-testid="migrate-sheet"]';

interface Ground {
  readonly home: Spot;
  readonly frame: WorldFrame;
  readonly corners: ScreenTools;
}

export function clearCamera(
  camera: WorldCamera,
  { home, frame, corners }: Ground,
  sheet: Box,
): WorldCamera | null {
  const cell = cellSize(camera, frame);
  const side = isTouchable(camera, frame) ? HOME_PX : HOME_FAR;
  const [wide, high] = [frame.width / 2, frame.height / 2];
  const covers = [...screenBlocks(frame, corners).buttons, sheet];
  const isClear = ({ x, y }: Spot): boolean =>
    Math.abs(x) + side / 2 <= wide &&
    Math.abs(y) + side / 2 <= high &&
    !covers.some((cover) => overlaps({ x, y, width: side, height: side }, cover));
  const at = { x: (home.x - camera.x) * cell, y: (home.y - camera.y) * cell };
  if (isClear(at)) return null;
  const above = (sheet.y - sheet.height / 2 - high) / 2;
  const beside = (sheet.x - sheet.width / 2 - wide) / 2;
  const spot = [
    { x: at.x, y: above },
    { x: 0, y: above },
    { x: beside, y: at.y },
    { x: beside, y: 0 },
  ].find(isClear);
  if (spot === undefined) return null;
  return { ...camera, x: home.x - spot.x / cell, y: home.y - spot.y / cell };
}

function boxIn(sheet: HTMLElement, clip: HTMLElement): Box {
  const { left, top, width, height } = clip.getBoundingClientRect();
  return {
    x: sheet.offsetLeft + sheet.offsetWidth / 2 - left - width / 2,
    y: sheet.offsetTop + sheet.offsetHeight / 2 - top - height / 2,
    width: sheet.offsetWidth,
    height: sheet.offsetHeight,
  };
}

export function useCellClear(
  view: Pick<WorldCameraControl, "goal" | "glide">,
  ground: Ground,
  sheet: {
    readonly isOpen: boolean;
    readonly clip: RefObject<HTMLElement | null>;
    readonly aim: unknown;
    readonly start: WorldCamera;
  },
): void {
  const { home, frame } = ground;
  const { isOpen, clip, aim, start } = sheet;
  const clear = useEffectEvent((panel: HTMLElement) => {
    if (clip.current === null) return;
    const next = clearCamera(view.goal(), ground, boxIn(panel, clip.current));
    if (next !== null) view.glide(next);
  });
  useEffect(() => {
    const panel = isOpen ? document.querySelector<HTMLElement>(ZONE_SHEET) : null;
    if (panel === null) return;
    const watch = new ResizeObserver(() => {
      clear(panel);
    });
    watch.observe(panel);
    return () => {
      watch.disconnect();
    };
  }, [isOpen, home, frame, aim, start]);
}
