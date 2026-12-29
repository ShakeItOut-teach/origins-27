import type { PlayerState } from "@o27/core";
import {
  contestBands,
  contestLegend,
  contestMiddle,
  contestTopChests,
} from "../game/contestReward";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { FactView } from "./FactView";
import { IconLegend, LegendButton } from "./IconLegend";
import { LineIcon } from "./LineIcon";
import "./ContestRewards.css";

const look = (mine: boolean): string | undefined => (mine ? "is-mine" : undefined);

function TopChests({ lang, rank }: { readonly lang: Lang; readonly rank: number | null }) {
  const { label, said, counts, mine } = contestTopChests(lang, rank);
  return (
    <li className={look(mine !== null)} data-testid="contest-chests">
      <strong>{label}</strong>
      <span className="contest-chests" role="img" aria-label={said}>
        <LineIcon name="chest" size={20} />
        {counts.map((count, index) => (
          <span key={count} className={look(mine === index + 1)}>
            {count}
          </span>
        ))}
      </span>
    </li>
  );
}

export function ContestRewards(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly rank: number | null;
}) {
  const { state, lang, rank } = props;
  const legend = useLegend("legendContest");
  const bands = contestBands(lang, state, rank);
  return (
    <>
      <div className="contest-head">
        <h3 className="sheet-title">{translate(lang, "contest.rewards")}</h3>
        <LegendButton legend={legend} label={translate(lang, "legend.open")} />
      </div>
      <IconLegend
        legend={legend}
        label={translate(lang, "legend.title")}
        entries={legend.open ? contestLegend(lang, bands) : []}
        lead={<p className="contest-middle">{contestMiddle(lang)}</p>}
      />
      <ul className="contest-bands" data-testid="contest-rewards">
        <TopChests lang={lang} rank={rank} />
        {bands.map(({ toRank, label, mine, gains }) => (
          <li key={toRank} className={look(mine)}>
            <strong>{label}</strong>
            <span className="contest-gains">
              {gains.map(({ kind, fact }) => (
                <FactView key={kind} fact={fact} />
              ))}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
