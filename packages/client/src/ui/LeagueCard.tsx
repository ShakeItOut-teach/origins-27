import type { LeagueGain } from "@o27/core";
import { leagueNameKey } from "@o27/data";
import { leagueGains, leagueLegend, leagueMiddle } from "../game/leagueReward";
import { fillText, formatCountdown, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { FactView } from "./FactView";
import { IconLegend, LegendButton } from "./IconLegend";
import "./LeagueCard.css";

export function LeagueCard(props: {
  readonly lang: Lang;
  readonly gain: LeagueGain;
  readonly left: number | null;
}) {
  const { lang, gain, left } = props;
  const legend = useLegend("legendLeague");
  return (
    <div className="league" data-testid="league" data-league={gain.league}>
      <div className="league-head">
        <span className="league-name">
          {translate(lang, "label.league")}{" "}
          <strong>{translate(lang, leagueNameKey(gain.league))}</strong>
        </span>
        {left !== null && <LegendButton legend={legend} label={translate(lang, "legend.open")} />}
      </div>
      {left !== null && (
        <>
          <span className="league-when" data-testid="league-when">
            {fillText(translate(lang, "label.leagueReward"), { t: formatCountdown(left, lang) })}
          </span>
          <ul className="league-gains" data-testid="league-gains">
            {leagueGains(lang, gain).map(({ kind, fact }) => (
              <li key={kind}>
                <FactView fact={fact} />
              </li>
            ))}
          </ul>
          <IconLegend
            legend={legend}
            label={translate(lang, "legend.title")}
            entries={legend.open ? leagueLegend(lang, gain) : []}
            lead={<p className="league-middle">{leagueMiddle(lang)}</p>}
          />
        </>
      )}
    </div>
  );
}
