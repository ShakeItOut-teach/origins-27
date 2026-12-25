import type { OrganelleNeed, PlayerState } from "@o27/core";
import { openNeeds } from "../game/rankResearch";
import type { OpenNeeds } from "../game/rankResearch";
import { fillText, formatCount, pluralForm, translate } from "../game/text";
import type { Lang } from "../game/text";
import { MissingBuildings } from "./MissingBuildings";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly missing: readonly OrganelleNeed[];
}

function waitText({ closed, minDay, conditions }: OpenNeeds, lang: Lang): string | null {
  const form = pluralForm(closed, lang);
  if (minDay === null)
    return conditions.length === 0 ? null : translate(lang, `ranks.needHuntOnly.${form}`);
  const key = conditions.length === 0 ? "ranks.needDay" : "ranks.needHunt";
  return fillText(translate(lang, `${key}.${form}`), { n: formatCount(minDay, lang) });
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
