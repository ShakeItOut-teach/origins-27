import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import { reducedMotion } from "./motion";
import { EMPTY_FRAME } from "./useFrame";
import { between, cameraOn, hasDrifted, panCamera, unproject, zoomCamera } from "./worldView";
import type { ScreenPoint, WorldCamera, WorldFrame } from "./worldView";

const TAP_PX = 6;
const GLIDE_MS = 260;
const ZOOM_STEP = 1.6;
const WHEEL_STEP = 1.15;
const SETTLE_MS = 120;

interface Spot {
  readonly x: number;
  readonly y: number;
}

export interface CameraHandlers {
  readonly onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  readonly onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
  readonly onPointerUp: (event: ReactPointerEvent<HTMLElement>) => void;
  readonly onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => void;
}

export interface WorldCameraControl {
  readonly settled: WorldCamera;
  readonly handlers: CameraHandlers;
  readonly watch: (draw: (camera: WorldCamera, frame: WorldFrame) => void) => () => void;
  readonly look: () => WorldCamera;
  readonly wasDragged: () => boolean;
  readonly cellUnder: (clientX: number, clientY: number) => Spot;
  readonly go: (spot: Spot, span?: number) => void;
  readonly zoomIn: () => void;
  readonly zoomOut: () => void;
}

class CameraMover {
  camera: WorldCamera;
  settled: WorldCamera;
  frame: WorldFrame = EMPTY_FRAME;
  private readonly drawers = new Set<(camera: WorldCamera, frame: WorldFrame) => void>();
  private image = 0;
  private glide = 0;
  private rest: ReturnType<typeof setTimeout> | undefined;

  constructor(
    start: WorldCamera,
    private readonly settle: (camera: WorldCamera) => void,
  ) {
    this.camera = start;
    this.settled = start;
  }

  watch(draw: (camera: WorldCamera, frame: WorldFrame) => void): () => void {
    this.drawers.add(draw);
    return () => {
      this.drawers.delete(draw);
    };
  }

  private commit(): void {
    if (this.settled === this.camera) return;
    this.settled = this.camera;
    this.settle(this.camera);
  }

  private show = (): void => {
    this.image = 0;
    if (hasDrifted(this.settled, this.camera, this.frame)) this.commit();
    for (const draw of this.drawers) draw(this.camera, this.frame);
  };

  move(next: WorldCamera): void {
    this.camera = next;
    if (this.image === 0) this.image = requestAnimationFrame(this.show);
    clearTimeout(this.rest);
    this.rest = setTimeout(() => {
      this.commit();
    }, SETTLE_MS);
  }

  put(next: WorldCamera): void {
    this.camera = next;
    this.commit();
  }

  halt(): void {
    cancelAnimationFrame(this.glide);
    this.glide = 0;
  }

  glideTo(next: WorldCamera): void {
    this.halt();
    if (reducedMotion() || this.frame.width === 0) {
      this.move(next);
      return;
    }
    const from = this.camera;
    const start = performance.now();
    const step = (at: number): void => {
      const part = Math.min(1, Math.max(0, (at - start) / GLIDE_MS));
      this.move(part === 1 ? next : between(from, next, 1 - (1 - part) ** 3));
      this.glide = part === 1 ? 0 : requestAnimationFrame(step);
    };
    this.glide = requestAnimationFrame(step);
  }

  stop(): void {
    this.halt();
    cancelAnimationFrame(this.image);
    this.image = 0;
    clearTimeout(this.rest);
  }
}

function useFingers(
  mover: CameraMover,
  clip: RefObject<HTMLDivElement | null>,
): { readonly handlers: CameraHandlers; readonly wasDragged: () => boolean } {
  const fingers = useRef(new Map<number, ScreenPoint>());
  const dragged = useRef(false);
  return useMemo(() => {
    const inside = (event: { readonly clientX: number; readonly clientY: number }): ScreenPoint => {
      const box = clip.current?.getBoundingClientRect();
      return { x: event.clientX - (box?.left ?? 0), y: event.clientY - (box?.top ?? 0) };
    };
    const lift = (event: ReactPointerEvent<HTMLElement>): void => {
      fingers.current.delete(event.pointerId);
    };
    const hold = (event: ReactPointerEvent<HTMLElement>): void => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      dragged.current = true;
    };
    return {
      wasDragged: () => dragged.current,
      handlers: {
        onPointerDown: (event) => {
          mover.halt();
          fingers.current.set(event.pointerId, inside(event));
          if (fingers.current.size === 1) dragged.current = false;
        },
        onPointerMove: (event) => {
          const before = fingers.current.get(event.pointerId);
          if (before === undefined) return;
          const now = inside(event);
          const other = [...fingers.current].find(([id]) => id !== event.pointerId)?.[1];
          if (other === undefined) {
            const [dx, dy] = [now.x - before.x, now.y - before.y];
            if (!dragged.current && Math.hypot(dx, dy) < TAP_PX) return;
            hold(event);
            mover.move(panCamera(mover.camera, mover.frame, dx, dy));
          } else {
            const was = Math.hypot(before.x - other.x, before.y - other.y);
            const is = Math.hypot(now.x - other.x, now.y - other.y);
            hold(event);
            const middle = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
            const slid = panCamera(
              mover.camera,
              mover.frame,
              (now.x - before.x) / 2,
              (now.y - before.y) / 2,
            );
            if (was > 0 && is > 0) mover.move(zoomCamera(slid, was / is, mover.frame, middle));
          }
          fingers.current.set(event.pointerId, now);
        },
        onPointerUp: lift,
        onPointerCancel: lift,
      },
    };
  }, [mover, clip]);
}

export interface CameraStart {
  readonly start: WorldCamera;
  readonly clip: RefObject<HTMLDivElement | null>;
  readonly frame: WorldFrame;
}

export function useWorldCamera({ start, clip, frame }: CameraStart): WorldCameraControl {
  const [settled, setSettled] = useState(start);
  const [mover] = useState(() => new CameraMover(settled, setSettled));
  mover.frame = frame;
  const { handlers, wasDragged } = useFingers(mover, clip);
  const [first] = useState(frame);
  const isSet = useRef(first.width > 0);
  useLayoutEffect(() => {
    if (isSet.current || frame.width === 0) return;
    isSet.current = true;
    mover.put(start);
  }, [mover, frame, start]);
  useEffect(
    () => () => {
      mover.stop();
    },
    [mover],
  );
  useEffect(() => {
    const element = clip.current;
    if (element === null) return;
    const wheel = (event: WheelEvent): void => {
      event.preventDefault();
      mover.halt();
      const box = element.getBoundingClientRect();
      const point = { x: event.clientX - box.left, y: event.clientY - box.top };
      const factor = event.deltaY > 0 ? WHEEL_STEP : 1 / WHEEL_STEP;
      mover.move(zoomCamera(mover.camera, factor, mover.frame, point));
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => {
      element.removeEventListener("wheel", wheel);
    };
  }, [mover, clip]);
  const go = useCallback(
    (spot: Spot, span?: number) => {
      mover.glideTo(cameraOn(mover.camera, spot, span));
    },
    [mover],
  );
  return {
    settled,
    handlers,
    wasDragged,
    go,
    watch: useCallback((draw) => mover.watch(draw), [mover]),
    look: useCallback(() => mover.camera, [mover]),
    cellUnder: (clientX, clientY) => {
      const box = clip.current?.getBoundingClientRect();
      const point = { x: clientX - (box?.left ?? 0), y: clientY - (box?.top ?? 0) };
      return unproject(mover.camera, mover.frame, point);
    },
    zoomIn: () => {
      mover.glideTo(zoomCamera(mover.camera, 1 / ZOOM_STEP));
    },
    zoomOut: () => {
      mover.glideTo(zoomCamera(mover.camera, ZOOM_STEP));
    },
  };
}
