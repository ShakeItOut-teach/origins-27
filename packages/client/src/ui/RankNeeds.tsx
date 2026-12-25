import type { OrganelleNeed, PlayerState } from "@o27/core";
import { openNeeds, waitText } from "../game/rankResearch";
import type { Lang } from "../game/text";
import { MissingBuildings } from "./MissingBuildings";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly missing: readonly OrganelleNeed[];
}

export function RankWait({ state, lang, missing }: Props) {
  const wait = waitText(openNeeds(missing, state), lang);
  if (wait === null) return null;
  return (
    <p className="missing-buildings" data-testid="need-day">
      {wait}
    </p>
  );
}

export function RankNeeds({ state, lang, missing }: Props) {
  return (
    <>
      <MissingBuildings lang={lang} missing={openNeeds(missing, state).open} />
      <RankWait {...{ state, lang, missing }} />
    </>
  );
}
