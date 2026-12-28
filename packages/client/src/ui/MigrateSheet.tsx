import {
  descentArrival,
  descentBlocked,
  descentOffer,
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
import { DescentPart } from "./DescentPart";
import { SheetFrame } from "./SheetFrame";
import { StorageHint } from "./StorageHint";
import { ZoneCost } from "./ZoneCost";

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
  const toward = (key: TextKey, zone: number): string =>
    fillText(translate(lang, key), { zone: translate(lang, zoneTowardKey(zone)) });
  const go = (order: Order, arrival: OceanCell | null): void => {
    if (!props.onOrder(order)) return;
    onClose();
    if (arrival !== null) onMoved(arrival);
  };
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
    >
      {!isLeaving && <RisePart {...props} onGo={go} />}
      {descent !== null && (
        <DescentPart
          {...{ lang, isLeaving }}
          offer={descent}
          refusal={descentRefusalKey(state, isAttacked)}
          isLost={descentLost(props.refused)}
          onAsk={setAsked}
          onGo={() => {
            go({ type: "descend", zone: descent.zone }, descentArrival(state));
          }}
        />
      )}
    </SheetFrame>
  );
}

function RisePart(
  props: Props & { readonly onGo: (order: Order, arrival: OceanCell | null) => void },
) {
  const { state, lang, onOpenStore, onGo } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const offer = migrateOffer(state, state.now);
  const blocked = migrateRefusal(state, lang);
  if (offer === null) {
    return (
      <p className="sheet-building" data-testid="migrate-status">
        {surfaceText(state, lang)}
      </p>
    );
  }
  return (
    <>
      <p className="sheet-role">
        {fillText(t("label.migrateAbout"), {
          science: t(zoneScienceKey(offer.zone)),
          text: t("label.migrateText"),
        })}
      </p>
      <ZoneCost cost={offer.cost} lang={lang} held={state.resources} />
      <StorageHint state={state} cost={offer.cost} lang={lang} onOpenStore={onOpenStore} />
      {blocked !== null && (
        <p className="sheet-building" data-testid="migrate-status">
          {blocked}
        </p>
      )}
      <button
        type="button"
        className="button"
        disabled={blocked !== null}
        data-testid="migrate-send"
        onClick={() => {
          onGo({ type: "migrate" }, migrateArrival(state));
        }}
      >
        {t("action.migrate")}
      </button>
    </>
  );
}
