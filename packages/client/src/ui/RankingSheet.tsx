import { humanCount, leagueGain, ranking } from "@o27/core";
import type { PlayerState, RankRow } from "@o27/core";
import { RANKING_IDS } from "@o27/data";
import type { RankingId, TextKey } from "@o27/data";
import { useState } from "react";
import { leagueClosesIn, leaguePays } from "../game/leagueReward";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useBackTrail } from "../game/useBackKey";
import { useLegend } from "../game/useLegend";
import { EdgeTabs } from "./EdgeTabs";
import { RANKING_ICONS } from "../game/pageIcons";
import { LegendButton } from "./IconLegend";
import { LeagueCard } from "./LeagueCard";
import { PlayerSheet } from "./PlayerSheet";
import { RankLegend } from "./RankLegend";
import { RankLine } from "./RankLine";
import { SheetFrame } from "./SheetFrame";
import "./RankingSheet.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onClose: () => void;
}

/** Les premiers, puis les voisins du joueur : il voit toujours qui il peut dépasser. */
function shownRows(rows: readonly RankRow[], mine: RankRow): readonly RankRow[] {
  const keep = new Set<number>([1, 2, 3, 4, 5]);
  for (let rank = mine.rank - 2; rank <= mine.rank + 2; rank++) keep.add(rank);
  return rows.filter((row) => keep.has(row.rank));
}

/** Le classement de l'océan : cinq catégories, la ligue du joueur, ce qu'elle rapporte. */
export function RankingSheet({ state, lang, onClose }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [category, setCategory] = useState<RankingId>("power");
  const [opened, setOpened] = useState<number | null>(null);
  useBackTrail(category, setCategory, { tabs: "ranking" });
  const { rows, mine } = ranking(state, category);
  const gain = leagueGain(ranking(state, "power"));
  const shown = shownRows(rows, mine);
  const started = (rows[0]?.score ?? 0) > 0;
  const legend = useLegend("legendRanking", category);

  return (
    <SheetFrame
      title={t("label.ranking")}
      testId="ranking-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      <EdgeTabs
        lang={lang}
        label={t("label.ranking")}
        tabs={RANKING_IDS.map((id) => ({
          id,
          icon: RANKING_ICONS[id],
          name: t(`ranking.${id}`),
          testId: `ranking-${id}`,
        }))}
        current={category}
        onPick={setCategory}
        before={
          <LeagueCard {...{ lang, gain }} left={leaguePays(state) ? leagueClosesIn(state) : null} />
        }
        aside={<LegendButton legend={legend} label={t("points.about")} testId="ranking-legend" />}
      >
        <RankLegend {...{ state, lang, category, legend }} />
        <ol className="rank-list" data-testid="ranking-list">
          {shown.map((row, index) => (
            <RankLine
              key={row.slot}
              {...{ state, lang, row, started }}
              gap={index > 0 && row.rank - (shown[index - 1]?.rank ?? 0) > 1}
              onOpen={setOpened}
            />
          ))}
        </ol>
        <p className="sheet-role" data-testid="ranking-mine">
          {started
            ? t("label.rank")
                .replace("{n}", String(mine.rank))
                .replace("{total}", String(rows.length))
            : t("ranking.nobody")}
        </p>
        {state.crowd !== undefined && (
          <p className="sheet-role" data-testid="ranking-humans">
            {humanCount(state) > 1
              ? t("ranking.humans").replace("{n}", String(humanCount(state)))
              : t("ranking.humansAlone")}
          </p>
        )}
      </EdgeTabs>
      {opened !== null && (
        <PlayerSheet
          {...{ state, lang }}
          slot={opened}
          onClose={() => {
            setOpened(null);
          }}
        />
      )}
    </SheetFrame>
  );
}
