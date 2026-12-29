import type { PlayerState } from "@o27/core";
import type { RankingId } from "@o27/data";
import { pointEntries, shareEntries } from "../game/pointsLegend";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { useLegend } from "../game/useLegend";
import { IconLegend } from "./IconLegend";

export function RankLegend(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly category: RankingId;
  readonly legend: ReturnType<typeof useLegend>;
}) {
  const { state, lang, category, legend } = props;
  if (!legend.open) return null;
  const shares = category === "power" ? shareEntries(state, lang) : [];
  return (
    <IconLegend
      legend={legend}
      label={translate(lang, "points.about")}
      entries={[...shares, ...pointEntries(state, lang, category)]}
      lead={<p className="rank-about">{translate(lang, `ranking.${category}.text`)}</p>}
    />
  );
}
