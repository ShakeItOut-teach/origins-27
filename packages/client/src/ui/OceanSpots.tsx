import type { PlayerState } from "@o27/core";
import type { CutTrip } from "../game/cutTrips";
import { beingTarget } from "../game/mapBeings";
import type { Stander } from "../game/oceanScene";
import { guestFacts, targetFacts } from "../game/spotFacts";
import type { Lang } from "../game/text";
import { inWindow, seenWindow } from "../game/worldView";
import type { Window, WorldCamera, WorldFrame } from "../game/worldView";
import type { CutOpen } from "./CutSheets";
import { MapSpot } from "./MapSpot";

const AROUND = 0.3;

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly standing: readonly Stander[];
  readonly trips: readonly CutTrip[];
  readonly camera: WorldCamera;
  readonly frame: WorldFrame;
  readonly inside: Window;
  readonly onOpen: (open: CutOpen) => void;
  readonly onSeen: (spot: { readonly x: number; readonly y: number }) => void;
}

export function OceanSpots(props: Props) {
  const { camera, frame } = props;
  const around = seenWindow(camera, frame, AROUND);
  return props.standing
    .filter(({ item, guest }) => inWindow(around, item ?? guest))
    .map((stander) => (
      <OceanSpot key={(stander.item ?? stander.guest).id} {...props} stander={stander} />
    ));
}

function OceanSpot(props: Props & { readonly stander: Stander }) {
  const { state, lang, stander, onOpen } = props;
  const { item, guest, isNear = false } = stander;
  const at = item ?? guest;
  const trip = props.trips.find((entry) => entry.target === at.id);
  const away = !inWindow(props.inside, at);
  const seen = (): void => {
    props.onSeen({ x: at.x, y: at.y });
  };
  if (item === null) {
    const { march } = guest;
    const facts = guestFacts(march, trip, lang);
    return (
      <MapSpot
        x={guest.x}
        y={guest.y}
        id={guest.id}
        testId="map-guest"
        side={march.side}
        art={march.art}
        name={march.name}
        voice={facts.voice}
        label={stander.label}
        away={away}
        fit={isNear ? "visit" : "free"}
        level={null}
        resting={null}
        timed={false}
        trip={facts.trip}
        onOpen={() => {
          onOpen(facts.open);
        }}
        onSeen={seen}
      />
    );
  }
  const target = beingTarget(state, item);
  const facts = targetFacts(target, trip, lang);
  return (
    <MapSpot
      x={item.x}
      y={item.y}
      id={item.id}
      testId={`cut-target-${item.kind}`}
      side={item.side}
      art={target.art}
      name={facts.name}
      voice={facts.voice}
      label={stander.label}
      away={away}
      fit={isNear ? "near" : "free"}
      level={item.kind === "predator" ? item.predator.level + 1 : null}
      resting={facts.resting}
      timed={false}
      trip={facts.trip}
      isProtected={target.isProtected}
      onOpen={() => {
        onOpen({ type: "target", id: item.id });
      }}
      onSeen={seen}
    />
  );
}
