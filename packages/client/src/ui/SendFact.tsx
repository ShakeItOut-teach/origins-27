import type { PlayerState } from "@o27/core";
import type { ResourceId, TextKey } from "@o27/data";
import { fillText, formatCount, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";

interface Props {
  readonly lang: Lang;
  readonly icon: "time" | "energy" | "defense" | ResourceId;
  readonly name: TextKey;
  readonly value: string;
  readonly tone?: "gain" | "soft" | "missing" | undefined;
  readonly testId?: string;
}

export function SendFact({ lang, icon, name, value, tone, testId }: Props) {
  return (
    <span
      className={`send-fact${tone === undefined ? "" : ` is-${tone}`}`}
      role="img"
      aria-label={fillText(translate(lang, "centro.voice.cost"), {
        r: translate(lang, name),
        n: value,
      })}
      data-testid={testId}
    >
      <LineIcon name={icon} size={20} className={`icon-${icon}`} />
      {value}
    </span>
  );
}

export function TripFacts(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly durationMs: number;
  readonly energy?: number;
}) {
  const { state, lang, durationMs, energy } = props;
  return (
    <>
      <SendFact
        lang={lang}
        icon="time"
        name="cut.sort.trip"
        value={formatDuration(durationMs, lang)}
        tone="soft"
      />
      {energy !== undefined && (
        <SendFact
          lang={lang}
          icon="energy"
          name="label.energy"
          value={formatCount(energy, lang)}
          tone={state.energy < energy ? "missing" : undefined}
        />
      )}
    </>
  );
}
