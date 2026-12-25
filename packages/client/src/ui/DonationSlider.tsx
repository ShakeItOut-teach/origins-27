import { useState } from "react";
import type { CSSProperties } from "react";
import { pillButton } from "../game/buttonKind";
import { shareOf } from "../game/sliderCount";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import "./TroopSlider.css";

export function DonationSlider(props: {
  readonly lang: Lang;
  readonly value: number;
  readonly max: number;
  readonly onValue: (value: number) => void;
}) {
  const { lang, value, max, onValue } = props;
  const [held, setHeld] = useState(value);
  const most = formatCount(max, lang);
  return (
    <>
      <span
        className="troop-slider-track"
        style={{ "--share": shareOf(value - 1, max - 1) } as CSSProperties}
      >
        <input
          className="troop-slider-range"
          type="range"
          min={1}
          max={max}
          step={1}
          value={value}
          disabled={max === 1}
          aria-label={translate(lang, "alliance.give.count")}
          aria-valuetext={fillText(translate(lang, "slider.voice"), {
            n: formatCount(value, lang),
            m: most,
          })}
          data-testid="donation-range"
          onPointerDown={() => {
            setHeld(value);
          }}
          onPointerCancel={() => {
            onValue(held);
          }}
          onChange={(event) => {
            onValue(Number(event.target.value));
          }}
        />
      </span>
      <button
        type="button"
        {...pillButton("quiet", "small")}
        data-testid="donation-max"
        onClick={() => {
          onValue(max);
        }}
      >
        {fillText(translate(lang, "alliance.give.max"), { n: most })}
      </button>
    </>
  );
}
