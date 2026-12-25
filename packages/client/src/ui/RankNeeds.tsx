import type { OrganelleNeed } from "@o27/core";
import { openNeeds } from "../game/rankResearch";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { MissingBuildings } from "./MissingBuildings";

interface Props {
  readonly lang: Lang;
  readonly tier: number;
  readonly missing: readonly OrganelleNeed[];
  readonly limit?: number;
}

export function RankNeeds({ lang, tier, missing, ...rest }: Props) {
  const { open, opensOn, afterHunt } = openNeeds(missing, tier);
  return (
    <>
      <MissingBuildings lang={lang} missing={open} {...rest} />
      {opensOn !== null && (
        <p className="missing-buildings" data-testid="need-day">
          {fillText(translate(lang, afterHunt ? "ranks.needHunt" : "ranks.needDay"), {
            n: formatCount(opensOn, lang),
          })}
        </p>
      )}
    </>
  );
}
