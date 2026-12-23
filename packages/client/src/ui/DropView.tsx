import { ZONE_COUNT } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useMemo, useRef } from "react";
import type { CSSProperties } from "react";
import { targetName } from "../game/cutTargets";
import type { CutShow } from "../game/cutTargets";
import { targetLine, targetVoice, tripLine } from "../game/cutText";
import type { IconLine } from "../game/cutText";
import type { CutTrip } from "../game/cutTrips";
import { dropScene } from "../game/dropScene";
import type { Box } from "../game/mapBoxes";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { waterToken } from "../game/tokens";
import { useFrame } from "../game/useFrame";
import type { CutOpen } from "./CutSheets";
import { MapHome } from "./MapHome";
import { MapSpot } from "./MapSpot";
import { MapTrips } from "./MapTrips";

const TOOL_PX = 56;

function lighter(zone: number, by: number): number {
  return zone >= ZONE_COUNT ? zone : Math.min(ZONE_COUNT - 1, zone + by);
}

function cornersOf(width: number, height: number, tools: number, dock: number): Box[] {
  const [up, down] = [tools * TOOL_PX, dock * TOOL_PX];
  return [
    { x: width - TOOL_PX / 2, y: up / 2, width: TOOL_PX, height: up },
    { x: TOOL_PX / 2, y: height - down / 2, width: TOOL_PX, height: down },
  ];
}

export function DropView(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly show: CutShow;
  readonly trips: readonly CutTrip[];
  readonly tools: number;
  readonly dock: number;
  readonly onOpen: (open: CutOpen) => void;
  readonly onHome: () => void;
}) {
  const { state, lang, show, trips, onOpen } = props;
  const clip = useRef<HTMLDivElement>(null);
  const frame = useFrame(clip);
  const corners = useMemo(
    () => cornersOf(frame.width, frame.height, props.tools, props.dock),
    [frame, props.tools, props.dock],
  );
  const scene = dropScene(state, show, lang, frame, corners);
  const home = { x: frame.width / 2, y: frame.height / 2 };
  const guestLine = (id: string): IconLine | null => {
    const trip = trips.find((entry) => entry.target === id);
    return trip === undefined ? null : tripLine(trip, lang);
  };
  const look = {
    "--cell": "1px",
    "--cut-field": `var(${waterToken(state.zone)})`,
    "--cut-middle": `var(${waterToken(lighter(state.zone, 1))})`,
    "--cut-near": `var(${waterToken(lighter(state.zone, 2))})`,
  } as CSSProperties;
  return (
    <div className="map-drop" ref={clip} style={look} data-testid="map-drop-view">
      {frame.width > 0 && (
        <>
          {scene.targets.map((target) => {
            const spot = scene.spots.get(target.id);
            if (spot === undefined) return null;
            const trip = trips.find((entry) => entry.target === target.id);
            const name = targetName(target, lang);
            const line = targetLine(target, trip, lang);
            return (
              <MapSpot
                key={target.id}
                {...spot}
                id={target.id}
                testId={`cut-target-${target.kind}`}
                side={target.side}
                art={target.art}
                name={name}
                voice={fillText(translate(lang, "cut.target"), {
                  n: targetVoice(name, target, lang),
                  s: line.voice,
                })}
                label="below"
                level={null}
                resting={target.restingMs > 0 && trip === undefined ? line.text : null}
                timed
                trip={trip === undefined ? null : line}
                onOpen={() => {
                  onOpen({ type: "target", id: target.id });
                }}
              />
            );
          })}
          {scene.guests.map((march) => {
            const spot = scene.spots.get(march.id);
            if (spot === undefined) return null;
            return (
              <MapSpot
                key={march.id}
                {...spot}
                id={march.id}
                testId="map-guest"
                side={march.side}
                art={march.art}
                name={march.name}
                voice={march.voice}
                label="below"
                level={null}
                resting={null}
                timed
                trip={guestLine(march.id)}
                onOpen={() => {
                  onOpen(march.opens ? { type: "target", id: march.id } : { type: "marches" });
                }}
              />
            );
          })}
          <MapHome
            {...home}
            state={state}
            label={translate(lang, "label.backToCell")}
            testId="map-home"
            onOpen={props.onHome}
          />
          <MapTrips
            isTimed={() => false}
            trips={trips}
            lang={lang}
            home={home}
            placed={scene.spots}
          />
        </>
      )}
    </div>
  );
}
