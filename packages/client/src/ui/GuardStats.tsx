import type { ComponentProps } from "react";
import type { Community } from "../game/community";
import { RhythmStats } from "./RhythmStats";
import { StatsPanel } from "./StatsPanel";

interface Props extends ComponentProps<typeof StatsPanel> {
  readonly community: Community | null;
}

export function GuardStats({ stats, community, lang }: Props) {
  return (
    <>
      <StatsPanel stats={stats} lang={lang} />
      {community !== null && <RhythmStats ask={community.rhythms} lang={lang} />}
    </>
  );
}
