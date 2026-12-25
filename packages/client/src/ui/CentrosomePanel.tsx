import type { PlayerState } from "@o27/core";
import type { Order, OrganelleId, TroopId } from "@o27/data";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { armyView, keptArmy, openingPick, pickedTroop } from "../game/army";
import { readLastBirth, saveLastBirth } from "../game/birthMemory";
import { pickTroop } from "../game/centrosome";
import { ONE_BIRTH, hungerWith, sendAsked } from "../game/centrosomeView";
import type { Asked } from "../game/centrosomeView";
import { organelleIcon } from "../game/facts";
import { noteGesture } from "../game/gestures";
import { livingTroops } from "../game/livingTroops";
import { deviceShelf } from "../game/shelf";
import type { Place } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import type { useLegend } from "../game/useLegend";
import { ArmyFolds } from "./ArmyFolds";
import { BirthQueue } from "./BirthQueue";
import { CentrosomeHelp } from "./CentrosomeHelp";
import { TroopLine } from "./TroopLine";
import { TroopSummary } from "./TroopSummary";
import { TroopTiles } from "./TroopTiles";
import { TroopTray } from "./TroopTray";
import { UpgradeLine } from "./UpgradeLine";
import "./TroopPanel.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly legend: ReturnType<typeof useLegend>;
  readonly onOrder: (order: Order) => void;
  readonly onResearch: () => void;
  readonly onOpen: (id: OrganelleId) => void;
  readonly onGo: (place: Place) => void;
  readonly offer: ReactNode;
  readonly children: ReactNode;
}

export function CentrosomePanel(props: Props) {
  const { state, lang, legend, onOrder, onResearch, onOpen, onGo } = props;
  const [last] = useState(() => readLastBirth(deviceShelf()));
  const [opened] = useState(() => armyView(state, last));
  const [chosen, setChosen] = useState(() => openingPick(state, last));
  const [touched, setTouched] = useState(false);
  const [asked, setAsked] = useState<Asked>(ONE_BIRTH);
  const [oldOpen, setOldOpen] = useState(false);
  const fieldRef = useRef<HTMLInputElement>(null);
  const army = useMemo(() => keptArmy(opened, state), [opened, state]);
  const picked = pickedTroop(army, chosen, last);
  const living = useMemo(
    () =>
      livingTroops([...army.front, ...army.old.filter((id) => oldOpen || id === picked)], picked),
    [army, oldOpen, picked],
  );
  const hunger = hungerWith(state, picked, asked, lang);

  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (field !== null && document.activeElement === field) field.select();
  }, [picked]);

  const launch = (troop: TroopId, sent: Asked): void => {
    if (!touched && troop === last) noteGesture("birthLast");
    sendAsked(state, troop, sent, onOrder);
    saveLastBirth(deviceShelf(), troop);
    setAsked(ONE_BIRTH);
  };
  const tiles = useMemo(() => {
    const onPick = (troop: TroopId): void => {
      pickTroop(troop, setChosen);
      setTouched(true);
      if (troop !== picked) setAsked(ONE_BIRTH);
    };
    const shared = { state, lang, picked, living, onPick };
    return {
      front: <TroopTiles {...shared} troops={army.front} />,
      old: <TroopTiles {...shared} troops={army.old} id="troops-old" />,
    };
  }, [state, lang, army, picked, living]);
  const queue = useMemo(() => <BirthQueue {...{ state, lang, onOrder }} />, [state, lang, onOrder]);

  return (
    <div className="troops" data-testid="troops">
      <TroopSummary {...{ state, lang, hunger }} />
      <div className="troops-scroll" data-testid="troops-scroll">
        <CentrosomeHelp {...{ state, lang, legend, picked, hunger }} old={army.old} />
        {tiles.front}
        {queue}
        <div className="troop-lines">
          <ArmyFolds {...{ state, lang, oldOpen, onResearch }} old={army.old} onOld={setOldOpen}>
            {tiles.old}
          </ArmyFolds>
          {isVisible("rank2Troops", state.tier) && (
            <TroopLine
              icon={organelleIcon("reticulum")}
              label={translate(
                lang,
                isVisible("militaryResearch", state.tier) ? "research.seeDrills" : "ranks.title",
              )}
              testId="troops-research"
              onClick={onResearch}
            />
          )}
          {props.offer !== null && (
            <UpgradeLine {...{ state, lang, onOpen }}>{props.offer}</UpgradeLine>
          )}
        </div>
        {props.children}
      </div>
      {picked !== null && (
        <TroopTray
          {...{ state, lang, asked, fieldRef, onOpen, onGo }}
          troop={picked}
          alive={living.get(picked) ?? "still"}
          onAsked={setAsked}
          onLaunch={(sent) => {
            launch(picked, sent);
          }}
        />
      )}
    </div>
  );
}
