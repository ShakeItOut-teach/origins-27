import { ranking } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { ChestGain } from "../game/chestGains";
import {
  contestBands,
  contestLegend,
  contestMiddle,
  contestOwn,
  contestTopChests,
} from "../game/contestReward";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { FactView } from "./FactView";
import { IconLegend, LegendButton } from "./IconLegend";
import { LineIcon } from "./LineIcon";
import "./ContestRewards.css";

function Gains({ gains }: { readonly gains: readonly ChestGain[] }) {
  return (
    <span className="contest-gains">
      {gains.map(({ kind, fact }) => (
        <FactView key={kind} fact={fact} />
      ))}
    </span>
  );
}

function TopChests({ lang, rank }: { readonly lang: Lang; readonly rank: number | null }) {
  const { label, said, counts, mine } = contestTopChests(lang, rank);
  return (
    <li data-testid="contest-chests">
      <strong>{label}</strong>
      <span className="contest-chests" role="img" aria-label={said}>
        <LineIcon name="chest" size={20} />
        {counts.map((count, index) => (
          <span key={count} className={mine === index + 1 ? "is-mine" : undefined}>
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
  readonly name: string | null;
}) {
  const { state, lang, rank, name } = props;
  const legend = useLegend("legendContest");
  const ocean = ranking(state, "power");
  const own = contestOwn(lang, ocean, rank);
  const bands = contestBands(lang, ocean);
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
        lead={
          <>
            {name !== null && <strong>{name}</strong>}
            <p className="contest-middle">{contestMiddle(lang)}</p>
          </>
        }
      />
      {own !== null && (
        <div className="contest-own" data-testid="contest-own">
          <strong>{own.label}</strong>
          <Gains gains={own.gains} />
        </div>
      )}
      <ul className="contest-bands" data-testid="contest-rewards">
        <TopChests lang={lang} rank={rank} />
        {bands.map(({ toRank, label, gains }) => (
          <li key={toRank}>
            <strong>{label}</strong>
            <Gains gains={gains} />
          </li>
        ))}
      </ul>
    </>
  );
}
