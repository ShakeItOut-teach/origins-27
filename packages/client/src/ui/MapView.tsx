import { descentOffer, playerCell } from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { memo, useCallback, useMemo, useRef, useState } from "react";
import { cutTrips } from "../game/cutTrips";
import { useTripLeaves } from "../game/useTripLeaves";
import { noteGesture } from "../game/gestures";
import { useKeptOpen } from "../game/keptOpen";
import { SHOW_ALL } from "../game/mapFilter";
import { focusMove, useFocusSpot } from "../game/mapFocus";
import { rivalAsked } from "../game/mapBeings";
import { dockTools, topTools } from "../game/mapTools";
import type { ListenRefusals } from "../game/orderQueue";
import { refocus } from "../game/refocus";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isOrderOpen } from "../game/unlock";
import { useCellMoved } from "../game/useCellMoved";
import { useDescentRefused } from "../game/useDescentRefused";
import { useMapThread } from "../game/useMapThread";
import type { MapThread } from "../game/useMapThread";
import { useBackKey } from "../game/useBackKey";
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
  readonly isSettled: boolean;
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly showPrey: boolean;
  readonly showWorld: boolean;
  readonly showPredators: boolean;
  readonly onOrder: (order: Order) => boolean;
  readonly onOpenStore: () => void;
  readonly onHome: () => void;
  readonly onRefused: ListenRefusals;
}

const toLegend = (): void => {
  refocus('[data-testid="cut-legend-open"]', { preventScroll: true });
};

function MapViewNow(props: Props) {
  const { state, lang, hidden } = props;
  const { showPrey, showWorld, showPredators } = props;
  const show = useMemo(
    () => ({ prey: showPrey, world: showWorld, predators: showPredators }),
    [showPrey, showWorld, showPredators],
  );
  const thread = useMapThread(state, showWorld, hidden || !props.isSettled);
  const { ocean } = thread;
  const [open, setOpen] = useKeptOpen<CutOpen>(!hidden);
  const [table, setTable] = useState(false);
  const [notice, setNotice] = useState(false);
  const [filter, setFilter] = useState(SHOW_ALL);
  const [mark, setMark] = useState<OceanCell | null>(null);
  const [aim, setAim] = useState<MapAim | null>(null);
  const [sort, setSort] = useState<CutSort>("trip");
  const kept = useRef<WorldCamera | null>(null);
  const trips = useTripLeaves(cutTrips(state), state.now);
  const shown = filter.marches || !ocean ? trips : [];
  const goTo = (spot: OceanCell, close = false): void => {
    setAim({ spot: { x: spot.x, y: spot.y }, close });
  };
  const toStart = (): void => {
    setAim({ spot: null, close: true });
  };
  const focus = useRef<(spot: OceanCell, marked: boolean, id?: string) => void>(() => undefined);
  focus.current = (spot, marked, id) => {
    const found = showWorld ? rivalAsked(state, spot, id) : null;
    const move = focusMove(marked, found, showWorld);
    if (move === null || !showWorld) return;
    setTable(false);
    if (move.kind === "center") toStart();
    else goTo(spot, true);
    if (move.kind === "open") setOpen({ type: "target", id: move.id });
    if (move.kind === "mark") setMark(spot);
    if (marked) toLegend();
  };
  useCellMoved(playerCell(state), () => {
    kept.current = null;
    toStart();
  });
  useFocusSpot(
    useCallback((spot, marked, id) => {
      focus.current(spot, marked, id);
    }, []),
    hidden,
  );
  const leaveTable = (): void => {
    setTable(false);
    toLegend();
  };
  useBackKey(leaveTable, Number(table && !hidden));
  const pick = (cell: OceanCell): void => {
    setMark(cell);
    setOpen({ type: "cell", cell });
  };
  const shared = { state, lang, show, hidden, onOpen: setOpen, onHome: props.onHome };
  return (
    <>
      <section
        className="map-view"
        data-testid="map"
        aria-label={translate(lang, ocean ? "map.ocean" : "map.drop")}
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
              onBack={leaveTable}
            />
          )
        ) : (
          <>
            {ocean ? (
              <OceanView
                {...shared}
                filter={filter}
                trips={shown}
                mark={mark}
                aim={aim}
                kept={kept}
                moving={isOrderOpen("moveCell", state.tier)}
                isZoneOpen={open?.type === "rise"}
                onPick={pick}
                tools={topTools(state, true).length}
                dock={dockTools(state, true).length}
              />
            ) : (
              <DropView
                {...shared}
                trips={trips}
                tools={topTools(state, false).length}
                dock={dockTools(state, false).length}
              />
            )}
            <MapTools
              key={String(hidden)}
              state={state}
              lang={lang}
              world={ocean}
              filter={filter}
              onTable={() => {
                noteGesture("mapTable");
                setAim(null);
                setTable(true);
                refocus('[data-testid="cut-table-back"]', { preventScroll: true });
              }}
              onFilter={setFilter}
              onGoTo={(spot) => {
                setMark(spot);
                goTo(spot);
              }}
              onYou={() => {
                toStart();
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
          goTo(cell, true);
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
  const forget = useDescentRefused(props.onRefused, { now: state.now, hidden }, (refused) => {
    if (descentOffer(state) !== null) props.onOpen({ type: "rise", refused });
  });
  const send = (order: Order): boolean => {
    if (order.type === "descend") forget();
    return props.onOrder(order);
  };
  return (
    <>
      {open !== null && <CutSheets {...props} open={open} onOrder={send} />}
      {!hidden && props.notice && <AutoHarvestWindow lang={lang} onClose={props.onNoticeClose} />}
      {!hidden && open === null && !props.notice && moment !== null && (
        <CutMomentCard
          state={state}
          lang={lang}
          moment={moment}
          onClose={() => {
            thread.endMoment();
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
