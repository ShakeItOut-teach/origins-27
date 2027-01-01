import { closedRanks } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order, OrganelleId, TroopId } from "@o27/data";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { armyLines, openTroopLike, openingPick, pickedTroop } from "../game/army";
import { readLastBirth, saveLastBirth } from "../game/birthMemory";
import {
  asOffered,
  birthCount,
  hungerMore,
  notePick,
  sendAsked,
  showsDefense,
} from "../game/centrosomeView";
import type { Asked } from "../game/centrosomeView";
import { noteGesture } from "../game/gestures";
import { livingTroops } from "../game/livingTroops";
import { deviceShelf } from "../game/shelf";
import { saveLastSplice } from "../game/spliceMemory";
import type { Place } from "../game/tabs";
import type { Lang } from "../game/text";
import type { useLegend } from "../game/useLegend";
import { ArmyPicker } from "./ArmyPicker";
import { BirthList, BirthQueue } from "./BirthQueue";
import { CentrosomeHelp } from "./CentrosomeHelp";
import { TroopStage } from "./TroopStage";
import { TroopTray } from "./TroopTray";
import "./TroopPanel.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly legend: ReturnType<typeof useLegend>;
  readonly onOrder: (order: Order) => boolean | undefined;
  readonly onResearch: () => void;
  readonly onOpen: (id: OrganelleId) => void;
  readonly onGo: (place: Place) => void;
  readonly notes: ReactNode;
  readonly children: ReactNode;
}

export function CentrosomePanel(props: Props) {
  const { state, lang, legend, onOrder, onResearch, onOpen, onGo } = props;
  const [last] = useState(() => readLastBirth(deviceShelf()));
  const [chosen, setChosen] = useState(() => openingPick(state, last));
  const [touched, setTouched] = useState(false);
  const [asked, setAsked] = useState<Asked>(() => asOffered(state));
  const [queueOpen, setQueueOpen] = useState(false);
  if (queueOpen && state.training === null) setQueueOpen(false);
  const fieldRef = useRef<HTMLInputElement>(null);
  const lines = useMemo(() => armyLines(state), [state]);
  const picked = pickedTroop(lines, chosen);
  const level = lines.flatMap((line) => line.levels).find((one) => one.troop === picked);
  const closed =
    closedRanks(state).find((rank) => picked !== null && rank.troops.includes(picked)) ?? null;

  const offered =
    picked !== null && asked.by === "offered" ? birthCount(state, picked, asked) : null;

  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (offered !== null && field !== null && document.activeElement === field) field.select();
  }, [picked, offered]);

  const launch = (troop: TroopId, sent: Asked): void => {
    if (!touched && troop === last) noteGesture("birthLast");
    sendAsked(state, troop, sent, onOrder);
    saveLastBirth(deviceShelf(), troop);
    if (sent.by !== "one") setAsked(asOffered(state));
    if (legend.open) legend.toggle();
  };
  const onSplice = (troop: TroopId): void => {
    noteGesture("spliceFromNursery");
    saveLastSplice(deviceShelf(), troop);
    onOpen("spliceosome");
  };
  const defends = showsDefense(state);
  const first = asOffered(state);
  const picker = useMemo(() => {
    if (picked === null) return null;
    const onPick = (troop: TroopId): void => {
      notePick(lines, troop);
      setChosen(troop);
      setTouched(true);
      setQueueOpen(false);
      if (troop !== picked) setAsked(first);
    };
    const known = lines
      .filter((line) => line.open && line.lead !== picked)
      .map((line) => line.lead);
    return (
      <ArmyPicker
        {...{ lang, lines, picked, defends, onPick }}
        living={livingTroops(level?.open === true ? [picked, ...known] : known, picked)}
      />
    );
  }, [lang, lines, picked, defends, level, first]);
  const queue = useMemo(
    () => <BirthQueue {...{ state, lang, onOrder }} open={queueOpen} onOpen={setQueueOpen} />,
    [state, lang, onOrder, queueOpen],
  );
  if (picked === null || level === undefined) return null;
  const listed = queueOpen && state.training !== null;
  return (
    <div className="troops" data-testid="troops">
      <div className="troops-why" data-testid="troops-why">
        {props.notes}
      </div>
      {legend.open ? (
        <div className="troops-view is-help" data-testid="troops-view">
          <CentrosomeHelp
            {...{ state, lang, legend, picked }}
            short={hungerMore(state, picked, birthCount(state, picked, asked), lang).short}
            drawn={openTroopLike(lines, picked)}
          />
        </div>
      ) : (
        <div className="troops-view" data-testid="troops-view">
          <div className="troops-works">{props.children}</div>
          {listed ? (
            <BirthList {...{ state, lang }} />
          ) : (
            <TroopStage {...{ state, lang, level, closed, onSplice }} />
          )}
          {picker}
          {queue}
        </div>
      )}
      <TroopTray
        {...{ state, lang, asked, fieldRef, closed, onOpen, onGo, onResearch }}
        troop={picked}
        onAsked={setAsked}
        onLaunch={(sent) => {
          launch(picked, sent);
        }}
      />
    </div>
  );
}
