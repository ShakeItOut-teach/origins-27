import type { PlayerState } from "@o27/core";
import { useMemo, useRef } from "react";
import type { CSSProperties } from "react";
import { cellWash } from "../game/cutCell";
import type { CutShow } from "../game/cutTargets";
import type { CutTrip } from "../game/cutTrips";
import { dropMarks, dropScene, dropSpots } from "../game/dropScene";
import { targetFacts, guestFacts } from "../game/spotFacts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { dropGround, useSwimScene } from "../game/tripGround";
import { useFrame } from "../game/useFrame";
import { useSteady } from "../game/useSteady";
import type { CutOpen } from "./CutSheets";
import { MapHome } from "./MapHome";
import { MapSpot } from "./MapSpot";
import { MapSwim } from "./MapSwim";
import { MapTrips } from "./MapTrips";

export function DropView(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly show: CutShow;
  readonly trips: readonly CutTrip[];
  readonly tools: number;
  readonly dock: number;
  readonly hidden: boolean;
  readonly onOpen: (open: CutOpen) => void;
  readonly onHome: () => void;
}) {
  const { state, lang, show, trips, tools, dock, onOpen } = props;
  const clip = useRef<HTMLDivElement>(null);
  const frame = useFrame(clip);
  const scene = dropScene(state, show, lang);
  const steady = useSteady(state, dropMarks(state, scene));
  const spots = useMemo(
    () => dropSpots(steady, show, lang, { frame, tools, zoom: 0, dock }),
    [steady, show, lang, frame, tools, dock],
  );
  const ground = useMemo(
    () => dropGround(spots, frame, { tools, zoom: 0, dock }),
    [spots, frame, tools, dock],
  );
  const { home } = ground;
  const swims = useSwimScene(trips, spots, ground);
  const tripTo = (id: string): CutTrip | undefined => trips.find((entry) => entry.target === id);
  const look = {
    "--cell": "1px",
    "--drop-water": `var(--drop-water-${String(state.zone)})`,
  } as CSSProperties;
  return (
    <div className="map-drop" ref={clip} style={look} data-testid="map-drop-view">
      {frame.width > 0 && (
        <>
          {scene.targets.map((target) => {
            const spot = spots.get(target.id);
            if (spot === undefined) return null;
            const facts = targetFacts(target, tripTo(target.id), lang);
            return (
              <MapSpot
                key={target.id}
                x={spot.x}
                y={spot.y}
                id={target.id}
                testId={`cut-target-${target.kind}`}
                side={target.side}
                art={target.art}
                name={facts.name}
                voice={facts.voice}
                label={spot.isBare ? null : "below"}
                level={null}
                resting={facts.resting}
                timed
                trip={facts.trip}
                onOpen={() => {
                  onOpen({ type: "target", id: target.id });
                }}
              />
            );
          })}
          {scene.guests.map((march) => {
            const spot = spots.get(march.id);
            if (spot === undefined) return null;
            const facts = guestFacts(march, tripTo(march.id), lang);
            return (
              <MapSpot
                key={march.id}
                x={spot.x}
                y={spot.y}
                id={march.id}
                testId="map-guest"
                side={march.side}
                art={march.art}
                name={march.name}
                voice={facts.voice}
                label={spot.isBare ? null : "below"}
                level={null}
                resting={null}
                timed
                trip={facts.trip}
                onOpen={() => {
                  onOpen(facts.open);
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
          {swims.trips.length > 0 && (
            <MapSwim
              scene={swims}
              now={state.now}
              home={home}
              frame={frame}
              view={null}
              wash={cellWash(state)}
              hidden={props.hidden}
            />
          )}
          <MapTrips
            isTimed={() => false}
            trips={trips}
            swims={swims}
            lang={lang}
            home={home}
            placed={spots}
          />
        </>
      )}
    </div>
  );
}
