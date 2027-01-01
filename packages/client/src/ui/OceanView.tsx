import { playerCell, sortieTarget, ZONE_COUNT } from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";
import { paintOcean, readInk } from "../game/oceanPaint";
import type { Ink, OceanScene } from "../game/oceanPaint";
import { placeWords } from "../game/coords";
import { useCellClear } from "../game/cellClear";
import { cellWash } from "../game/cutCell";
import type { CutShow } from "../game/cutTargets";
import type { CutTrip } from "../game/cutTrips";
import { higherBeings, oceanBeings, oceanMarks, shownBeings } from "../game/mapBeings";
import type { Being } from "../game/mapBeings";
import { SHOW_ALL } from "../game/mapFilter";
import type { MapFilter } from "../game/mapFilter";
import type { Box } from "../game/mapBoxes";
import { isLineCovered, oceanShot } from "../game/oceanLabels";
import { nearGround } from "../game/nearGround";
import type { NearGround, NearPlaced } from "../game/nearGround";
import { oceanCrowd, oceanScene } from "../game/oceanScene";
import { readyBoard } from "../game/readyBoard";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { oceanGround, useSwimScene } from "../game/tripGround";
import { useFrame } from "../game/useFrame";
import { oceanTouch } from "../game/oceanTouch";
import { useSteady } from "../game/useSteady";
import { useWorldCamera } from "../game/useWorldCamera";
import type { WorldCameraControl } from "../game/useWorldCamera";
import { cellSize, inWindow, isAtStart, isTouchable, seenWindow, SPAN } from "../game/worldView";
import type { WorldCamera, WorldFrame } from "../game/worldView";
import type { CutOpen } from "./CutSheets";
import { MapHome } from "./MapHome";
import { MapMarks } from "./MapMarks";
import { MapSwim } from "./MapSwim";
import { MapTrips } from "./MapTrips";
import { OceanSpots } from "./OceanSpots";
import { OceanDots, OceanWater } from "./OceanTouch";
import { LineIcon } from "./LineIcon";

const INSIDE = -0.04;
const ZOOM_TOOLS = 2;
const NO_NEAR: readonly NearPlaced[] = [];
const NO_DOTS: readonly Being[] = [];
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
  readonly isZoneOpen: boolean;
  readonly onOpen: (open: CutOpen) => void;
  readonly onPick: (cell: OceanCell) => void;
  readonly tools: number;
  readonly dock: number;
  readonly hidden: boolean;
  readonly onHome: () => void;
}

interface OceanProps extends Props {
  readonly clip: RefObject<HTMLDivElement | null>;
  readonly frame: WorldFrame;
}

interface Boards {
  readonly canvas: RefObject<HTMLCanvasElement | null>;
  readonly ruler: RefObject<HTMLCanvasElement | null>;
  readonly layer: RefObject<HTMLDivElement | null>;
  readonly line: RefObject<HTMLParagraphElement | null>;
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
  const { watch, look } = view;
  const draw = useCallback(
    (camera: WorldCamera, size: WorldFrame) => {
      const ctx = readyBoard(canvas.current, size);
      const over = readyBoard(ruler.current, size);
      const board = layer.current;
      if (ctx === null || over === null || board === null) return;
      const cell = cellSize(camera, size);
      board.style.setProperty("--cell", `${String(cell)}px`);
      board.style.transform = `translate(${String(size.width / 2 - camera.x * cell)}px, ${String(size.height / 2 - camera.y * cell)}px)`;
      ink.current ??= readInk(ZONE_COUNT + 1);
      const seen = shown.current;
      const shot = oceanShot(seen, camera, size);
      const names = paintOcean({ water: ctx, edges: over }, shot, seen, ink.current);
      line.current?.toggleAttribute("data-covered", isLineCovered(seen, shot, names));
    },
    [canvas, ruler, layer, line],
  );
  useEffect(() => watch(draw), [watch, draw]);
  useLayoutEffect(() => {
    draw(look(), frame);
  }, [draw, look, frame, scene]);
}

function useGround(
  props: Props,
  all: readonly Being[],
  steady: PlayerState,
  { frame, line }: { readonly frame: WorldFrame; readonly line: readonly string[] },
): NearGround {
  const { show, lang, tools, dock } = props;
  return useMemo(() => {
    const aimed = new Set(steady.sorties.map(sortieTarget));
    return nearGround(steady, {
      show,
      lang,
      beings: all,
      aimed,
      frame,
      line,
      tools,
      dock,
      zoom: ZOOM_TOOLS,
    });
  }, [steady, show, lang, all, frame, line, tools, dock]);
}

function useBeings(props: Props): {
  readonly all: readonly Being[];
  readonly beings: readonly Being[];
  readonly faint: ReturnType<typeof higherBeings>;
} {
  const { state, show, filter } = props;
  const steady = useSteady(state, oceanMarks(state));
  const all = useMemo(() => oceanBeings(steady, show, SHOW_ALL), [steady, show]);
  const beings = useMemo(() => shownBeings(all, filter), [all, filter]);
  const faint = useMemo(() => higherBeings(steady, show, filter), [steady, show, filter]);
  return { all, beings, faint };
}

export function OceanView(props: Props) {
  const clip = useRef<HTMLDivElement>(null);
  const frame = useFrame(clip);
  return (
    <div className="map-ocean" ref={clip} data-testid="map-ocean-view">
      {frame.width > 0 && <Ocean {...props} clip={clip} frame={frame} />}
    </div>
  );
}

function useStart(
  view: WorldCameraControl,
  { aim, kept, frame }: Pick<OceanProps, "aim" | "kept" | "frame">,
  start: WorldCamera,
): boolean {
  const { settled, go, look, put } = view;
  const from = useRef(start);
  useLayoutEffect(() => {
    const was = from.current;
    from.current = start;
    if (was !== start && isAtStart(look(), was, frame)) put(start);
  }, [start, frame, look, put]);
  const atStart = isAtStart(settled, start, frame);
  useEffect(() => {
    kept.current = atStart ? null : settled;
  }, [kept, settled, atStart]);
  useEffect(() => {
    if (aim === null) return;
    go(aim.spot ?? from.current, aim.close ? from.current.span : undefined);
  }, [aim, go]);
  return atStart;
}

function Ocean(props: OceanProps) {
  const { state, lang, show, trips, onOpen, kept, clip, frame } = props;
  const { x, y } = playerCell(state);
  const home = useMemo(() => ({ x, y }), [x, y]);
  const { all, beings, faint } = useBeings(props);
  const { mark } = props;
  const { move } = state;
  const steady = useSteady(state, [
    all,
    state.sorties.map(sortieTarget).join(" "),
    move?.x,
    move?.y,
  ]);
  const here = useMemo(() => placeWords(lang, home, state.zone), [lang, home, state.zone]);
  const hint = useMemo(() => [translate(lang, "label.worldHint")], [lang]);
  const ground = useGround(props, all, steady, { frame, line: here });
  const view = useWorldCamera({ start: kept.current ?? ground.start, clip, frame });
  const { settled } = view;
  const atStart = useStart(view, props, ground.start);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ruler = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLParagraphElement>(null);
  const cell = cellSize(settled, frame);
  const touchable = isTouchable(settled, frame);
  const marks = useMemo(() => [mark, move].filter((spot) => spot !== null), [mark, move]);
  const near = cell >= ground.foldBelow ? ground.placed : NO_NEAR;
  const quiet = atStart ? ground.quiet : NO_QUIET;
  const crowd = useMemo(
    () => oceanCrowd(steady, { show, lang, beings, cell, touchable, marks, near, quiet }),
    [steady, show, lang, beings, cell, touchable, marks, near, quiet],
  );
  const { tools, dock } = props;
  const corners = { tools, zoom: ZOOM_TOOLS, dock };
  const sheet = { isOpen: props.isZoneOpen, clip, aim: props.aim, start: ground.start };
  useCellClear(view, { home, frame, corners }, sheet);
  const words = touchable ? here : hint;
  const scene = useMemo(() => {
    const room = { tools, zoom: ZOOM_TOOLS, dock };
    return oceanScene(steady, crowd, { lang, faint, cell, tools: room, line: words });
  }, [steady, lang, crowd, faint, cell, tools, dock, words]);
  usePainting({ canvas, ruler, layer, line }, view, scene, frame);
  const placed = useMemo(
    () => new Map([...beings, ...near, ...crowd.guests].map((spot) => [spot.id, spot])),
    [beings, near, crowd],
  );
  const floor = useMemo(
    () => oceanGround({ home, cell, frame, crowd, near: ground }),
    [home, cell, frame, crowd, ground],
  );
  const swims = useSwimScene(trips, placed, floor);
  const dots = touchable ? crowd.small : NO_DOTS;
  const touch = oceanTouch(view, frame, {
    beings,
    dots,
    moving: props.moving,
    onTarget: (id) => {
      onOpen({ type: "target", id });
    },
    onPick: props.onPick,
  });
  const seen = seenWindow(settled, frame, 0);
  const inside = seenWindow(settled, frame, INSIDE);
  const bring = (spot: OceanCell): void => {
    if (!inWindow(inside, spot)) view.go(spot);
  };
  return (
    <div className={`map-sea${touchable ? "" : " is-far"}`} {...view.handlers}>
      <canvas ref={canvas} aria-hidden="true" />
      <OceanWater lang={lang} moving={props.moving} onTouch={touch.water} />
      <canvas ref={ruler} className="map-ruler" aria-hidden="true" />
      {swims.trips.length > 0 && (
        <MapSwim
          scene={swims}
          now={state.now}
          home={home}
          frame={frame}
          view={view}
          wash={cellWash(state)}
          hidden={props.hidden}
        />
      )}
      <div className="map-layer" ref={layer} data-testid="map-layer" onClickCapture={touch.dot}>
        <OceanDots
          state={state}
          lang={lang}
          dots={dots}
          seen={seen}
          onOpen={onOpen}
          onSeen={bring}
        />
        <OceanSpots
          state={state}
          lang={lang}
          standing={crowd.standing}
          trips={trips}
          camera={settled}
          frame={frame}
          onOpen={onOpen}
          inside={inside}
          onSeen={bring}
        />
        <MapMarks
          state={state}
          lang={lang}
          mark={mark}
          onMove={props.moving ? props.onPick : null}
          onSeen={bring}
        />
        <MapHome
          x={home.x}
          y={home.y}
          state={state}
          lang={lang}
          size="icon"
          label={translate(lang, "label.backToCell")}
          testId="map-home-ocean"
          onOpen={props.onHome}
          onSeen={() => {
            bring(home);
          }}
        />
        <MapTrips
          isTimed={(spot, id) =>
            !touchable || !inWindow(seen, spot) || near.some((one) => one.id === id && one.isBare)
          }
          room={{ camera: settled, frame, scene: touchable ? scene : { ...scene, solid: [] } }}
          trips={trips}
          swims={swims}
          lang={lang}
          home={home}
          placed={placed}
        />
      </div>
      <MapLine line={line} lang={lang} words={words} />
      <OceanZoom lang={lang} view={view} />
    </div>
  );
}

function MapLine(props: {
  readonly line: RefObject<HTMLParagraphElement | null>;
  readonly lang: Lang;
  readonly words: readonly string[];
}) {
  const [name, ...facts] = props.words;
  return (
    <p className="map-line" ref={props.line} data-testid="map-line">
      {name}
      {facts.map((fact) => (
        <Fragment key={fact}>
          {translate(props.lang, "cut.listSep")}
          <span>{fact}</span>
        </Fragment>
      ))}
    </p>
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
