import type { PlayerState } from "@o27/core";
import type { Order, TroopId } from "@o27/data";
import { useLayoutEffect, useRef, useState } from "react";
import { armyView, keptArmy, openingPick, pickedTroop } from "../game/army";
import { readLastBirth, saveLastBirth } from "../game/birthMemory";
import { pickTroop } from "../game/centrosome";
import { ONE_BIRTH, sendAsked } from "../game/centrosomeView";
import type { Asked } from "../game/centrosomeView";
import { livingTroops } from "../game/livingTroops";
import { deviceShelf } from "../game/shelf";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { ArmyFolds } from "./ArmyFolds";
import { BirthQueue } from "./BirthQueue";
import { TroopBar } from "./TroopBar";
import { TroopSummary } from "./TroopSummary";
import { TroopTiles } from "./TroopTiles";
import "./TroopPanel.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => void;
  readonly onResearch: () => void;
  readonly onOpenStore: () => void;
}

export function CentrosomePanel({ state, lang, onOrder, onResearch, onOpenStore }: Props) {
  const [last] = useState(() => readLastBirth(deviceShelf()));
  const [opened] = useState(() => armyView(state, last));
  const [chosen, setChosen] = useState(() => openingPick(state, last));
  const [asked, setAsked] = useState<Asked>(ONE_BIRTH);
  const [helpOpen, setHelpOpen] = useState(false);
  const [oldOpen, setOldOpen] = useState(false);
  const fieldRef = useRef<HTMLInputElement>(null);
  const army = keptArmy(opened, state);
  const picked = pickedTroop(army, chosen, last);
  const living = livingTroops(oldOpen ? [...army.front, ...army.old] : army.front, picked);

  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (field !== null && document.activeElement === field) field.select();
  }, [picked]);

  const pick = (troop: TroopId): void => {
    fieldRef.current?.focus({ preventScroll: true });
    fieldRef.current?.select();
    pickTroop(troop, setChosen);
    if (troop !== picked) setAsked(ONE_BIRTH);
  };
  const launch = (troop: TroopId): void => {
    sendAsked(state, troop, asked, onOrder);
    saveLastBirth(deviceShelf(), troop);
    setAsked(ONE_BIRTH);
  };
  const tiles = { state, lang, picked, living, onPick: pick };

  return (
    <div className="troops" data-testid="troops">
      <TroopSummary
        {...{ state, lang, helpOpen, picked }}
        hasOld={army.old.length > 0}
        onHelp={() => {
          setHelpOpen(!helpOpen);
        }}
      />
      <TroopTiles {...tiles} troops={army.front} />
      <BirthQueue state={state} lang={lang} onOrder={onOrder} />
      <ArmyFolds {...{ state, lang, oldOpen, onResearch }} old={army.old} onOld={setOldOpen}>
        <TroopTiles {...tiles} troops={army.old} id="troops-old" />
      </ArmyFolds>
      {isVisible("militaryResearch", state.tier) && (
        <button
          type="button"
          className="link-button"
          data-testid="troops-research"
          onClick={onResearch}
        >
          {translate(lang, "research.seeDrills")}
        </button>
      )}
      {picked !== null && (
        <TroopBar
          {...{ state, lang, asked, fieldRef, onOpenStore }}
          troop={picked}
          onAsked={setAsked}
          onLaunch={() => {
            launch(picked);
          }}
        />
      )}
    </div>
  );
}
