import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { landStorage } from "../game/landRank";
import { fillText } from "../game/researchTree";
import { formatAmount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";

/**
 * Le niveau de la terre ferme, proposé à un APEX comme un niveau de plus (ADR 0115, décision 6).
 * À la Vacuole, la réserve double : la fiche dit avant l'achat ce qu'elle deviendra.
 */
export function LandRankHint(props: {
  readonly state: PlayerState;
  readonly id: OrganelleId;
  readonly level: number;
  readonly lang: Lang;
}) {
  const { state, id, level, lang } = props;
  const storage = landStorage(state, id, level);
  return (
    <>
      <p className="storage-hint sheet-higher" data-testid="sheet-land-rank">
        <span>{fillText(translate(lang, "landRank.offer"), { n: level })}</span>
      </p>
      {storage.length > 0 && (
        <div className="sheet-role" data-testid="land-storage">
          <p>{fillText(translate(lang, "landRank.storage"), { n: level })}</p>
          <div className="costs">
            {storage.map((row) => (
              <span key={row.resource} className="cost cost-gain">
                <ResourceIcon id={row.resource} />
                {formatAmount(row.next, lang)}
              </span>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
