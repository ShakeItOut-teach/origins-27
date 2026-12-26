import type { TroopId } from "@o27/data";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ComponentProps } from "react";
import { pickedTroop } from "../game/army";
import { AS_OFFERED, showsDefense } from "../game/centrosomeView";
import type { Asked } from "../game/centrosomeView";
import { noteGesture } from "../game/gestures";
import { livingTroops } from "../game/livingTroops";
import { refocus } from "../game/refocus";
import { deviceShelf } from "../game/shelf";
import {
  openingSplice,
  spliceCount,
  spliceInto,
  spliceLines,
  spliceOrder,
  spliceView,
} from "../game/splice";
import { readLastSplice, saveLastSplice } from "../game/spliceMemory";
import { ArmyPicker } from "./ArmyPicker";
import type { CentrosomePanel } from "./CentrosomePanel";
import { SpliceHelp } from "./SpliceHelp";
import { SpliceList, SpliceQueue } from "./SpliceQueue";
import { SpliceStage } from "./SpliceStage";
import { SpliceTray } from "./SpliceTray";
import "./TroopPanel.css";

const LOT_LIST = "#births-list";

type Props = ComponentProps<typeof CentrosomePanel>;

function useSplice(state: Props["state"], top: boolean) {
  const [chosen, choose] = useState(() => openingSplice(state, readLastSplice(deviceShelf())));
  const lines = useMemo(() => spliceLines(state), [state]);
  const troop = pickedTroop(lines, chosen);
  const into = troop === null ? null : spliceInto(state, troop, top);
  const splice = useMemo(
    () => (troop === null || into === null ? null : { troop, into }),
    [troop, into],
  );
  return { lines, splice, choose };
}

export function SplicePanel(props: Props) {
  const { state, lang, legend, onOrder, onOpen, onGo } = props;
  const [top, setTop] = useState(false);
  const { lines, splice, choose } = useSplice(state, top);
  const [asked, setAsked] = useState<Asked>(AS_OFFERED);
  const [queueOpen, setQueueOpen] = useState(false);
  if (queueOpen && state.splicing === null) setQueueOpen(false);
  const fieldRef = useRef<HTMLInputElement>(null);
  const offered =
    splice !== null && asked.by === "offered" ? spliceCount(state, splice, asked) : null;
  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (offered !== null && field !== null && document.activeElement === field) field.select();
  }, [splice, offered]);

  const defends = showsDefense(state);
  const picker = useMemo(() => {
    if (splice === null) return null;
    const onPick = (next: TroopId): void => {
      noteGesture("spliceTroop");
      choose(next);
      setQueueOpen(false);
      if (next !== splice.troop) setAsked(AS_OFFERED);
    };
    const drawn = lines.map((line) => line.figure ?? line.lead).filter((id) => id !== splice.into);
    const living = new Map(livingTroops([splice.into, ...drawn], splice.into));
    living.delete(splice.into);
    return (
      <ArmyPicker
        {...{ lang, lines, defends, living, onPick }}
        picked={splice.troop}
        owned="splice.voice.free"
        hideLone
      />
    );
  }, [lang, lines, splice, choose, defends]);
  const queue = useMemo(
    () => <SpliceQueue {...{ state, lang, onOrder }} open={queueOpen} onOpen={setQueueOpen} />,
    [state, lang, onOrder, queueOpen],
  );
  if (splice === null) return null;

  const launch = (sent: Asked): void => {
    onOrder(spliceOrder(splice, sent.count));
    saveLastSplice(deviceShelf(), splice.troop);
    setAsked(AS_OFFERED);
    if (legend.open) legend.toggle();
  };
  const onTop = (next: boolean): void => {
    if (next) noteGesture("spliceTopOn");
    setTop(next);
    setQueueOpen(false);
    setAsked(AS_OFFERED);
  };
  const onQueue = (): void => {
    if (legend.open) legend.toggle();
    if (!queueOpen) noteGesture("splicesOpen");
    setQueueOpen(true);
    refocus(LOT_LIST);
  };
  const count = spliceCount(state, splice, asked);
  return (
    <div className="troops" data-testid="splices">
      <div className="troops-why" data-testid="troops-why">
        {props.notes}
      </div>
      {legend.open ? (
        <div className="troops-view is-help" data-testid="troops-view">
          <SpliceHelp
            {...{ state, lang, legend, splice }}
            view={spliceView(state, splice, count, lang)}
          />
        </div>
      ) : (
        <div className="troops-view" data-testid="troops-view">
          <div className="troops-works">{props.children}</div>
          {queueOpen ? (
            <SpliceList {...{ state, lang }} />
          ) : (
            <SpliceStage {...{ state, lang }} {...splice} />
          )}
          {picker}
          {queue}
        </div>
      )}
      <SpliceTray
        {...{ state, lang, splice, top, asked, fieldRef, onTop, onQueue, onOpen, onGo }}
        queueSeen={queueOpen && !legend.open}
        onAsked={setAsked}
        onLaunch={launch}
      />
    </div>
  );
}
