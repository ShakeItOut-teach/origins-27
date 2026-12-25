import { pillButton } from "../game/buttonKind";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { SliderTrack } from "./SliderTrack";

export function DonationSlider(props: {
  readonly lang: Lang;
  readonly value: number;
  readonly max: number;
  readonly onValue: (value: number) => void;
}) {
  const { lang, value, max, onValue } = props;
  const most = formatCount(max, lang);
  return (
    <>
      <SliderTrack
        {...{ max, value }}
        min={1}
        disabled={max === 1}
        label={translate(lang, "alliance.give.count")}
        voice={fillText(translate(lang, "slider.voice"), { n: formatCount(value, lang), m: most })}
        testId="donation-range"
        onSlide={onValue}
        onUndo={onValue}
      />
      <button
        type="button"
        {...pillButton("quiet", "small")}
        disabled={max === 1}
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
