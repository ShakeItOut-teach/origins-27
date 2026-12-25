import type { TroopId } from "@o27/data";
import { useState } from "react";
import type { CSSProperties, ReactNode, RefObject } from "react";
import { readCount, shareOf, withinRange } from "../game/sliderCount";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { TroopIcon } from "./icons";
import "./TroopSlider.css";

export type SliderSource = "typed" | "slid" | "undone";

interface Props {
  readonly lang: Lang;
  readonly troop: TroopId;
  readonly size: "line" | "large";
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly limit?: number;
  readonly label: string;
  readonly voice?: string | undefined;
  readonly children?: ReactNode;
  readonly instead?: ReactNode;
  readonly fieldRef?: RefObject<HTMLInputElement | null>;
  readonly onHold?: () => void;
  readonly onValue: (value: number, by: SliderSource) => void;
}

interface Draft {
  readonly troop: TroopId;
  readonly value: number;
  readonly text: string;
}

export function TroopSlider(props: Props) {
  const { lang, troop, size, value, min, max, label, instead, onValue } = props;
  const [draft, setDraft] = useState<Draft | null>(null);
  const [held, setHeld] = useState<number | null>(null);
  const name = translate(lang, `troop.${troop}.name`);
  const most = formatCount(max, lang);
  const typing = draft?.troop === troop && draft.value === value;
  const said = formatCount(value, lang);
  const text = typing ? draft.text : String(value);
  const locked = instead !== undefined;
  const line = size === "line";
  return (
    <div
      className={`troop-slider is-${size}`}
      role="group"
      aria-label={props.voice ?? name}
      data-none={line && value === 0 ? "" : undefined}
    >
      {line && (
        <>
          <span className="troop-slider-figure">
            <TroopIcon id={troop} size={32} />
          </span>
          <span className="troop-slider-title">
            <strong className="troop-slider-name">{name}</strong>
            {props.children}
          </span>
        </>
      )}
      <label
        className="troop-slider-value"
        data-long={text.length > 4 ? "" : undefined}
        style={{ "--digits": Math.max(1, text.length) } as CSSProperties}
      >
        <input
          ref={props.fieldRef}
          className="troop-slider-field"
          type="text"
          inputMode="numeric"
          enterKeyHint={line ? "done" : "go"}
          autoComplete="off"
          aria-label={label}
          data-testid="slider-field"
          disabled={locked}
          placeholder={String(min)}
          value={text}
          onChange={(event) => {
            const read = readCount(event.target.value, { min, max: props.limit ?? max });
            setDraft({ troop, ...read });
            onValue(read.value, "typed");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && event.currentTarget.form === null)
              event.currentTarget.blur();
          }}
          onMouseDown={(event) => {
            if (document.activeElement === event.currentTarget) event.preventDefault();
          }}
          onClick={(event) => {
            event.currentTarget.select();
          }}
          onBlur={() => {
            setDraft(null);
          }}
        />
        {line && (
          <small aria-hidden="true">{fillText(translate(lang, "slider.most"), { n: most })}</small>
        )}
      </label>
      {instead ?? (
        <span
          className="troop-slider-track"
          style={{ "--share": shareOf(value, max) } as CSSProperties}
        >
          <input
            className="troop-slider-range"
            type="range"
            min={0}
            max={max}
            step={1}
            value={Math.min(value, max)}
            aria-label={label}
            aria-valuetext={
              value > max ? said : fillText(translate(lang, "slider.voice"), { n: said, m: most })
            }
            data-testid="slider-range"
            onPointerDown={() => {
              setHeld(value);
              props.onHold?.();
            }}
            onPointerCancel={() => {
              if (held !== null) onValue(held, "undone");
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              if (event.repeat) return;
              event.currentTarget.form?.requestSubmit();
            }}
            onChange={(event) => {
              onValue(withinRange(Number(event.target.value), { min, max }), "slid");
            }}
          />
        </span>
      )}
    </div>
  );
}
