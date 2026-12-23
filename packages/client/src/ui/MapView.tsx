import { playerCell } from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { memo, useCallback, useMemo, useRef, useState } from "react";
import { cutTrips } from "../game/cutTrips";
import { noteGesture } from "../game/gestures";
import { useKeptOpen } from "../game/keptOpen";
import { SHOW_ALL } from "../game/mapFilter";
import { focusMove, useFocusSpot } from "../game/mapFocus";
import { rivalAtCell } from "../game/mapBeings";
import { dropDockCount, dropToolCount } from "../game/mapTools";
import { refocus } from "../game/refocus";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isOrderOpen } from "../game/unlock";
import { useMapThread } from "../game/useMapThread";
import type { MapThread } from "../game/useMapThread";
import { SPAN } from "../game/worldView";
import type { WorldCamera } from "../game/worldView";
import { AutoHarvestWindow } from "./AutoHarvestWindow";
import { CutMomentCard } from "./CutMomentCard";
import { CutSheets } from "./CutSheets";
import type { CutOpen } from "./CutSheets";
import { CutTable } from "./CutTable";
import type { CutSort } from "./CutTable";
import { DropView } from "./DropView";
import { MapTools } from "./MapTools";
import { OceanView } from "./OceanView";
import type { MapAim } from "./OceanView";
import "./SideShape.css";
import "./MapView.css";
import "./CutChrome.css";

interface Props {
  readonly hidden: boolean;
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly showPrey: boolean;
  readonly showWorld: boolean;
  readonly showPredators: boolean;
  readonly onOrder: (order: Order) => boolean;
  readonly onOpenStore: () => void;
  readonly onHome: () => void;
}

function MapViewNow(props: Props) {
  const { state, lang, hidden } = props;
  const { showPrey, showWorld, showPredators } = props;
  const show = useMemo(
    () => ({ prey: showPrey, world: showWorld, predators: showPredators }),
    [showPrey, showWorld, showPredators],
  );
  const thread = useMapThread(state.zone, showWorld, hidden);
  const { far } = thread;
  const [open, setOpen] = useKeptOpen<CutOpen>(!hidden);
  const [table, setTable] = useState(false);
  const [notice, setNotice] = useState(false);
  const [filter, setFilter] = useState(SHOW_ALL);
  const [mark, setMark] = useState<OceanCell | null>(null);
  const [aim, setAim] = useState<MapAim | null>(null);
  const [sort, setSort] = useState<CutSort>("trip");
  const kept = useRef<WorldCamera | null>(null);
  const trips = cutTrips(state);
  const shown = filter.marches || !far ? trips : [];
  const goTo = (spot: OceanCell, span: number | null = null): void => {
    setAim({ spot: { x: spot.x, y: spot.y }, span });
  };
  const focus = useRef<(spot: OceanCell, marked: boolean) => void>(() => undefined);
  focus.current = (spot, marked) => {
    const found = showWorld ? (rivalAtCell(state, spot)?.id ?? null) : null;
    const move = focusMove(marked, found, showWorld);
    if (move === null || !showWorld) return;
    setTable(false);
    thread.setFar(true);
    goTo(spot, SPAN.start);
    if (move.kind === "open") setOpen({ type: "target", id: move.id });
    if (move.kind === "mark") setMark(spot);
  };
  useFocusSpot(
    useCallback((spot, marked) => {
      focus.current(spot, marked);
    }, []),
    hidden,
  );
  const pick = (cell: OceanCell): void => {
    setMark(cell);
    setOpen({ type: "cell", cell });
  };
  return (
    <>
      <section
        className="map-view"
        data-testid="map"
        aria-label={translate(lang, far ? "map.ocean" : "map.drop")}
        hidden={hidden}
      >
        {table ? (
          !hidden && (
            <CutTable
              state={state}
              lang={lang}
              show={show}
              sort={sort}
              onSort={setSort}
              onOpen={setOpen}
              onBack={() => {
                setTable(false);
                refocus('[data-testid="map-to-table"]', { preventScroll: true });
              }}
            />
          )
        ) : (
          <>
            {far ? (
              <OceanView
                state={state}
                lang={lang}
                show={show}
                filter={filter}
                trips={shown}
                mark={mark}
                aim={aim}
                kept={kept}
                moving={isOrderOpen("moveCell", state.tier)}
                onOpen={setOpen}
                onPick={pick}
                onDrop={() => {
                  thread.setFar(false);
                }}
              />
            ) : (
              <DropView
                state={state}
                lang={lang}
                show={show}
                trips={trips}
                tools={dropToolCount(state, showWorld)}
                dock={dropDockCount(state)}
                onOpen={setOpen}
                onHome={props.onHome}
              />
            )}
            <MapTools
              state={state}
              lang={lang}
              world={showWorld}
              far={far}
              filter={filter}
              onFar={(next) => {
                noteGesture(next ? "mapOcean" : "mapDrop");
                setAim(null);
                thread.setFar(next);
              }}
              onTable={() => {
                noteGesture("mapTable");
                setAim(null);
                setTable(true);
              }}
              onFilter={setFilter}
              onGoTo={(spot) => {
                setMark(spot);
                goTo(spot);
              }}
              onYou={() => {
                goTo(playerCell(state));
              }}
              onOpen={setOpen}
              onOrder={props.onOrder}
              onAutoNotice={() => {
                setNotice(true);
              }}
            />
          </>
        )}
      </section>
      <MapOverlays
        {...props}
        thread={thread}
        open={open}
        notice={notice}
        onOpen={setOpen}
        onMoved={(cell) => {
          setOpen(null);
          setMark(null);
          goTo(cell, SPAN.start);
        }}
        onNoticeClose={() => {
          setNotice(false);
        }}
      />
    </>
  );
}

export function MapOverlays(
  props: Props & {
    readonly thread: MapThread;
    readonly open: CutOpen | null;
    readonly notice: boolean;
    readonly onOpen: (open: CutOpen | null) => void;
    readonly onMoved: (cell: OceanCell) => void;
    readonly onNoticeClose: () => void;
  },
) {
  const { state, lang, hidden, thread, open } = props;
  const { moment } = thread;
  return (
    <>
      {open !== null && <CutSheets {...props} open={open} />}
      {!hidden && props.notice && <AutoHarvestWindow lang={lang} onClose={props.onNoticeClose} />}
      {!hidden && open === null && !props.notice && moment !== null && (
        <CutMomentCard
          state={state}
          lang={lang}
          moment={moment}
          onClose={() => {
            thread.endMoment();
            thread.setFar(true);
          }}
          onHome={() => {
            thread.endMoment();
            props.onHome();
          }}
        />
      )}
    </>
  );
}

export const MapView = memo(MapViewNow, (prev, next) => prev.hidden && next.hidden);
