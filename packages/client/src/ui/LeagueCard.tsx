import type { LeagueGain } from "@o27/core";
import { leagueNameKey } from "@o27/data";
import type { RankingId } from "@o27/data";
import { leagueGains, leagueLegend, leagueMiddle } from "../game/leagueReward";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { FactView } from "./FactView";
import { IconLegend, LegendButton } from "./IconLegend";
import "./LeagueCard.css";

export function LeagueCard(props: {
  readonly lang: Lang;
  readonly gain: LeagueGain;
  readonly pays: boolean;
  readonly category: RankingId;
}) {
  const { lang, gain, pays, category } = props;
  const legend = useLegend("legendLeague");
  return (
    <div className="league" data-testid="league" data-league={gain.league}>
      <div className="league-head">
        <span className="league-name">
          {translate(lang, "label.league")}{" "}
          <strong>{translate(lang, leagueNameKey(gain.league))}</strong>
        </span>
        {pays && <LegendButton legend={legend} label={translate(lang, "legend.open")} />}
      </div>
      {pays && (
        <>
          <span className="league-when">{translate(lang, "label.leagueReward")}</span>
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
            entries={legend.open ? leagueLegend(lang, gain, category) : []}
            lead={<p className="league-middle">{leagueMiddle(lang)}</p>}
          />
        </>
      )}
    </div>
  );
}
