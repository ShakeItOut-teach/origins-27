import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { onReducedMotionChange, reducedMotion } from "./motion";
import { tokenMs } from "./tokens";
import { readBeats, readSwimInk, SwimPainter } from "./tripPaint";
import type { Spot } from "./tripRoad";
import type { SwimScene } from "./tripScene";
import { SwimStage } from "./tripStage";
import type { SwimPlace } from "./tripStage";
import type { WorldCameraControl } from "./useWorldCamera";
import { cellSize, project } from "./worldView";
import type { WorldCamera, WorldFrame } from "./worldView";

export interface TripSwim {
  readonly scene: SwimScene;
  readonly now: number;
  readonly home: Spot;
  readonly frame: WorldFrame;
  readonly view: Pick<WorldCameraControl, "look" | "watch"> | null;
  readonly wash: string;
  readonly hidden: boolean;
}

const FRAMES = {
  ask: (step: (at: number) => void): number => requestAnimationFrame(step),
  drop: (id: number): void => {
    cancelAnimationFrame(id);
  },
};

function useStillness(): boolean {
  const [still, setStill] = useState(reducedMotion);
  useEffect(() => onReducedMotionChange(setStill), []);
  return still;
}

function usePageShown(): boolean {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const read = (): void => {
      setShown(document.visibilityState !== "hidden");
    };
    read();
    document.addEventListener("visibilitychange", read);
    return () => {
      document.removeEventListener("visibilitychange", read);
    };
  }, []);
  return shown;
}

const placeOn = (camera: WorldCamera, frame: WorldFrame, home: Spot): SwimPlace => ({
  home: project(camera, frame, home),
  cell: cellSize(camera, frame),
  frame,
});

export function useTripSwim(board: RefObject<HTMLCanvasElement | null>, swim: TripSwim): void {
  const { scene, now, home, frame, view, wash, hidden } = swim;
  const isStill = useStillness();
  const isPageShown = usePageShown();
  const stage = useRef<SwimStage | null>(null);
  const place = useCallback(
    (camera: WorldCamera | null): SwimPlace =>
      camera === null ? { home, cell: 1, frame } : placeOn(camera, frame, home),
    [home, frame],
  );
  const [watch, look] = [view?.watch, view?.look];
  useLayoutEffect(() => {
    const painter = new SwimPainter(readSwimInk(wash), readBeats());
    const made = new SwimStage(
      FRAMES,
      (shown, ways, shot) => {
        painter.draw(board.current, shown, ways, shot);
      },
      tokenMs("--dur-stroke"),
    );
    stage.current = made;
    return () => {
      made.stop();
      stage.current = null;
    };
  }, [board, wash]);
  useLayoutEffect(() => {
    const isShown = !hidden && isPageShown;
    stage.current?.show({ scene, now, place: place(look?.() ?? null), isShown, isStill });
  });
  useEffect(
    () =>
      watch?.((camera) => {
        stage.current?.glide(place(camera));
      }),
    [watch, place],
  );
}
