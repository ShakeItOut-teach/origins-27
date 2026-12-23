import { oceanRadius, playerCell, sortieTarget } from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { MouseEvent, RefObject } from "react";
import { paintOcean, readInk } from "../game/oceanPaint";
import type { Ink, OceanScene } from "../game/oceanPaint";
import { placeLine } from "../game/coords";
import type { CutShow } from "../game/cutTargets";
import type { CutTrip } from "../game/cutTrips";
import { noteGesture } from "../game/gestures";
import { beingAt, higherBeings, oceanBeings } from "../game/mapBeings";
import type { Being } from "../game/mapBeings";
import { SHOW_ALL } from "../game/mapFilter";
import type { MapFilter } from "../game/mapFilter";
import type { Box } from "../game/mapBoxes";
import { RING_PX } from "../game/mapLabels";
import { isLineCovered } from "../game/oceanLabels";
import { nearGround } from "../game/nearGround";
import type { NearGround, NearPlaced } from "../game/nearGround";
import { oceanCrowd, oceanScene } from "../game/oceanScene";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useFrame } from "../game/useFrame";
import { useSteady } from "../game/useSteady";
import { useWorldCamera } from "../game/useWorldCamera";
import type { WorldCameraControl } from "../game/useWorldCamera";
import { cellSize, inWindow, isTouchable, seenWindow, SPAN } from "../game/worldView";
import type { WorldCamera, WorldFrame } from "../game/worldView";
import type { CutOpen } from "./CutSheets";
import { MapHome } from "./MapHome";
import { MapMarks } from "./MapMarks";
import { MapTrips } from "./MapTrips";
import { OceanSpots } from "./OceanSpots";
import { LineIcon } from "./LineIcon";

const MINUTE_MS = 60_000;
const ZONES = 5;
const NO_NEAR: readonly NearPlaced[] = [];
const NO_QUIET: readonly Box[] = [];

export interface MapAim {
  readonly spot: OceanCell | null;
  readonly close: boolean;
}

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly show: CutShow;
  readonly filter: MapFilter;
  readonly trips: readonly CutTrip[];
  readonly mark: OceanCell | null;
  readonly aim: MapAim | null;
  readonly kept: RefObject<WorldCamera | null>;
  readonly moving: boolean;
  readonly onOpen: (open: CutOpen) => void;
  readonly onPick: (cell: OceanCell) => void;
  readonly tools: number;
  readonly dock: number;
  readonly onHome: () => void;
}

interface Boards {
  readonly canvas: RefObject<HTMLCanvasElement | null>;
  readonly ruler: RefObject<HTMLCanvasElement | null>;
  readonly layer: RefObject<HTMLDivElement | null>;
  readonly line: RefObject<HTMLParagraphElement | null>;
}

function readyContext(
  board: RefObject<HTMLCanvasElement | null>,
  size: WorldFrame,
): CanvasRenderingContext2D | null {
  const ctx = board.current?.getContext("2d") ?? null;
  if (ctx === null || size.width === 0) return null;
  const sharp = Math.min(2, globalThis.devicePixelRatio);
  const [wide, high] = [Math.round(size.width * sharp), Math.round(size.height * sharp)];
  if (ctx.canvas.width !== wide) ctx.canvas.width = wide;
  if (ctx.canvas.height !== high) ctx.canvas.height = high;
  ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
  return ctx;
}

function usePainting(
  { canvas, ruler, layer, line }: Boards,
  view: WorldCameraControl,
  scene: OceanScene,
  frame: WorldFrame,
): void {
  const ink = useRef<Ink | null>(null);
  const shown = useRef(scene);
  shown.current = scene;
  const { settled, watch, look } = view;
  const draw = useCallback(
    (camera: WorldCamera, size: WorldFrame) => {
      const ctx = readyContext(canvas, size);
      const over = readyContext(ruler, size);
      const board = layer.current;
      if (ctx === null || over === null || board === null) return;
      const cell = cellSize(camera, size);
      board.style.setProperty("--cell", `${String(cell)}px`);
      board.style.transform = `translate(${String(size.width / 2 - camera.x * cell)}px, ${String(size.height / 2 - camera.y * cell)}px)`;
      ink.current ??= readInk(ZONES);
      const seen = shown.current;
      const names = paintOcean({ water: ctx, edges: over }, camera, size, seen, ink.current);
      line.current?.toggleAttribute("data-covered", isLineCovered(seen, camera, size, names));
    },
    [canvas, ruler, layer, line],
  );
  useEffect(() => watch(draw), [watch, draw]);
  useLayoutEffect(() => {
    draw(look(), frame);
  }, [draw, look, frame, settled, scene]);
}

function useGround(
  props: Props,
  all: readonly Being[],
  steady: PlayerState,
  frame: WorldFrame,
): NearGround {
  const { show, lang, tools, dock } = props;
  return useMemo(() => {
    const aimed = new Set(steady.sorties.map(sortieTarget));
    return nearGround(steady, { show, lang, beings: all, aimed, frame, tools, dock });
  }, [steady, show, lang, all, frame, tools, dock]);
}

function useBeings(props: Props): {
  readonly all: readonly Being[];
  readonly beings: readonly Being[];
  readonly faint: ReturnType<typeof higherBeings>;
} {
  const { state, show, filter } = props;
  const minute = Math.floor(state.now / MINUTE_MS);
  const { zone, tier, crowd } = state;
  const { x, y } = playerCell(state);
  const banner = state.alliance?.banner;
  const emptied = Object.keys(state.taken).length;
  const steady = useSteady(state, [minute, zone, x, y, tier, banner, emptied, crowd]);
  return useMemo(() => {
    const all = oceanBeings(steady, show, SHOW_ALL);
    return {
      all,
      beings: filter === SHOW_ALL ? all : oceanBeings(steady, show, filter),
      faint: higherBeings(steady, show, filter),
    };
  }, [steady, show, filter]);
}

export function OceanView(props: Props) {
  const { state, lang, show, trips, onOpen, aim, kept } = props;
  const { x, y } = playerCell(state);
  const home = useMemo(() => ({ x, y }), [x, y]);
  const { all, beings, faint } = useBeings(props);
  const clip = useRef<HTMLDivElement>(null);
  const frame = useFrame(clip);
  const steady = useSteady(state, [beings, state.sorties.map(sortieTarget).join(" ")]);
  const ground = useGround(props, all, steady, frame);
  const view = useWorldCamera({ start: kept.current ?? ground.start, clip, frame });
  const { settled, go } = view;
  const startNow = useRef(ground.start);
  startNow.current = ground.start;
  useEffect(() => {
    if (frame.width > 0) kept.current = settled;
  }, [kept, frame, settled]);
  useEffect(() => {
    if (aim === null) return;
    const start = startNow.current;
    go(aim.spot ?? start, aim.close ? start.span : undefined);
  }, [aim, go]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ruler = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLParagraphElement>(null);
  const cell = cellSize(settled, frame);
  const touchable = isTouchable(settled, frame);
  const { mark } = props;
  const { move } = state;
  const marks = useMemo(() => [mark, move].filter((spot) => spot !== null), [mark, move]);
  const near = cell >= ground.foldBelow ? ground.placed : NO_NEAR;
  const quiet = Math.abs(settled.span - ground.start.span) < 0.5 ? ground.quiet : NO_QUIET;
  const crowd = useMemo(
    () => oceanCrowd(steady, { show, lang, beings, cell, touchable, marks, near, quiet }),
    [steady, show, lang, beings, cell, touchable, marks, near, quiet],
  );
  const { tools, dock } = props;
  const words = touchable ? placeLine(lang, home, state.zone) : translate(lang, "label.worldHint");
  const scene = useMemo(
    () => oceanScene(steady, crowd, { lang, faint, cell, tools: { tools, dock }, line: words }),
    [steady, lang, crowd, faint, cell, tools, dock, words],
  );
  usePainting({ canvas, ruler, layer, line }, view, scene, frame);
  const placed = useMemo(
    () => new Map([...beings, ...near, ...crowd.guests].map((spot) => [spot.id, spot])),
    [beings, near, crowd],
  );
  const touch = (event: MouseEvent): void => {
    if (view.wasDragged() || !touchable) return;
    const point = view.cellUnder(event.clientX, event.clientY);
    const near = beingAt(beings, point, RING_PX / 2 / cell);
    if (near !== null) {
      onOpen({ type: "target", id: near.id });
      return;
    }
    const spot = { x: Math.round(point.x), y: Math.round(point.y) };
    if (!props.moving || Math.hypot(spot.x, spot.y) > oceanRadius()) return;
    noteGesture("mapPickCell");
    props.onPick(spot);
  };
  const seen = seenWindow(settled, frame, 0);
  const act = (run: () => void) => (): void => {
    if (!view.wasDragged()) run();
  };
  return (
    <div
      className={`map-ocean${touchable ? "" : " is-far"}`}
      ref={clip}
      {...view.handlers}
      data-testid="map-ocean-view"
    >
      <canvas ref={canvas} aria-hidden="true" onClick={touch} />
      <canvas ref={ruler} className="map-ruler" aria-hidden="true" />
      <div className="map-layer" ref={layer}>
        <OceanSpots
          state={state}
          lang={lang}
          standing={crowd.standing}
          trips={trips}
          camera={settled}
          frame={frame}
          onOpen={onOpen}
          act={act}
          onSeen={go}
        />
        <MapMarks
          state={state}
          lang={lang}
          mark={mark}
          onMove={props.moving ? props.onPick : null}
        />
        <MapHome
          x={home.x}
          y={home.y}
          state={state}
          label={translate(lang, "label.backToCell")}
          testId="map-home-ocean"
          onOpen={act(props.onHome)}
        />
        <MapTrips
          isTimed={(spot) => !touchable || (near.length === 0 && !inWindow(seen, spot))}
          trips={trips}
          lang={lang}
          home={home}
          placed={placed}
        />
      </div>
      <p className="map-line" ref={line} data-testid="map-line">
        {words}
      </p>
      <OceanZoom lang={lang} view={view} />
    </div>
  );
}

function OceanZoom({ lang, view }: { readonly lang: Lang; readonly view: WorldCameraControl }) {
  const { span } = view.settled;
  return (
    <div className="map-zoom">
      <button
        type="button"
        className="glyph-button cut-round"
        aria-label={translate(lang, "action.zoomIn")}
        data-testid="zoom-in"
        disabled={span <= SPAN.min}
        onClick={view.zoomIn}
      >
        <LineIcon name="zoomIn" />
      </button>
      <button
        type="button"
        className="glyph-button cut-round"
        aria-label={translate(lang, "action.zoomOut")}
        data-testid="zoom-out"
        disabled={span >= SPAN.max}
        onClick={view.zoomOut}
      >
        <LineIcon name="zoomOut" />
      </button>
    </div>
  );
}
