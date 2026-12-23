import type { PlayerState } from "@o27/core";
import { targetName } from "../game/cutTargets";
import { targetLine, targetVoice, tripLine } from "../game/cutText";
import type { CutTrip } from "../game/cutTrips";
import { beingTarget } from "../game/mapBeings";
import type { Stander } from "../game/oceanScene";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { inWindow, seenWindow } from "../game/worldView";
import type { WorldCamera, WorldFrame } from "../game/worldView";
import type { CutOpen } from "./CutSheets";
import { MapSpot } from "./MapSpot";

const AROUND = 0.3;
const INSIDE = -0.08;

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly standing: readonly Stander[];
  readonly trips: readonly CutTrip[];
  readonly camera: WorldCamera;
  readonly frame: WorldFrame;
  readonly onOpen: (open: CutOpen) => void;
  readonly act: (run: () => void) => () => void;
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
  const { state, lang, stander, onOpen, act } = props;
  const { item, guest, isNear = false } = stander;
  const at = item ?? guest;
  const trip = props.trips.find((entry) => entry.target === at.id);
  const away = !inWindow(seenWindow(props.camera, props.frame, INSIDE), at);
  const seen = (): void => {
    if (away) props.onSeen({ x: at.x, y: at.y });
  };
  if (item === null) {
    const { march } = guest;
    const way = trip === undefined ? null : tripLine(trip, lang);
    return (
      <MapSpot
        x={guest.x}
        y={guest.y}
        id={guest.id}
        testId="map-guest"
        side={march.side}
        art={march.art}
        name={march.name}
        voice={
          way === null
            ? march.voice
            : fillText(translate(lang, "cut.target"), { n: march.name, s: way.voice })
        }
        label={stander.label}
        away={away}
        fit={isNear ? "visit" : "free"}
        level={null}
        resting={null}
        timed={false}
        trip={way}
        onOpen={act(() => {
          onOpen(march.opens ? { type: "target", id: march.id } : { type: "marches" });
        })}
        onSeen={seen}
      />
    );
  }
  const target = beingTarget(state, item);
  const name = targetName(target, lang);
  const line = targetLine(target, trip, lang);
  return (
    <MapSpot
      x={item.x}
      y={item.y}
      id={item.id}
      testId={`cut-target-${item.kind}`}
      side={item.side}
      art={target.art}
      name={name}
      voice={fillText(translate(lang, "cut.target"), {
        n: targetVoice(name, target, lang),
        s: line.voice,
      })}
      label={stander.label}
      away={away}
      fit={isNear ? "near" : "free"}
      level={item.kind === "predator" ? item.predator.level + 1 : null}
      resting={target.restingMs > 0 && trip === undefined ? line.text : null}
      timed={false}
      trip={trip === undefined ? null : line}
      onOpen={act(() => {
        onOpen({ type: "target", id: item.id });
      })}
      onSeen={seen}
    />
  );
}
