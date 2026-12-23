import { trainingCost, trainingRefusal } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TextKey, TroopId } from "@o27/data";
import { useRef } from "react";
import type { CSSProperties, RefObject } from "react";
import { countOf } from "../game/birthCount";
import { birthUpkeepLine, strongLabel, troopSheet } from "../game/centrosome";
import { birthMax } from "../game/centrosomeView";
import type { Asked } from "../game/centrosomeView";
import { keepKeyboard } from "../game/keyboardRoom";
import { fillText, formatCount, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useKeyboardRoom } from "../game/useKeyboardRoom";
import { LineIcon } from "./LineIcon";
import { MissingHint } from "./MissingHint";
import { PreyIcon, ResourceIcon, TroopIcon } from "./icons";
import { TroopCount } from "./TroopCount";
import { TroopCost, TroopFigure } from "./TroopFigure";
import "./TroopBar.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly troop: TroopId;
  readonly asked: Asked;
  readonly fieldRef: RefObject<HTMLInputElement | null>;
  readonly onAsked: (asked: Asked) => void;
  readonly onLaunch: () => void;
}

export function TroopBar({ state, lang, troop, asked, fieldRef, onAsked, onLaunch }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const formRef = useRef<HTMLFormElement>(null);
  const keyboard = useKeyboardRoom();
  const max = birthMax(state, troop);
  const count = countOf(asked.text);
  const priced = Math.max(1, count);
  const cost = trainingCost(troop, priced);
  const upkeep = birthUpkeepLine(state, troop, priced, lang);
  const refusal = count > 0 ? trainingRefusal(state, troop, count) : null;
  const ready = count > 0 && refusal === null;
  const { strong, birthMs } = troopSheet(state, troop);
  const birth = formatDuration(birthMs, lang);
  return (
    <form
      ref={formRef}
      className={`troop-bar${keyboard > 0 ? " is-lifted" : ""}`}
      style={{ "--keyboard": `${String(keyboard)}px` } as CSSProperties}
      tabIndex={-1}
      data-testid="troop-bar"
      onSubmit={(event) => {
        event.preventDefault();
        if (!ready) return;
        onLaunch();
        if (document.activeElement === fieldRef.current)
          formRef.current?.focus({ preventScroll: true });
      }}
    >
      <p className="troop-bar-name">
        <TroopIcon id={troop} size={32} />
        <span className="troop-bar-who">
          <strong>{t(`troop.${troop}.name`)}</strong>
          {strong !== null && (
            <small data-testid={`troop-strong-${troop}`}>
              <PreyIcon kind={strong} />
              {strongLabel(strong, lang)}
            </small>
          )}
        </span>
        <TroopFigure
          glyph="birth"
          value={birth}
          voice={fillText(t("centro.voice.birth"), { d: birth })}
        />
      </p>
      <TroopCount {...{ lang, asked, fieldRef, onAsked }} max={max} />
      <p className="troop-bar-price">
        <TroopCost state={state} cost={cost} lang={lang} testId="troop-cost" />
        <span
          className="troop-bar-upkeep"
          role="img"
          aria-label={fillText(t("centro.voice.upkeep"), { n: upkeep.text })}
          data-testid="troop-upkeep"
        >
          <LineIcon name="upkeep" size={20} />
          <strong>
            <ResourceIcon id="sugar" />
            {upkeep.text}
          </strong>
        </span>
      </p>
      <button
        type="submit"
        className="button troop-bar-go"
        disabled={!ready}
        data-testid={`train-${troop}`}
        onMouseDown={keepKeyboard}
      >
        {count > 0
          ? fillText(t("centro.lot.go"), { n: formatCount(count, lang) })
          : t("centro.lot.verb")}
      </button>
      {count === 0 && (
        <p className="troop-bar-none" data-testid="count-none">
          {t("centro.lot.none")}
        </p>
      )}
      {refusal !== null && <MissingHint state={state} cost={cost} lang={lang} />}
      {refusal === "insufficient" && max > 0 && (
        <p className="troop-bar-none" data-testid="count-most">
          {fillText(t("centro.lot.most"), { n: formatCount(max, lang) })}
        </p>
      )}
      {refusal === "busy" && (
        <p className="troop-bar-full" data-testid="troop-bar-full">
          {fillText(t("centro.born.full"), { n: state.trainingQueue.length })}
        </p>
      )}
      {ready && upkeep.outruns && (
        <p className="troop-bar-outruns" data-testid="troop-outruns">
          {t("centro.upkeepOutruns")}
        </p>
      )}
    </form>
  );
}
