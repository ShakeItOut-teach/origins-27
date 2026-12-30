import type { PlayerState } from "@o27/core";
import type { ResourceId, TextKey } from "@o27/data";
import { formatEnergy } from "../game/energyText";
import { line } from "../game/facts";
import { fillText, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineFact } from "./LineFact";

interface Props {
  readonly lang: Lang;
  readonly icon: "time" | "energy" | "defense" | "spy" | ResourceId;
  readonly name: TextKey;
  readonly value: string;
  readonly tone?: "gain" | "soft" | "missing" | undefined;
  readonly testId?: string | undefined;
}

export function SendFact({ lang, icon, name, value, tone, testId }: Props) {
  const label = fillText(translate(lang, "centro.voice.cost"), {
    r: translate(lang, name),
    n: value,
  });
  return (
    <LineFact
      fact={{ label, parts: [{ icon: line(icon), text: value }] }}
      className={`send-fact${tone === undefined ? "" : ` is-${tone}`}`}
      testId={testId}
    />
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
          value={formatEnergy(energy, lang)}
          tone={state.energy < energy ? "missing" : undefined}
        />
      )}
    </>
  );
}
