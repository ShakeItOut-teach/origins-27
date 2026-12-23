import { partySize } from "@o27/core";
import type { TroopId } from "@o27/data";
import type { CSSProperties } from "react";
import {
  bubbleVoice,
  FORECAST_ICONS,
  forecastVoice,
  guardText,
  missingText,
} from "../game/cutText";
import { signed } from "../game/facts";
import { bubbleVerdict, gaugeOf, shortfall, shownGuard, verdictOf } from "../game/targetForecast";
import type { Fight, Gauge, Verdict } from "../game/targetForecast";
import { fillText, formatShortCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import "./TargetForecast.css";

type Party = Readonly<Record<TroopId, number>>;

const WORDED = { empty: "cut.fore.empty", unknown: "cut.fore.unknown" } as const;

export function TargetForecast(props: {
  readonly lang: Lang;
  readonly fight: Fight;
  readonly party: Party;
  readonly troops: Party;
  readonly testId: string;
}) {
  const { lang, fight, party, troops } = props;
  const empty = partySize(party) === 0;
  const verdict = empty ? "empty" : verdictOf(fight, party);
  const force = fight.force(party);
  const guard = shownGuard(fight.guard);
  const vague = fight.guard.known === "range" && verdict !== "win";
  const margin = empty || guard === null || vague ? null : force - guard;
  const missing = empty ? null : shortfall(fight, party, troops);
  const gauge = gaugeOf(fight, party, troops);
  return (
    <div className={`forecast is-${verdict}`} data-testid={props.testId} aria-live="polite">
      <p className="voice-only">{forecastVoice(verdict, margin, lang)}</p>
      {guard !== null && (
        <p className="voice-only">
          {translate(lang, "label.guard")} {guardText(fight.guard, lang)}
        </p>
      )}
      {missing !== null && (
        <p className="voice-only" data-testid="forecast-missing">
          {missingText(missing, lang)}
        </p>
      )}
      <div className="forecast-line">
        <div className="forecast-said">
          <ForecastVerdict verdict={verdict} margin={margin} lang={lang} />
          {verdict === "lose" && <ForecastBubble fight={fight} party={party} lang={lang} />}
        </div>
        <div className="forecast-duel" aria-hidden="true" data-testid="forecast-duel">
          <LineIcon name="attack" size={20} />
          <b>{formatShortCount(force, lang)}</b>
          {guard !== null && (
            <>
              <LineIcon name="defense" size={20} />
              <b className="forecast-guard">{guardText(fight.guard, lang, formatShortCount)}</b>
            </>
          )}
        </div>
      </div>
      {gauge !== null && <ForecastGauge gauge={gauge} />}
    </div>
  );
}

function ForecastGauge({ gauge }: { readonly gauge: Gauge }) {
  const span = gauge.high > gauge.low;
  const shares = { "--fill": gauge.fill, "--low": gauge.low, "--high": gauge.high };
  return (
    <div
      className="forecast-gauge"
      style={shares as CSSProperties}
      aria-hidden="true"
      data-testid="forecast-gauge"
      data-guard={span ? "range" : "mark"}
    >
      <i className="forecast-fill" />
      <i className={span ? "forecast-span" : "forecast-mark"} />
    </div>
  );
}

function ForecastBubble(props: {
  readonly fight: Fight;
  readonly party: Party;
  readonly lang: Lang;
}) {
  const { fight, lang } = props;
  const gain = fillText(translate(lang, "cut.fore.percent"), { n: String(fight.bubble.percent) });
  return (
    <p className="forecast-bubble" data-testid="forecast-bubble">
      <span className="voice-only">
        {bubbleVoice(gain, bubbleVerdict(fight, props.party), lang)}
      </span>
      <LineIcon name="strike" size={20} />
      <b aria-hidden="true">{gain}</b>
    </p>
  );
}

function ForecastVerdict(props: {
  readonly verdict: Verdict | "empty";
  readonly margin: number | null;
  readonly lang: Lang;
}) {
  const { verdict, margin, lang } = props;
  return (
    <p className="forecast-verdict" aria-hidden="true" data-testid="forecast-verdict">
      <LineIcon name={FORECAST_ICONS[verdict]} />
      {margin !== null && <b>{signed(lang, margin, formatShortCount(Math.abs(margin), lang))}</b>}
      {(verdict === "empty" || verdict === "unknown") && (
        <span>{translate(lang, WORDED[verdict])}</span>
      )}
    </p>
  );
}
