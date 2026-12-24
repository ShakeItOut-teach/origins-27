import { trainingCost, trainingRefusal } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { OrganelleId, TextKey, TroopId } from "@o27/data";
import { useId, useRef, useState } from "react";
import type { CSSProperties, RefObject } from "react";
import { birthTime, strongLabel, troopSheet } from "../game/centrosome";
import {
  askedBefore,
  birthCount,
  birthLimit,
  birthMax,
  growthOf,
  showsDefense,
} from "../game/centrosomeView";
import type { Asked } from "../game/centrosomeView";
import { isDoubleSend } from "../game/doubleSend";
import type { Sent } from "../game/doubleSend";
import { keepKeyboard } from "../game/keyboardRoom";
import type { Alive } from "../game/livingTroops";
import type { Place } from "../game/tabs";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useKeyboardRoom } from "../game/useKeyboardRoom";
import { LineIcon } from "./LineIcon";
import { PreyIcon } from "./icons";
import { TroopCost, TroopFigure } from "./TroopFigure";
import { TroopRefusal } from "./TroopRefusal";
import { TroopSlider } from "./TroopSlider";
import "./TroopTray.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly troop: TroopId;
  readonly alive: Alive;
  readonly asked: Asked;
  readonly fieldRef: RefObject<HTMLInputElement | null>;
  readonly onAsked: (asked: Asked) => void;
  readonly onLaunch: (asked: Asked) => void;
  readonly onOpen: (id: OrganelleId) => void;
  readonly onGo: (place: Place) => void;
}

function TroopWorth({ state, lang, troop }: Pick<Props, "state" | "lang" | "troop">) {
  const sheet = troopSheet(troop);
  const growth = growthOf(state, troop, lang);
  const say = (key: TextKey, n: string): string => fillText(translate(lang, key), { n });
  const attack = formatCount(sheet.attack, lang);
  const defense = formatCount(sheet.defense, lang);
  return (
    <>
      <span className="troop-tray-worth">
        <TroopFigure glyph="attack" value={attack} voice={say("centro.voice.attack", attack)} />
        {showsDefense(state) && (
          <TroopFigure
            glyph="defense"
            value={defense}
            voice={say("centro.voice.defense", defense)}
          />
        )}
      </span>
      <span className="troop-tray-fact">
        {sheet.strong !== null && (
          <span className="troop-tray-strong" data-testid={`troop-strong-${troop}`}>
            <PreyIcon kind={sheet.strong} />
            {strongLabel(sheet.strong, lang)}
          </span>
        )}
      </span>
      <span className="troop-tray-fact">
        {growth !== null && (
          <span
            className="troop-figure troop-tray-growing"
            role="img"
            aria-label={fillText(translate(lang, "centro.born.voice"), {
              ...growth,
              n: formatCount(growth.count, lang),
              troop: translate(lang, `troop.${troop}.name`),
            })}
            data-testid="tray-growing"
          >
            {fillText(translate(lang, "centro.lot.add"), { n: formatCount(growth.count, lang) })}
            <LineIcon name="time" size={20} />
            {growth.d}
          </span>
        )}
      </span>
    </>
  );
}

export function TroopTray(props: Props) {
  const { state, lang, troop, fieldRef, onAsked, onLaunch } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const formRef = useRef<HTMLFormElement>(null);
  const lastSent = useRef<Sent | null>(null);
  const unslid = useRef<Asked | null>(null);
  const why = useId();
  const keyboard = useKeyboardRoom();
  const [quiet, setQuiet] = useState(false);
  const max = birthMax(state, troop);
  const count = birthCount(state, troop, props.asked);
  const cost = trainingCost(troop, count);
  const refusal = trainingRefusal(state, troop, count);
  const birth = birthTime(state, troop, count, lang);
  return (
    <form
      ref={formRef}
      className={`troop-tray${keyboard > 0 ? " is-lifted" : ""}`}
      style={{ "--keyboard": `${String(keyboard)}px` } as CSSProperties}
      tabIndex={-1}
      data-quiet={quiet ? "" : undefined}
      data-testid="troop-tray"
      onSubmit={(event) => {
        event.preventDefault();
        if (refusal !== null || isDoubleSend(lastSent.current, event.timeStamp)) return;
        lastSent.current = { count, at: event.timeStamp };
        onLaunch({ count, by: props.asked.by });
        setQuiet(keyboard > 0);
        if (document.activeElement === fieldRef.current)
          formRef.current?.focus({ preventScroll: true });
      }}
    >
      <TroopSlider
        {...{ lang, troop, max, fieldRef }}
        size="large"
        value={count}
        min={1}
        limit={birthLimit(state, troop)}
        label={t("centro.lots")}
        maxVoice={fillText(t("centro.lot.maxVoice"), { n: formatCount(max, lang) })}
        alive={props.alive}
        instead={
          refusal === null ? undefined : (
            <TroopRefusal
              {...{ state, lang, cost }}
              id={why}
              full={refusal === "busy"}
              onOpen={props.onOpen}
              onGo={props.onGo}
            />
          )
        }
        onValue={(value, by) => {
          if (by === "undone") {
            onAsked(askedBefore(state, troop, props.asked, unslid.current, value));
            return;
          }
          if (by === "slid" && props.asked.by !== "slid") unslid.current = props.asked;
          onAsked({ count: value, by });
        }}
      >
        <TroopWorth {...{ state, lang, troop }} />
      </TroopSlider>
      <p className="troop-tray-price">
        <TroopCost state={state} cost={cost} lang={lang} testId="troop-cost" />
        <span
          className="troop-figure"
          role="img"
          aria-label={fillText(t("centro.voice.birth"), { d: birth })}
          data-testid="troop-time"
        >
          <LineIcon name="time" size={20} />
          {birth}
        </span>
      </p>
      <button
        type="submit"
        className="button troop-tray-go"
        disabled={refusal !== null}
        aria-describedby={refusal === null ? undefined : why}
        data-testid={`train-${troop}`}
        onMouseDown={keepKeyboard}
      >
        {fillText(t("centro.lot.go"), { n: formatCount(count, lang) })}
      </button>
    </form>
  );
}
