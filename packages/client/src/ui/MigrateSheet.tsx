import {
  descentArrival,
  descentBlocked,
  descentOffer,
  leavesChosenCell,
  migrateArrival,
  migrateOffer,
} from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import { zoneNameKey, zoneScienceKey, zoneTowardKey } from "@o27/data";
import { useState } from "react";
import type { Order, TextKey } from "@o27/data";
import {
  attackStands,
  descentLost,
  descentRefusalKey,
  migrateRefusal,
  surfaceText,
} from "../game/move";
import type { DescentRefused } from "../game/move";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useBackKey } from "../game/useBackKey";
import { CostLine } from "./CostLine";
import { DescentPart } from "./DescentPart";
import { SheetFrame } from "./SheetFrame";
import { StorageHint } from "./StorageHint";
import "./MigrateSheet.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly refused?: DescentRefused | undefined;
  readonly onClose: () => void;
  readonly onOrder: (order: Order) => boolean;
  readonly onOpenStore: () => void;
  readonly onMoved: (cell: { readonly x: number; readonly y: number }) => void;
}

export function MigrateSheet(props: Props) {
  const { state, lang, onClose, onMoved } = props;
  const [isAsked, setAsked] = useState(false);
  const offer = migrateOffer(state, state.now);
  const descent = descentOffer(state);
  const isAttacked = attackStands(state, props.refused);
  const isLeaving = isAsked && descentBlocked(state, isAttacked) === null;
  if (isAsked && !isLeaving) setAsked(false);
  useBackKey(() => {
    setAsked(false);
  }, Number(isLeaving));
  const toward = (key: TextKey, zone: number): string =>
    fillText(translate(lang, key), { zone: translate(lang, zoneTowardKey(zone)) });
  const go = (order: Order, arrival: OceanCell | null): void => {
    if (!props.onOrder(order)) return;
    onClose();
    if (arrival !== null) onMoved(arrival);
  };
  const refusal = descentRefusalKey(state, isAttacked);
  const isLost = descentLost(state, props.refused);
  const isRefused = isLost || refusal !== null || migrateRefusal(state, lang) !== null;
  const title =
    isLeaving && descent !== null
      ? toward("label.descendToZone", descent.zone)
      : offer === null
        ? translate(lang, zoneNameKey(state.zone))
        : toward("label.migrateToZone", offer.zone);
  return (
    <SheetFrame
      title={title}
      testId="migrate-sheet"
      closeLabel={translate(lang, "action.close")}
      onClose={onClose}
      side
    >
      {!isLeaving && <RiseAbout {...props} isRefused={isRefused} />}
      <div className="zone-ways">
        {!isLeaving && offer !== null && <RiseWay {...props} onGo={go} />}
        {descent !== null && (
          <DescentPart
            {...{ state, lang, isLeaving }}
            offer={descent}
            {...{ refusal, isLost }}
            isMoved={isLeaving && leavesChosenCell(state)}
            onAsk={setAsked}
            onGo={() => {
              go({ type: "descend", zone: descent.zone }, descentArrival(state));
            }}
          />
        )}
      </div>
    </SheetFrame>
  );
}

function RiseAbout(props: Props & { readonly isRefused: boolean }) {
  const { state, lang, onOpenStore } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const offer = migrateOffer(state, state.now);
  if (offer === null) {
    return (
      <p className="zone-why" data-testid="migrate-status">
        {surfaceText(state, lang)}
      </p>
    );
  }
  return (
    <>
      {!props.isRefused && (
        <p className="sheet-role">
          {fillText(t("label.migrateAbout"), {
            science: t(zoneScienceKey(offer.zone)),
            text: t("label.migrateText"),
          })}
        </p>
      )}
      <CostLine state={state} cost={offer.cost} lang={lang} />
      <StorageHint state={state} cost={offer.cost} lang={lang} onOpenStore={onOpenStore} />
    </>
  );
}

function RiseWay({
  state,
  lang,
  onGo,
}: Props & { readonly onGo: (order: Order, arrival: OceanCell | null) => void }) {
  const blocked = migrateRefusal(state, lang);
  return (
    <div className="zone-way">
      <button
        type="button"
        className="button"
        disabled={blocked !== null}
        data-testid="migrate-send"
        onClick={() => {
          onGo({ type: "migrate" }, migrateArrival(state));
        }}
      >
        {translate(lang, "action.migrate")}
      </button>
      {blocked !== null && (
        <p className="zone-why" data-testid="migrate-status">
          {blocked}
        </p>
      )}
    </div>
  );
}
