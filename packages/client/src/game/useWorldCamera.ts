import { useCallback, useEffect, useMemo, useState } from "react";
import type { RefObject } from "react";
import { easeOut } from "./hatchMotion";
import { reducedMotion } from "./motion";
import { keyForGame } from "./shortcuts";
import { tokenMs } from "./tokens";
import { EMPTY_FRAME } from "./useFrame";
import {
  between,
  cameraOn,
  hasDrifted,
  keyZoomFactor,
  panCamera,
  unproject,
  wheelFactor,
  zoomCamera,
  ZOOM_STEP,
} from "./worldView";
import type { ScreenPoint, Spot, WorldCamera, WorldFrame } from "./worldView";

const TAP_PX = 6;
const SETTLE_MS = 120;

export interface FingerFacts {
  readonly pointerId: number;
  readonly buttons: number;
  readonly clientX: number;
  readonly clientY: number;
  readonly currentTarget: {
    readonly hasPointerCapture: (pointerId: number) => boolean;
    readonly setPointerCapture: (pointerId: number) => void;
  };
}

export interface ClickFacts {
  readonly detail: number;
  readonly stopPropagation: () => void;
}

export interface CameraHandlers {
  readonly onPointerDown: (event: FingerFacts) => void;
  readonly onPointerMove: (event: FingerFacts) => void;
  readonly onPointerUp: (event: FingerFacts) => void;
  readonly onPointerCancel: (event: FingerFacts) => void;
  readonly onClickCapture: (event: ClickFacts) => void;
}

export interface WorldCameraControl {
  readonly settled: WorldCamera;
  readonly handlers: CameraHandlers;
  readonly watch: (draw: (camera: WorldCamera, frame: WorldFrame) => void) => () => void;
  readonly look: () => WorldCamera;
  readonly put: (camera: WorldCamera) => void;
  readonly cellUnder: (clientX: number, clientY: number) => Spot;
  readonly go: (spot: Spot, span?: number) => void;
  readonly goal: () => WorldCamera;
  readonly glide: (camera: WorldCamera) => void;
  readonly zoomIn: () => void;
  readonly zoomOut: () => void;
}

export class CameraMover {
  camera: WorldCamera;
  settled: WorldCamera;
  frame: WorldFrame = EMPTY_FRAME;
  private readonly drawers = new Set<(camera: WorldCamera, frame: WorldFrame) => void>();
  private image = 0;
  private glide = 0;
  private aimed: WorldCamera | null = null;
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

  goal(): WorldCamera {
    return this.glide === 0 ? this.camera : (this.aimed ?? this.camera);
  }

  halt(): void {
    cancelAnimationFrame(this.glide);
    this.glide = 0;
  }

  glideTo(next: WorldCamera): void {
    this.halt();
    const lasts = reducedMotion() ? 0 : tokenMs("--dur-glide");
    if (lasts === 0) {
      this.move(next);
      return;
    }
    const from = this.camera;
    const start = performance.now();
    const step = (at: number): void => {
      const part = Math.min(1, Math.max(0, (at - start) / lasts));
      this.move(part === 1 ? next : between(from, next, easeOut(part)));
      this.glide = part === 1 ? 0 : requestAnimationFrame(step);
    };
    this.aimed = next;
    this.glide = requestAnimationFrame(step);
  }

  stop(): void {
    this.halt();
    cancelAnimationFrame(this.image);
    this.image = 0;
    clearTimeout(this.rest);
  }
}

export function mapFingers(
  mover: CameraMover,
  corner: () => { readonly left: number; readonly top: number } | undefined,
): CameraHandlers {
  const fingers = new Map<number, ScreenPoint>();
  let dragged = false;
  const inside = (event: FingerFacts): ScreenPoint => {
    const box = corner();
    return { x: event.clientX - (box?.left ?? 0), y: event.clientY - (box?.top ?? 0) };
  };
  const lift = (event: FingerFacts): void => {
    fingers.delete(event.pointerId);
  };
  const hold = (event: FingerFacts): void => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    dragged = true;
  };
  const pinch = (before: ScreenPoint, now: ScreenPoint, other: ScreenPoint): void => {
    const was = Math.hypot(before.x - other.x, before.y - other.y);
    const is = Math.hypot(now.x - other.x, now.y - other.y);
    const middle = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
    const [dx, dy] = [(now.x - before.x) / 2, (now.y - before.y) / 2];
    const slid = panCamera(mover.camera, mover.frame, dx, dy);
    if (was > 0 && is > 0) mover.move(zoomCamera(slid, was / is, mover.frame, middle));
  };
  return {
    onPointerDown: (event) => {
      mover.halt();
      fingers.set(event.pointerId, inside(event));
      if (fingers.size === 1) dragged = false;
    },
    onPointerMove: (event) => {
      if (event.buttons === 0) {
        lift(event);
        return;
      }
      const before = fingers.get(event.pointerId);
      if (before === undefined) return;
      const now = inside(event);
      const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1];
      if (other === undefined) {
        const [dx, dy] = [now.x - before.x, now.y - before.y];
        if (!dragged && Math.hypot(dx, dy) < TAP_PX) return;
        hold(event);
        mover.move(panCamera(mover.camera, mover.frame, dx, dy));
      } else {
        hold(event);
        pinch(before, now, other);
      }
      fingers.set(event.pointerId, now);
    },
    onPointerUp: lift,
    onPointerCancel: lift,
    onClickCapture: (event) => {
      if (!dragged || event.detail === 0) return;
      event.stopPropagation();
      dragged = false;
    },
  };
}

function useWheel(mover: CameraMover, clip: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const element = clip.current;
    if (element === null) return;
    const wheel = (event: WheelEvent): void => {
      event.preventDefault();
      const factor = wheelFactor(event);
      if (factor === 1) return;
      mover.halt();
      const box = element.getBoundingClientRect();
      const point = { x: event.clientX - box.left, y: event.clientY - box.top };
      mover.move(zoomCamera(mover.camera, factor, mover.frame, point));
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => {
      element.removeEventListener("wheel", wheel);
    };
  }, [mover, clip]);
}

function useZoomKeys(mover: CameraMover, clip: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const map = clip.current?.closest("section") ?? null;
    if (map === null) return;
    const keys = (event: KeyboardEvent): void => {
      const { ctrlKey, metaKey, altKey } = event;
      const target = event.target instanceof HTMLElement ? event.target : null;
      const [tag, editable] = [target?.tagName ?? "", target?.isContentEditable ?? false];
      const factor = keyZoomFactor(event.key);
      if (factor === null || !keyForGame({ ctrlKey, metaKey, altKey, tag, editable })) return;
      mover.glideTo(zoomCamera(mover.camera, factor));
    };
    map.addEventListener("keydown", keys);
    return () => {
      map.removeEventListener("keydown", keys);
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
  const handlers = useMemo(
    () => mapFingers(mover, () => clip.current?.getBoundingClientRect()),
    [mover, clip],
  );
  useEffect(
    () => () => {
      mover.stop();
    },
    [mover],
  );
  useWheel(mover, clip);
  useZoomKeys(mover, clip);
  const go = useCallback(
    (spot: Spot, span?: number) => {
      mover.glideTo(cameraOn(mover.camera, spot, span));
    },
    [mover],
  );
  return {
    settled,
    handlers,
    go,
    goal: useCallback(() => mover.goal(), [mover]),
    glide: useCallback(
      (camera) => {
        mover.glideTo(camera);
      },
      [mover],
    ),
    watch: useCallback((draw) => mover.watch(draw), [mover]),
    look: useCallback(() => mover.camera, [mover]),
    put: useCallback(
      (camera) => {
        mover.put(camera);
      },
      [mover],
    ),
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
