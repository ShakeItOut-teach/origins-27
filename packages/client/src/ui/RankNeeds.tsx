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
  readonly limit?: number;
}

function waitText({ closed, minDay, conditions }: OpenNeeds, lang: Lang): string | null {
  const form = pluralForm(closed, lang);
  if (minDay === null)
    return conditions.length === 0 ? null : translate(lang, `ranks.needHuntOnly.${form}`);
  const key = conditions.length === 0 ? "ranks.needDay" : "ranks.needHunt";
  return fillText(translate(lang, `${key}.${form}`), { n: formatCount(minDay, lang) });
}

export function RankNeeds({ state, lang, missing, ...rest }: Props) {
  const needs = openNeeds(missing, state);
  const wait = waitText(needs, lang);
  return (
    <>
      <MissingBuildings lang={lang} missing={needs.open} {...rest} />
      {wait !== null && (
        <p className="missing-buildings" data-testid="need-day">
          {wait}
        </p>
      )}
    </>
  );
}
